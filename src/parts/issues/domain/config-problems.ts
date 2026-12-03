/**
 * Whether a project's issues config is sound, checked before any command runs (spec §1): unique ids, a parent kind
 * that exists, label names and colors GitHub accepts, descriptions of 100 characters or fewer, every kind requiring
 * at least one section, patterns that compile, a `status` family holding the claim and triage values, a `who` family,
 * and counts that make sense. Each problem names the field and how to fix it. Pure.
 */
import type { IssueKind, IssuesConfig, LabelFamily, Section } from "./config.ts";
import { allFamilies, family, labelName, STATUS, WHO } from "./labels.ts";

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VALUE = /^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/;
const COLOR = /^[0-9a-f]{6}$/;
/** The longest label name and description GitHub takes. */
const NAME_MAX = 50;
const ABOUT_MAX = 100;
const dupes = (xs: string[]): string[] => [...new Set(xs.filter((x, i) => xs.indexOf(x) !== i))];
const whole = (n: unknown, least: number): boolean => Number.isInteger(n) && (n as number) >= least;

/** What is wrong with a section's format: a checklist's pattern that isn't one, or a date's warning days. */
function formatProblems(k: IssueKind, s: Section): string[] {
  const field = `kinds: "${k.id}": section "${s.id}"`;
  const pattern = s.items && s.items !== true ? s.items.pattern : null;
  return [
    ...(pattern === null || pattern instanceof RegExp ? [] : [`${field}: items.pattern is not a RegExp; write /…/`]),
    ...(s.items && s.date ? [`${field} is both a checklist and a date; make it one`] : []),
    ...(!s.date || whole(s.date.warnDays, 0)
      ? []
      : [`${field}: date.warnDays is not a whole number of days, 0 or more`]),
  ];
}

/** What is wrong with one kind: its id, its sections' ids and labels, and whether it requires anything. */
function kindProblems(k: IssueKind): string[] {
  const ids = k.sections.map((s) => s.id);
  return [
    ...(ID.test(k.id) ? [] : [`kinds: "${k.id}" is not lower-case words joined by dashes`]),
    ...ids.filter((id) => !ID.test(id)).map((id) => `kinds: "${k.id}": section id "${id}" is not lower-case-dashed`),
    ...dupes(ids).map((id) => `kinds: "${k.id}" has the section id "${id}" twice`),
    ...dupes(k.sections.map((s) => s.label)).map((l) => `kinds: "${k.id}" has the section label "${l}" twice`),
    ...(k.sections.some((s) => s.required) ? [] : [`kinds: "${k.id}" requires no section; mark one required`]),
    ...k.sections.flatMap((s) => formatProblems(k, s)),
  ];
}

/** What is wrong with one label family: its color, and each value's name and description. */
function familyProblems(f: LabelFamily, config: IssuesConfig): string[] {
  const field = `families: "${f.name}"`;
  return [
    ...(COLOR.test(f.color) ? [] : [`${field}: color "${f.color}" is not 6 lower-case hex digits`]),
    ...dupes(f.values.map((v) => v.value)).map((v) => `${field} has the value "${v}" twice`),
    ...f.values.filter((v) => !VALUE.test(v.value)).map((v) => `${field}: "${v.value}" is not words joined by dashes`),
    ...f.values
      .map((v) => labelName(config, f.name, v.value))
      .filter((name) => name.length > NAME_MAX)
      .map((name) => `${field}: the label "${name}" is longer than GitHub's ${NAME_MAX} characters`),
    ...f.values
      .filter((v) => v.about.length > ABOUT_MAX)
      .map((v) => `${field}: "${v.value}"'s description is over ${ABOUT_MAX} characters; shorten it`),
  ];
}

/** The flags `new` takes besides one per family and one per section: a section or family may not take their names. */
const OWN_FLAGS = ["title", "parent", "filed-by", "owner-asked", "dry-run"];

/** What is wrong with the names `new` turns into flags, and with the quoted sentences. */
function flagAndSentenceProblems(config: IssuesConfig): string[] {
  const taken = [...OWN_FLAGS, ...config.families.map((f) => f.name)];
  const sections = config.kinds.flatMap((k) => k.sections.map((s) => ({ kind: k.id, id: s.id })));
  const keys = ["labels", "sections", "sectionFormat", "parent", "title", "secrets", "forms"] as const;
  return [
    ...config.families
      .filter((f) => OWN_FLAGS.includes(f.name))
      .map((f) => `families: "${f.name}" is a flag of \`new\` already; name the family otherwise`),
    ...sections
      .filter((s) => taken.includes(s.id))
      .map((s) => `kinds: "${s.kind}": section id "${s.id}" is a flag of \`new\` already; name the section otherwise`),
    ...keys
      .filter((k) => typeof config.sentences?.[k] !== "string" || !config.sentences[k].trim())
      .map((k) => `sentences.${k}: is missing; quote the sentence of the rules file it breaks`),
  ];
}

/** What is wrong with the fields the part's own steps read: the status and who families, the claim, triage, limits. */
function stepProblems(config: IssuesConfig): string[] {
  const values = (name: string): string[] => family(config, name)?.values.map((v) => v.value) ?? [];
  const status = family(config, STATUS);
  const inStatus = (field: string, value: string): string[] =>
    !status || values(STATUS).includes(value) ? [] : [`${field}: "${value}" is not a value of the ${STATUS} family`];
  return [
    ...(status ? [] : [`families: there is no "${STATUS}" family; the claim and triage values are its values`]),
    ...(family(config, WHO) ? [] : [`families: there is no "${WHO}" family; --filed-by names one of its values`]),
    ...inStatus("claim.value", config.claim?.value),
    ...inStatus("triage", config.triage),
    ...(config.claim?.staleHours > 0 ? [] : ["claim.staleHours: give the hours after which a claim is stale"]),
    ...(whole(config.limits?.issues, 1) ? [] : ["limits.issues: give how many issues, 1 or more"]),
    ...(config.limits?.hours > 0 ? [] : ["limits.hours: give the window's hours"]),
    ...(config.titlePrefix instanceof RegExp ? [] : ["titlePrefix: is not a RegExp; write /…/"]),
    ...(config.labelSeparator === "" ? ['labelSeparator: is empty; use ":" or ": "'] : []),
  ];
}

/** What is wrong with the config itself; each is a fix to `agent-harness.config.ts`, not to an issue. */
export function configProblems(config: IssuesConfig): string[] {
  const families = allFamilies(config);
  const parentFound = config.kinds.some((k) => k.id === config.parentKind);
  return [
    ...dupes(config.kinds.map((k) => k.id)).map((id) => `kinds: "${id}" is defined twice`),
    ...config.kinds.flatMap(kindProblems),
    ...(parentFound ? [] : [`parentKind: "${config.parentKind}" is none of the kinds; name one of them`]),
    ...dupes(families.map((f) => f.name)).map((n) => `families: "${n}" is defined twice`),
    ...families.flatMap((f) => familyProblems(f, config)),
    ...(config.forms.folder.endsWith("/") ? [] : ['forms.folder: end it with "/", as in ".github/ISSUE_TEMPLATE/"']),
    ...(config.protectedLabels ?? [])
      .filter((p) => !p.replace(/\*$/, "").trim())
      .map(() => "protectedLabels: an entry is empty; name the label, or its start followed by *"),
    ...stepProblems(config),
    ...flagAndSentenceProblems(config),
  ];
}
