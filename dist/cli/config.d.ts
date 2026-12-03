import type { IssuesConfig } from "../parts/issues/domain/config.ts";
import { type PresetOptions } from "../parts/issues/domain/house-preset.ts";
export type { IssueKind, IssuesConfig, LabelFamily, Section, Sentences } from "../parts/issues/domain/config.ts";
export type { PresetOptions } from "../parts/issues/domain/house-preset.ts";
/** A project's config. A part missing here is off. */
export type Config = {
    issues?: IssuesConfig;
};
export declare const CONFIG_FILE = "agent-harness.config.ts";
/** The harness's version, from its `package.json`, two folders up from here in `src/cli/` and in `dist/cli/` alike. */
export declare const VERSION: string;
/**
 * The house preset (spec §6) as a project's `issues` section, quoting its rules at this version's tag:
 * `issues: housePreset({ areas: [{ value: "app", about: "The app" }] })`.
 */
export declare const housePreset: (options: PresetOptions) => IssuesConfig;
/** The config in the project's folder; throws when it is missing or exports none. */
export declare function loadConfig(root: string): Promise<Config>;
