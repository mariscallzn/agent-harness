/**
 * The issue tracker on GitHub, through the gh CLI's REST calls (`gh api`): every call is REST, because some Claude
 * sessions can't reach GitHub's GraphQL API (spec §3). gh picks the repo from `GH_REPO` (as in CI) or the checkout's
 * remote, and the token from its login or `GH_TOKEN`. The runner is passed in, so tests answer from data.
 */
import { spawnSync } from "node:child_process";
export const runGh = (args, input) => {
    const r = spawnSync("gh", args, { input, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    if (r.error)
        throw r.error;
    if (r.status !== 0)
        throw new Error(`gh ${args.slice(0, 2).join(" ")} failed: ${r.stderr.trim()}`);
    return r.stdout;
};
const REPO = "repos/{owner}/{repo}";
const names = (i) => i.labels.map((l) => l.name);
const numberIn = (url) => (url ? Number(/\/(\d+)$/.exec(url)?.[1]) : null);
const stored = (i) => ({
    id: i.id,
    number: i.number,
    url: i.html_url,
    labels: names(i),
    parent: numberIn(i.parent_issue_url),
});
/** GETs one REST address: a path such as `repos/{owner}/{repo}/issues/3`, or an API URL GitHub gave. */
const read = (gh, path) => JSON.parse(gh(["api", path]));
/** Every item of a REST list, all its pages. */
const list = (gh, path) => JSON.parse(gh(["api", path, "--paginate", "--slurp"])).flat();
/** Sends a REST call with this method, and `body` as JSON when given; returns GitHub's answer. */
function send(gh, method, path, body) {
    const args = ["api", path, "--method", method];
    const out = body ? gh([...args, "--input", "-"], JSON.stringify(body)) : gh(args);
    return (out.trim() ? JSON.parse(out) : {});
}
/** The comment on `issue` that starts with `marker`; an issue with no comments costs no call. */
function noteOf(gh, issue, marker) {
    if (!issue.comments)
        return null;
    const comments = list(gh, `${issue.url}/comments?per_page=100`);
    const found = comments.find((c) => c.body.startsWith(marker));
    return found ? { id: found.url, body: found.body } : null;
}
/** Every open issue, oldest first, pull requests left out. */
const openRest = (gh) => list(gh, `${REPO}/issues?state=open&sort=created&direction=asc&per_page=100`).filter((i) => !i.pull_request);
function openIssues(gh, marker) {
    const open = openRest(gh);
    const known = new Map(open.map((i) => [i.url, i]));
    const parentOf = (url) => {
        if (!url)
            return null;
        const p = known.get(url) ?? read(gh, url); // a closed parent isn't in the list
        known.set(url, p);
        return { number: p.number, labels: names(p) };
    };
    return open.map((i) => ({
        number: i.number,
        title: i.title,
        body: i.body ?? "",
        labels: names(i),
        parent: parentOf(i.parent_issue_url),
        created: new Date(i.created_at),
        note: noteOf(gh, i, marker),
    }));
}
/** `since` keeps the issues updated since then, which every issue created since then is; the rest are dropped. */
function createdSince(gh, since) {
    const query = `issues?state=all&since=${since.toISOString()}&per_page=100`;
    return list(gh, `${REPO}/${query}`)
        .filter((i) => !i.pull_request && new Date(i.created_at) >= since)
        .map((i) => ({ number: i.number, created: new Date(i.created_at), body: i.body ?? "" }));
}
function activity(gh, number) {
    const events = list(gh, `${REPO}/issues/${number}/events?per_page=100`);
    const comments = list(gh, `${REPO}/issues/${number}/comments?per_page=100`);
    return {
        labeled: events
            .filter((e) => e.event === "labeled" && e.label)
            .map((e) => ({ label: e.label.name, at: new Date(e.created_at) })),
        comments: comments.map((c) => ({ body: c.body, at: new Date(c.created_at) })),
    };
}
const labelPath = (name) => `${REPO}/labels/${encodeURIComponent(name)}`;
export const githubTracker = (gh) => ({
    openIssues: (marker) => openIssues(gh, marker),
    openTitles: () => openRest(gh).map((i) => ({ number: i.number, title: i.title, url: i.html_url })),
    createdSince: (since) => createdSince(gh, since),
    activity: (number) => activity(gh, number),
    issue: (number) => stored(read(gh, `${REPO}/issues/${number}`)),
    labels: () => list(gh, `${REPO}/labels?per_page=100`).map((l) => ({
        name: l.name,
        color: l.color,
        description: l.description ?? "",
    })),
    create: (issue, parentId) => stored(send(gh, "POST", `${REPO}/issues`, { ...issue, ...(parentId ? { parent_issue_id: parentId } : {}) })),
    comment: (number, body) => send(gh, "POST", `${REPO}/issues/${number}/comments`, { body }).html_url,
    writeNote: (issue, body) => {
        if (issue.note)
            send(gh, "PATCH", issue.note.id, { body });
        else
            send(gh, "POST", `${REPO}/issues/${issue.number}/comments`, { body });
    },
    changeLabel: (a) => {
        if (a.op === "delete")
            send(gh, "DELETE", labelPath(a.name));
        else if (a.op === "edit")
            send(gh, "PATCH", labelPath(a.name), { color: a.color, description: a.description });
        else
            send(gh, "POST", `${REPO}/labels`, { name: a.name, color: a.color, description: a.description });
    },
});
