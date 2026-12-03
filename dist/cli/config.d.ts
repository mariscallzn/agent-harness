import type { IssuesConfig } from "../parts/issues/domain/config.ts";
export type { IssueKind, IssuesConfig, LabelFamily, Section, Sentences } from "../parts/issues/domain/config.ts";
/** A project's config. A part missing here is off. */
export type Config = {
    issues?: IssuesConfig;
};
export declare const CONFIG_FILE = "agent-harness.config.ts";
/** The config in the project's folder; throws when it is missing or exports none. */
export declare function loadConfig(root: string): Promise<Config>;
