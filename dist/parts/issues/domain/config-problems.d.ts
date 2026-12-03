/**
 * Whether a project's issues config is sound, checked before any command runs (spec §1): unique ids, a parent kind
 * that exists, label names and colors GitHub accepts, descriptions of 100 characters or fewer, and every kind requiring
 * at least one section. Each problem names the field and how to fix it. Pure.
 */
import type { IssuesConfig } from "./config.ts";
/** What is wrong with the config itself; each is a fix to `agent-harness.config.ts`, not to an issue. */
export declare function configProblems(config: IssuesConfig): string[];
