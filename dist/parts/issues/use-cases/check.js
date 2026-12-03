/**
 * `agent-harness issues check` (spec §3, `check`), offline, inside each project's verify: every committed form is
 * exactly what the config generates, no other file sits in the forms folder, and every quoted rule sentence is still
 * in the rules file. The config itself is checked before any command runs. No GitHub call.
 */
import { findingLine } from "../domain/finding.js";
import { formFindings } from "../domain/forms.js";
import { sentenceProblems } from "../domain/rules-file.js";
export function check(config, files) {
    const present = files.list(config.forms.folder);
    const problems = [
        ...sentenceProblems(config, files.read(config.rulesFile)),
        ...formFindings(config, present, (path) => files.read(path)).map(findingLine),
    ];
    if (problems.length)
        return { ok: false, lines: problems };
    return {
        ok: true,
        lines: [`the config is sound, its rule sentences are written, and ${present.length} forms match it`],
    };
}
