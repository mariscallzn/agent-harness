/**
 * The issue tracker on GitHub, through the gh CLI's REST calls (`gh api`): every call is REST, because some Claude
 * sessions can't reach GitHub's GraphQL API (spec §3). gh picks the repo from `GH_REPO` (as in CI) or the checkout's
 * remote, and the token from its login or `GH_TOKEN`. The runner is passed in, so tests answer from data.
 */
import { spawnSync } from "node:child_process";
import type { Activity } from "../domain/claims.ts";
import type { Label } from "../domain/label-plan.ts";
import type { IssueTracker, Stored, TrackedIssue } from "../ports/issue-tracker.ts";

/** Runs gh with these arguments and this stdin, and returns its stdout; throws when gh fails. */
export type Gh = (args: string[], input?: string) => string;

export const runGh: Gh = (args, input) => {
  const r = spawnSync("gh", args, { input, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`gh ${args.slice(0, 2).join(" ")} failed: ${r.stderr.trim()}`);
  return r.stdout;
};

/** An issue as the REST API gives it, only the fields read here. A pull request is one too, with `pull_request`. */
type RestIssue = {
  id: number;
  number: number;
  state: string;
  title: string;
  body: string | null;
  url: string;
  html_url: string;
  labels: Array<{ name: string }>;
  comments: number;
  created_at: string;
  parent_issue_url?: string | null;
  pull_request?: unknown;
};
type RestLabel = { name: string; color: string; description: string | null };
type RestEvent = { event: string; created_at: string; label?: { name: string } };
type RestComment = { body: string; created_at: string; html_url: string };
type NoteComment = { url: string; issue_url: string; body: string };

const REPO = "repos/{owner}/{repo}";
/** The most items GitHub gives per page. */
const PAGE = 100;
const names = (i: RestIssue): string[] => i.labels.map((l) => l.name);
const numberIn = (url: string | null | undefined): number | null => (url ? Number(/\/(\d+)$/.exec(url)?.[1]) : null);
const stored = (i: RestIssue): Stored => ({
  id: i.id,
  number: i.number,
  url: i.html_url,
  labels: names(i),
  parent: numberIn(i.parent_issue_url),
});

/** GETs one REST address: a path such as `repos/{owner}/{repo}/issues/3`, or an API URL GitHub gave. */
const read = <T>(gh: Gh, path: string): T => JSON.parse(gh(["api", path])) as T;
/** Every item of a REST list, all its pages. */
const list = <T>(gh: Gh, path: string): T[] => (JSON.parse(gh(["api", path, "--paginate", "--slurp"])) as T[][]).flat();
/** Sends a REST call with this method, and `body` as JSON when given; returns GitHub's answer. */
function send<T>(gh: Gh, method: string, path: string, body?: object): T {
  const args = ["api", path, "--method", method];
  const out = body ? gh([...args, "--input", "-"], JSON.stringify(body)) : gh(args);
  return (out.trim() ? JSON.parse(out) : {}) as T;
}

/** Every item of a REST list, one call per page, so a long read is many short calls and its progress can be told. */
function pageByPage<T>(gh: Gh, path: string, query = ""): T[] {
  const all: T[] = [];
  for (let page = 1; ; page++) {
    const items = read<T[]>(gh, `${path}?${query}per_page=${PAGE}&page=${page}`);
    all.push(...items);
    if (items.length < PAGE) return all;
  }
}

/** The live check's comment on each issue that has one, by the issue's address: the first that starts with `marker`. */
function notesIn(comments: NoteComment[], marker: string): Map<string, TrackedIssue["note"]> {
  const notes = new Map<string, TrackedIssue["note"]>();
  for (const c of comments) {
    if (c.body.startsWith(marker) && !notes.has(c.issue_url)) notes.set(c.issue_url, { id: c.url, body: c.body });
  }
  return notes;
}

/** Every open issue, oldest first, pull requests left out. */
const openRest = (gh: Gh): RestIssue[] =>
  pageByPage<RestIssue>(gh, `${REPO}/issues`, "state=open&sort=created&direction=asc&").filter((i) => !i.pull_request);

const tracked = (i: RestIssue, parent: TrackedIssue["parent"], note: TrackedIssue["note"]): TrackedIssue => ({
  number: i.number,
  title: i.title,
  body: i.body ?? "",
  labels: names(i),
  parent,
  created: new Date(i.created_at),
  note,
});
const parentFrom = (p: RestIssue): TrackedIssue["parent"] => ({ number: p.number, labels: names(p) });

/** The comments are read for the whole repo at once, in pages: one call per issue would take minutes on a big repo. */
function openIssues(gh: Gh, marker: string): TrackedIssue[] {
  const open = openRest(gh);
  const commented = open.some((i) => i.comments);
  const notes = notesIn(commented ? pageByPage<NoteComment>(gh, `${REPO}/issues/comments`) : [], marker);
  const known = new Map(open.map((i) => [i.url, i]));
  const parentOf = (url: string | null | undefined): TrackedIssue["parent"] => {
    if (!url) return null;
    const p = known.get(url) ?? read<RestIssue>(gh, url); // a closed parent isn't in the list
    known.set(url, p);
    return parentFrom(p);
  };
  return open.map((i) => tracked(i, parentOf(i.parent_issue_url), notes.get(i.url) ?? null));
}

/** The issue GitHub has under this number, or null when it has none: never there (404) or deleted (410). */
function restIssue(gh: Gh, number: number): RestIssue | null {
  try {
    return read<RestIssue>(gh, `${REPO}/issues/${number}`);
  } catch (err) {
    if (err instanceof Error && /\(HTTP 4(?:04|10)\)/.test(err.message)) return null;
    throw err;
  }
}

/** Reads the issue, its own comments when it has any, and its parent: never another issue's comments. */
function openIssue(gh: Gh, number: number, marker: string): TrackedIssue | null {
  const i = restIssue(gh, number);
  if (!i || i.state !== "open" || i.pull_request) return null;
  const comments = i.comments ? list<NoteComment>(gh, `${REPO}/issues/${number}/comments?per_page=100`) : [];
  const parent = i.parent_issue_url ? parentFrom(read<RestIssue>(gh, i.parent_issue_url)) : null;
  return tracked(i, parent, notesIn(comments, marker).get(i.url) ?? null);
}

/** `since` keeps the issues updated since then, which every issue created since then is; the rest are dropped. */
function createdSince(gh: Gh, since: Date): ReturnType<IssueTracker["createdSince"]> {
  const query = `issues?state=all&since=${since.toISOString()}&per_page=100`;
  return list<RestIssue>(gh, `${REPO}/${query}`)
    .filter((i) => !i.pull_request && new Date(i.created_at) >= since)
    .map((i) => ({ number: i.number, created: new Date(i.created_at), body: i.body ?? "" }));
}

function activity(gh: Gh, number: number): Activity {
  const events = list<RestEvent>(gh, `${REPO}/issues/${number}/events?per_page=100`);
  const comments = list<RestComment>(gh, `${REPO}/issues/${number}/comments?per_page=100`);
  return {
    labeled: events
      .filter((e) => e.event === "labeled" && e.label)
      .map((e) => ({ label: e.label!.name, at: new Date(e.created_at) })),
    comments: comments.map((c) => ({ body: c.body, at: new Date(c.created_at) })),
  };
}

const labelPath = (name: string): string => `${REPO}/labels/${encodeURIComponent(name)}`;

export const githubTracker = (gh: Gh): IssueTracker => ({
  openIssues: (marker) => openIssues(gh, marker),
  openIssue: (number, marker) => openIssue(gh, number, marker),
  openTitles: () => openRest(gh).map((i) => ({ number: i.number, title: i.title, url: i.html_url })),
  createdSince: (since) => createdSince(gh, since),
  activity: (number) => activity(gh, number),
  issue: (number) => stored(read<RestIssue>(gh, `${REPO}/issues/${number}`)),
  labels: () =>
    list<RestLabel>(gh, `${REPO}/labels?per_page=100`).map((l): Label => ({
      name: l.name,
      color: l.color,
      description: l.description ?? "",
    })),
  create: (issue, parentId) =>
    stored(
      send<RestIssue>(gh, "POST", `${REPO}/issues`, { ...issue, ...(parentId ? { parent_issue_id: parentId } : {}) }),
    ),
  comment: (number, body) => send<RestComment>(gh, "POST", `${REPO}/issues/${number}/comments`, { body }).html_url,
  writeNote: (issue, body) => {
    if (issue.note) send(gh, "PATCH", issue.note.id, { body });
    else send(gh, "POST", `${REPO}/issues/${issue.number}/comments`, { body });
  },
  changeLabel: (a) => {
    if (a.op === "delete") send(gh, "DELETE", labelPath(a.name));
    else if (a.op === "edit") send(gh, "PATCH", labelPath(a.name), { color: a.color, description: a.description });
    else send(gh, "POST", `${REPO}/labels`, { name: a.name, color: a.color, description: a.description });
  },
});
