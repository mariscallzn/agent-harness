/**
 * The labels a config defines: each family's values joined to the family's name, the kind family made from the
 * kinds, and the protected labels outside every family. Pure.
 */
import type { IssueKind, IssuesConfig, LabelFamily } from "./config.ts";
export declare const labelName: (family: string, value: string) => string;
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
