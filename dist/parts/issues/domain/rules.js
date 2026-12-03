/**
 * The rules every issue keeps (spec §2), judged from its title, body, labels and parent: one label per `one` family
 * and one or more per `some` family, no label outside the families unless it is protected, every required section
 * filled, the parent rule, and no title prefix. Each rule is a function in a list; a new rule is added to the list and
 * `issueFindings` doesn't change. Pure.
 */
import { filled, parseBody } from "./body.js";
import { quoted } from "./finding.js";
import { named } from "./issue.js";
import { allFamilies, isProtected, kindOf, labelName } from "./labels.js";
const labelCounts = (issue, config) => allFamilies(config).flatMap((f) => {
    const names = f.values.map((v) => labelName(f.name, v.value));
    const n = issue.labels.filter((l) => names.includes(l)).length;
    const source = quoted(config, "labels");
    if (n === 0) {
        const fix = `add ${f.count === "one" ? "one" : "one or more"} of: ${names.map((x) => `\`${x}\``).join(", ")}`;
        return [{ why: `${named(issue)} has no ${f.name} label`, source, fix, missing: true }];
    }
    if (n > 1 && f.count === "one") {
        return [{ why: `${named(issue)} has ${n} ${f.name} labels`, source, fix: "keep exactly one", missing: false }];
    }
    return [];
});
const strayLabels = (issue, config) => {
    const known = new Set(allFamilies(config).flatMap((f) => f.values.map((v) => labelName(f.name, v.value))));
    return issue.labels
        .filter((l) => !known.has(l) && !isProtected(l, config))
        .map((l) => ({
        why: `${named(issue)} has the label \`${l}\`, which is in no family`,
        source: quoted(config, "labels"),
        fix: "remove it; a new label is an entry in agent-harness.config.ts, then `agent-harness issues labels-sync`",
        missing: false,
    }));
};
const sections = (issue, config) => {
    const kind = kindOf(issue.labels, config);
    if (!kind)
        return [];
    const body = parseBody(issue.body);
    return kind.sections
        .filter((s) => s.required && !filled(body.get(s.label), s))
        .map((s) => ({
        why: `${named(issue)} leaves "${s.label}" empty, which kind ${kind.id} requires`,
        source: quoted(config, "sections"),
        fix: `fill its \`### ${s.label}\` section: ${s.about.replace(/\.$/, "")}`,
        missing: false,
    }));
};
const parent = (issue, config) => {
    const kind = kindOf(issue.labels, config);
    if (!kind)
        return [];
    const source = quoted(config, "parent");
    const top = config.parentKind;
    if (kind.id === top) {
        if (!issue.parent)
            return [];
        const fix = `remove it from #${issue.parent.number}'s sub-issues; kind ${top} sits at the top`;
        return [{ why: `${named(issue)} is of kind ${top} and has a parent`, source, fix, missing: false }];
    }
    if (!issue.parent) {
        const fix = `add it as a sub-issue of an issue of kind ${top}`;
        return [{ why: `${named(issue)} has no parent`, source, fix, missing: true }];
    }
    const above = kindOf(issue.parent.labels, config)?.id ?? "none";
    if (above === top)
        return [];
    const why = `${named(issue)}'s parent #${issue.parent.number} is of kind ${above}, not ${top}`;
    return [{ why, source, fix: `move it under an issue of kind ${top}`, missing: false }];
};
const title = (issue, config) => {
    if (!config.titlePrefix.test(issue.title))
        return [];
    const why = `${named(issue)}'s title "${issue.title}" starts with a prefix`;
    return [{ why, source: quoted(config, "title"), fix: "drop the prefix; the kind is a label", missing: false }];
};
/** The rules, in the order findings are reported. */
const RULES = [labelCounts, strayLabels, sections, parent, title];
/** Every finding for one issue. */
export const issueFindings = (issue, config) => RULES.flatMap((r) => r(issue, config));
