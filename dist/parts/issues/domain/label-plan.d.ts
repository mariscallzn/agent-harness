/**
 * The plan that makes a repo's labels match the config (spec §3, `labels-sync`): create what is missing, edit what
 * differs in color or description, delete every other label except protected ones, which it never changes. Pure: the
 * repo's labels and the config come in, the changes come out, so `--dry-run` prints the same plan the sync applies.
 */
import type { IssuesConfig } from "./config.ts";
export type Label = {
    name: string;
    color: string;
    description: string;
};
export type LabelAction = ({
    op: "create" | "edit";
} & Label) | {
    op: "delete";
    name: string;
};
export declare function planLabels(have: Label[], config: IssuesConfig): LabelAction[];
/** One change, as a line a person reads. */
export declare const describeAction: (a: LabelAction) => string;
