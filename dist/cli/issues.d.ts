import { type Config } from "./config.ts";
import { type Exit } from "./exit.ts";
/** Runs `agent-harness issues <action> …` in the project at `root`. */
export declare function runIssues(args: string[], config: Config, root: string): Exit;
