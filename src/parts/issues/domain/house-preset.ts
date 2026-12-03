/**
 * The house preset (spec §6; decision 0007): the issue conventions every repo of the owner's shares, as data. A
 * project gives its areas, and may add kinds, protected labels and its known-debt file; the preset sets every other
 * field. Its rules are section 6 of the spec, quoted by a link to the harness's tagged version. Pure: the version comes
 * in.
 */
import type { IssueKind, IssuesConfig, LabelFamily, Section } from "./config.ts";

/** What a project gives the preset: its areas, required, and optionally its own kinds, protected labels and file. */
export type PresetOptions = {
  areas: Array<{ value: string; about: string }>;
  kinds?: IssueKind[];
  protectedLabels?: string[];
  knownDebt?: string;
};

/** Each section's description, by label: the form's help text. */
const ABOUT: Record<string, string> = {
  Goal: "The outcome this umbrella's issues add up to.",
  What: "The change to make, and where.",
  Question: "The question in one line, and why it came up.",
  "User story": "As a ‹role›, I want ‹capability›, so that ‹benefit›.",
  "What happens": "What you saw, with the exact error or output.",
  "Steps to reproduce": "The smallest steps that show it, numbered.",
  "Acceptance criteria": "A checklist of EARS requirements: The / When / While / If / Where … shall …",
  Options: "Each option with what it costs and what it gives.",
  Recommendation: "The option an agent would pick, and why.",
  Decision: "The owner's answer, dated (owner, YYYY-MM-DD).",
  "Where the findings go": "The repo file that will hold what's found; not the comments.",
  "Definition of done": "A checklist: each item an outcome someone can check, naming its proof.",
  Context: "Why this exists and what a newcomer needs: links, related issues, what was tried.",
  "Where to look": "Files, lines, logs or queries that point at the cause.",
  Notes: "Anything else worth knowing.",
};

/** An EARS requirement: it starts with The, When, While, If or Where, and contains shall. */
export const EARS = /^(The|When|While|If|Where)\b.*\bshall\b/;

/** The checklist sections, and the pattern each item keeps. */
const CHECKLISTS: Record<string, true | { pattern: RegExp }> = {
  "Acceptance criteria": { pattern: EARS },
  "Definition of done": true,
};

/** A section from its label, a trailing `*` marking it required; its id is the label in lower case with dashes. */
function section(written: string): Section {
  const label = written.replace(/\*$/, "");
  const items = CHECKLISTS[label];
  const id = label.toLowerCase().replace(/ /g, "-");
  return {
    id,
    label,
    about: ABOUT[label]!,
    required: written.endsWith("*"),
    ...(items ? { start: "- [ ] ", items } : {}),
  };
}

const kind = (id: string, name: string, about: string, sections: string): IssueKind => ({
  id,
  name,
  about,
  sections: sections.split(", ").map(section),
});

const KINDS: IssueKind[] = [
  kind("umbrella", "Umbrella", "Groups the issues of one outcome", "Goal*, Definition of done*, Context*"),
  kind("feature", "Feature", "A new capability", "User story*, Acceptance criteria*, Context*, Notes"),
  kind(
    "bug",
    "Bug",
    "Something that worked, or should, and doesn't",
    "User story*, What happens*, Steps to reproduce*, Acceptance criteria*, Context*, Where to look",
  ),
  kind(
    "tech-debt",
    "Tech debt",
    "Works, but breaks a rule or carries risk; no change users see",
    "User story*, Acceptance criteria*, Context*, Where to look",
  ),
  kind("chore", "Chore", "Upkeep, tooling or housekeeping", "What*, Definition of done*, Context*"),
  kind(
    "decision",
    "Decision",
    "A call that is the owner's",
    "Question*, Options*, Recommendation, Decision, Definition of done*",
  ),
  kind(
    "spike",
    "Spike",
    "A question to answer from research before deciding or building",
    "Question*, Where the findings go*, Definition of done*, Context*",
  ),
];

const family = (name: string, about: string, color: string, values: Array<[string, string]>): LabelFamily => ({
  name,
  about,
  color,
  count: "one",
  values: values.map(([value, text]) => ({ value, about: text })),
});

const FAMILIES: LabelFamily[] = [
  family("priority", "How soon it should be done", "d93f0b", [
    ["P0", "now: broken or blocking"],
    ["P1", "next"],
    ["P2", "soon"],
    ["P3", "someday"],
  ]),
  family("status", "Where the work stands", "fbca04", [
    ["needs-refinement", "waits for the owner's answers"],
    ["ready", "can start"],
    ["in-progress", "claimed"],
    ["blocked", "waits on another issue or something outside"],
  ]),
  family("who", "Who works on it", "1d76db", [
    ["owner", "the owner"],
    ["claude", "a Claude Code session"],
    ["agy", "Antigravity: research only, never code"],
    ["phone-agent", "with the owner's approval"],
  ]),
];

/** The rules in words, quoted from section 6 of the spec. */
const SENTENCES: IssuesConfig["sentences"] = {
  labels: "Every issue has exactly one type, priority, status and who label, and one or more area labels.",
  sections: "Every required section of the issue's type is filled.",
  sectionFormat:
    "Code issues state a user story and acceptance criteria in EARS; every other issue has a definition of done.",
  parent: "Every issue but an umbrella has exactly one parent, and the parent is an umbrella.",
  title: "No title starts with a prefix: the type is a label.",
  secrets: "No issue holds a card number, an account number or a key.",
  forms: "The issue forms are generated by agent-harness; no one edits one by hand.",
};

/** The spec's section 6 at the harness's tag for this version. */
export const presetRules = (version: string): string =>
  `https://github.com/mariscallzn/agent-harness/blob/v${version}/docs/parts/issues.md#6-the-house-preset`;

/** A project's `issues` section: the preset with the project's areas, and its own kinds, labels and file if given. */
export const housePreset = (options: PresetOptions, version: string): IssuesConfig => ({
  kinds: [...KINDS, ...(options.kinds ?? [])],
  kindFamily: { name: "type", about: "What sort of issue it is", color: "5319e7" },
  families: [
    ...FAMILIES,
    {
      name: "area",
      about: "Which part of the project it touches",
      color: "0e8a16",
      count: "some",
      values: options.areas,
    },
  ],
  labelSeparator: ": ",
  parentKind: "umbrella",
  ...(options.protectedLabels ? { protectedLabels: options.protectedLabels } : {}),
  titlePrefix: /^\s*(?:\[[^\]]*\]|[A-Za-z][\w-]*(?:\([^)]*\))?:)\s/,
  rulesFile: presetRules(version),
  sentences: SENTENCES,
  forms: {
    folder: ".github/ISSUE_TEMPLATE/",
    header: "# Generated by agent-harness from the house preset; don't edit it.",
  },
  claim: { value: "in-progress", staleHours: 24 },
  triage: "needs-refinement",
  limits: { issues: 10, hours: 12 },
  ...(options.knownDebt ? { knownDebt: options.knownDebt } : {}),
});
