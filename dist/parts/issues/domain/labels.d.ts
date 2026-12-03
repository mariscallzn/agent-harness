/**
 * The labels a config defines: each family's values joined to the family's name by the label separator, the kind
 * family made from the kinds, and the protected labels outside every family. Also the two families the part itself
 * reads (spec §1): `status`, which holds the claim and triage values, and `who`, which `--filed-by` names. Pure.
 */
import type { IssueKind, IssuesConfig, LabelFamily } from "./config.ts";
export declare const STATUS = "status";
export declare const WHO = "who";
/** A family's value as a label name: `status:ready`, or `status: ready` with the separator `": "`. */
export declare const labelName: (config: IssuesConfig, family: string, value: string) => string;
/** The family with this name, if the config has one. */
export declare const family: (config: IssuesConfig, name: string) => LabelFamily | undefined;
/** Every label family, the kind family first with one value per kind. */
export declare function allFamilies(config: IssuesConfig): LabelFamily[];
/** Every label the config defines, with its color and description. */
export declare const allLabels: (config: IssuesConfig) => Array<{
    name: string;
    color: string;
    about: string;
}>;
/** The kind an issue's labels name, or null when they name none or several. */
export declare function kindOf(labels: string[], config: IssuesConfig): IssueKind | null;
/** Is this label protected: named in `protectedLabels`, or starting with what comes before a name's ending `*`? */
export declare const isProtected: (label: string, config: IssuesConfig) => boolean;
