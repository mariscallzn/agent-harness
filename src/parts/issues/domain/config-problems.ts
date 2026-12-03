/**
 * Whether a project's issues config is sound, checked before any command runs (spec §1): unique ids, a parent kind
 * that exists, label names and colors GitHub accepts, descriptions of 100 characters or fewer, and every kind requiring
 * at least one section. Each problem names the field and how to fix it. Pure.
 */
import type { IssueKind, IssuesConfig, LabelFamily } from "./config.ts";
import { allFamilies, labelName } from "./labels.ts";

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VALUE = /^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/;
const COLOR = /^[0-9a-f]{6}$/;
/** The longest label name and description GitHub takes. */
const NAME_MAX = 50;
const ABOUT_MAX = 100;
const dupes = (xs: string[]): string[] => [...new Set(xs.filter((x, i) => xs.indexOf(x) !== i))];

/** What is wrong with one kind: its id, its sections' ids and labels, and whether it requires anything. */
function kindProblems(k: IssueKind): string[] {
  const ids = k.sections.map((s) => s.id);
  return [
    ...(ID.test(k.id) ? [] : [`kinds: "${k.id}" is not lower-case words joined by dashes`]),
    ...ids.filter((id) => !ID.test(id)).map((id) => `kinds: "${k.id}": section id "${id}" is not lower-case-dashed`),
    ...dupes(ids).map((id) => `kinds: "${k.id}" has the section id "${id}" twice`),
    ...dupes(k.sections.map((s) => s.label)).map((l) => `kinds: "${k.id}" has the section label "${l}" twice`),
    ...(k.sections.some((s) => s.required) ? [] : [`kinds: "${k.id}" requires no section; mark one required`]),
  ];
}

/** What is wrong with one label family: its color, and each value's name and description. */
function familyProblems(f: LabelFamily): string[] {
  const field = `families: "${f.name}"`;
  return [
    ...(COLOR.test(f.color) ? [] : [`${field}: color "${f.color}" is not 6 lower-case hex digits`]),
    ...dupes(f.values.map((v) => v.value)).map((v) => `${field} has the value "${v}" twice`),
    ...f.values.filter((v) => !VALUE.test(v.value)).map((v) => `${field}: "${v.value}" is not words joined by dashes`),
    ...f.values
      .map((v) => labelName(f.name, v.value))
      .filter((name) => name.length > NAME_MAX)
      .map((name) => `${field}: the label "${name}" is longer than GitHub's ${NAME_MAX} characters`),
    ...f.values
      .filter((v) => v.about.length > ABOUT_MAX)
      .map((v) => `${field}: "${v.value}"'s description is over ${ABOUT_MAX} characters; shorten it`),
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
    ...families.flatMap(familyProblems),
    ...(config.forms.folder.endsWith("/") ? [] : ['forms.folder: end it with "/", as in ".github/ISSUE_TEMPLATE/"']),
    ...(config.protectedLabels ?? [])
      .filter((p) => !p.replace(/\*$/, "").trim())
      .map(() => "protectedLabels: an entry is empty; name the label, or its start followed by *"),
  ];
}
