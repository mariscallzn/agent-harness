/**
 * Whether a project's issues config is sound, checked before any command runs (spec §1): unique ids, a parent kind
 * that exists, label names and colors GitHub accepts, descriptions of 100 characters or fewer, every kind requiring
 * at least one section, patterns that compile, a `status` family holding the claim and triage values, a `who` family,
 * and counts that make sense. Each problem names the field and how to fix it. Pure.
 */
import type { IssuesConfig } from "./config.ts";
/** What is wrong with the config itself; each is a fix to `agent-harness.config.ts`, not to an issue. */
export declare function configProblems(config: IssuesConfig): string[];
