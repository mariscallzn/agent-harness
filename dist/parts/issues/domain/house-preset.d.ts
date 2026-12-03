/**
 * The house preset (spec §6; decision 0007): the issue conventions every repo of the owner's shares, as data. A
 * project gives its areas, and may add kinds, protected labels and its known-debt file; the preset sets every other
 * field. Its rules are section 6 of the spec, quoted by a link to the harness's tagged version. Pure: the version comes
 * in.
 */
import type { IssueKind, IssuesConfig } from "./config.ts";
/** What a project gives the preset: its areas, required, and optionally its own kinds, protected labels and file. */
export type PresetOptions = {
    areas: Array<{
        value: string;
        about: string;
    }>;
    kinds?: IssueKind[];
    protectedLabels?: string[];
    knownDebt?: string;
};
/** An EARS requirement: it starts with The, When, While, If or Where, and contains shall. */
export declare const EARS: RegExp;
/** The spec's section 6 at the harness's tag for this version. */
export declare const presetRules: (version: string) => string;
/** A project's `issues` section: the preset with the project's areas, and its own kinds, labels and file if given. */
export declare const housePreset: (options: PresetOptions, version: string) => IssuesConfig;
