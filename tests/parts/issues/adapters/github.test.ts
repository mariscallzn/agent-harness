/**
 * Tests of the issue tracker on GitHub against a fake gh that answers REST calls from data and records every write:
 * every call is `gh api` (REST), open issues are read across pages with their parent and the live check's comment, an
 * issue is created with its labels and parent in one call, and comments and labels are written. No test reaches
 * GitHub.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { githubTracker, type Gh } from "../../../../src/parts/issues/adapters/github.ts";
import { MARKER } from "../../../../src/parts/issues/domain/live-note.ts";

const API = "https://api.github.com/repos/o/r";
const at = (n: number): string => `${API}/issues/${n}`;
type Comment = { url: string; body: string; created_at?: string };
type Event = { event: string; created_at: string; label?: { name: string } };
type Data = {
  number: number;
  labels: string[];
  parent?: number;
  created?: string;
  comments?: Comment[];
  events?: Event[];
};

/** An issue as the REST API gives it. */
const rest = (d: Data) => ({
  id: 100 + d.number,
  number: d.number,
  title: `Issue ${d.number}`,
  body: d.number % 2 ? `body ${d.number}` : null,
  url: at(d.number),
  html_url: `https://github.com/o/r/issues/${d.number}`,
  labels: d.labels.map((name) => ({ name })),
  comments: d.comments?.length ?? 0,
  created_at: d.created ?? "2026-12-01T09:00:00Z",
  parent_issue_url: d.parent ? at(d.parent) : null,
});

/** A fake gh over these open issues (and closed ones it reads one by one); `calls` records every call. */
function fake(open: Data[], closed: Data[] = []) {
  const calls: string[] = [];
  const pages = <T>(items: T[]): T[][] => [items.slice(0, 2), items.slice(2)];
  const answer = (path: string, method: string, input?: string): unknown => {
    if (method === "POST" && path.endsWith("/issues")) {
      const sent = JSON.parse(input!) as { labels: string[]; parent_issue_id?: number };
      return rest({ number: 42, labels: sent.labels, parent: sent.parent_issue_id && sent.parent_issue_id - 100 });
    }
    if (method === "POST" && path.endsWith("/comments"))
      return { ...JSON.parse(input!), html_url: "https://github.com/o/r/issues/2#issuecomment-7" };
    if (method !== "GET") return input ? JSON.parse(input) : "";
    if (path.includes("/issues?"))
      return pages([
        ...open.slice(0, 1).map(rest),
        { ...rest({ number: 99, labels: [] }), pull_request: {} },
        ...open.slice(1).map(rest),
      ]);
    if (path.includes("/labels?")) return pages([{ name: "bug", color: "d73a4a", description: null, id: 1 }]);
    const comments = /issues\/(\d+)\/comments\?/.exec(path);
    if (comments) return pages(open.find((d) => d.number === Number(comments[1]))!.comments!);
    const events = /issues\/(\d+)\/events\?/.exec(path);
    if (events) return pages(open.find((d) => d.number === Number(events[1]))!.events!);
    const one = [...open, ...closed].find((d) => path.endsWith(`/issues/${d.number}`));
    if (!one) throw new Error(`gh api ${path} failed: Not Found (HTTP 404)`);
    return rest(one);
  };
  const gh: Gh = (args, input) => {
    assert.equal(args[0], "api", "every call is gh api");
    const m = args.indexOf("--method");
    const method = m < 0 ? "GET" : args[m + 1]!;
    const path = args[1]!.replace("repos/{owner}/{repo}", API);
    calls.push(`${method} ${path.replace(API, "")}${input ? ` ${input}` : ""}`);
    const out = answer(path, method, input);
    return out === "" ? "" : JSON.stringify(out);
  };
  return { tracker: githubTracker(gh), calls };
}

test("open issues are read across pages, without pull requests, with their parent and the live check's comment", () => {
  const note = { url: `${API}/issues/comments/9`, body: `${MARKER}\nold` };
  const comments = [{ url: `${API}/issues/comments/8`, body: "a person's comment" }, note];
  const open = [
    { number: 1, labels: ["kind:umbrella"] },
    { number: 2, labels: ["kind:task"], parent: 1, comments },
    { number: 3, labels: [], parent: 5 },
  ];
  const { tracker } = fake(open, [{ number: 5, labels: ["kind:umbrella"] }]);
  const read = tracker.openIssues(MARKER);
  assert.deepEqual(
    read.map((i) => [i.number, i.body, i.parent, i.note?.id ?? null]),
    [
      [1, "body 1", null, null],
      [2, "", { number: 1, labels: ["kind:umbrella"] }, note.url],
      [3, "body 3", { number: 5, labels: ["kind:umbrella"] }, null],
    ],
  );
});

test("one issue, open or closed, with its id and its parent's number; a missing one throws", () => {
  const { tracker } = fake([{ number: 2, labels: ["a"], parent: 1 }]);
  assert.deepEqual(tracker.issue(2), {
    id: 102,
    number: 2,
    url: "https://github.com/o/r/issues/2",
    labels: ["a"],
    parent: 1,
  });
  assert.throws(() => tracker.issue(7), /Not Found/);
});

test("an issue is created with its labels and its parent in one call", () => {
  const { tracker, calls } = fake([]);
  const made = tracker.create({ title: "T", body: "B", labels: ["kind:task"] }, 101);
  assert.deepEqual(made, {
    id: 142,
    number: 42,
    url: "https://github.com/o/r/issues/42",
    labels: ["kind:task"],
    parent: 1,
  });
  assert.deepEqual(calls, ['POST /issues {"title":"T","body":"B","labels":["kind:task"],"parent_issue_id":101}']);
  tracker.create({ title: "U", body: "B", labels: [] }, null);
  assert.equal(calls[1], 'POST /issues {"title":"U","body":"B","labels":[]}');
});

test("the live check's comment is added, or its own comment edited", () => {
  const { tracker, calls } = fake([]);
  const issue = { number: 2, title: "", body: "", labels: [], parent: null, created: new Date(0) };
  tracker.writeNote({ ...issue, note: null }, "new");
  tracker.writeNote({ ...issue, note: { id: `${API}/issues/comments/9`, body: "old" } }, "now");
  assert.deepEqual(calls, ['POST /issues/2/comments {"body":"new"}', 'PATCH /issues/comments/9 {"body":"now"}']);
});

test("labels are read as name, color and description, and changed through REST", () => {
  const { tracker, calls } = fake([]);
  assert.deepEqual(tracker.labels(), [{ name: "bug", color: "d73a4a", description: "" }]);
  tracker.changeLabel({ op: "create", name: "who: owner", color: "1d76db", description: "The owner" });
  tracker.changeLabel({ op: "edit", name: "who: owner", color: "1d76db", description: "Owner" });
  tracker.changeLabel({ op: "delete", name: "bug" });
  assert.deepEqual(calls.slice(1), [
    'POST /labels {"name":"who: owner","color":"1d76db","description":"The owner"}',
    'PATCH /labels/who%3A%20owner {"color":"1d76db","description":"Owner"}',
    "DELETE /labels/bug",
  ]);
});

test("open issues carry when they were created; open titles leave pull requests out", () => {
  const { tracker } = fake([
    { number: 1, labels: [], created: "2026-12-02T10:00:00Z" },
    { number: 2, labels: [] },
  ]);
  assert.deepEqual(
    tracker.openIssues(MARKER).map((i) => i.created.toISOString()),
    ["2026-12-02T10:00:00.000Z", "2026-12-01T09:00:00.000Z"],
  );
  assert.deepEqual(tracker.openTitles(), [
    { number: 1, title: "Issue 1", url: "https://github.com/o/r/issues/1" },
    { number: 2, title: "Issue 2", url: "https://github.com/o/r/issues/2" },
  ]);
});

test("issues created since a time are read from every state, updated-since narrowed to created-since", () => {
  const { tracker, calls } = fake([
    { number: 1, labels: [], created: "2026-12-02T10:00:00Z" },
    { number: 3, labels: [], created: "2026-11-30T10:00:00Z" },
  ]);
  const since = new Date("2026-12-01T00:00:00Z");
  assert.deepEqual(tracker.createdSince(since), [
    { number: 1, created: new Date("2026-12-02T10:00:00Z"), body: "body 1" },
  ]);
  assert.deepEqual(calls, ["GET /issues?state=all&since=2026-12-01T00:00:00.000Z&per_page=100"]);
});

test("an issue's activity is its labeled events and its comments, each with when", () => {
  const { tracker } = fake([
    {
      number: 2,
      labels: [],
      events: [
        { event: "labeled", created_at: "2026-12-01T10:00:00Z", label: { name: "status:in-progress" } },
        { event: "assigned", created_at: "2026-12-01T11:00:00Z" },
      ],
      comments: [{ url: "c", body: "taking it", created_at: "2026-12-02T08:00:00Z" }],
    },
  ]);
  assert.deepEqual(tracker.activity(2), {
    labeled: [{ label: "status:in-progress", at: new Date("2026-12-01T10:00:00Z") }],
    comments: [{ body: "taking it", at: new Date("2026-12-02T08:00:00Z") }],
  });
});

test("a comment is added through REST and its link returned", () => {
  const { tracker, calls } = fake([]);
  assert.equal(tracker.comment(2, "same"), "https://github.com/o/r/issues/2#issuecomment-7");
  assert.deepEqual(calls, ['POST /issues/2/comments {"body":"same"}']);
});
