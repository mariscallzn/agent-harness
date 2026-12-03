#!/usr/bin/env node
/**
 * The `agent-harness` command (decision 0004): `agent-harness <part> <action> …`. The composition root (decision
 * 0008): loads the project's config from the folder it runs in, hands the part its arguments, prints what comes back
 * and exits. Only this folder touches `process`.
 */
import process from "node:process";
import { loadConfig, type Config } from "./config.ts";
import type { Exit } from "./exit.ts";
import { runIssues } from "./issues.ts";

const PARTS: Record<string, (args: string[], config: Config, root: string) => Exit> = { issues: runIssues };
const HELP = `Usage: agent-harness <part> <action> …\nParts: ${Object.keys(PARTS).join(", ")}`;

async function main(argv: string[]): Promise<Exit> {
  const [name, ...rest] = argv;
  const part = name === undefined ? undefined : PARTS[name];
  if (!part) return { code: 2, lines: [name ? `no part "${name}"` : "name a part", "", HELP] };
  try {
    const root = process.cwd();
    return part(rest, await loadConfig(root), root);
  } catch (err) {
    return { code: 1, lines: [err instanceof Error ? err.message : String(err)] };
  }
}

const exit = await main(process.argv.slice(2));
const text = exit.lines.length ? `${exit.lines.join("\n")}\n` : "";
(exit.code === 0 ? process.stdout : process.stderr).write(text);
process.exitCode = exit.code;
