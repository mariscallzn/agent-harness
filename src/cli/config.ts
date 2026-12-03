/**
 * A project's `agent-harness.config.ts` (decision 0004): one section per part it turns on, and loading it from the
 * project's folder. It is also what the package exports, so a project's config takes its types from here:
 * `import type { Config } from "agent-harness"`.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { IssuesConfig } from "../parts/issues/domain/config.ts";

export type { IssueKind, IssuesConfig, LabelFamily, Section, Sentences } from "../parts/issues/domain/config.ts";

/** A project's config. A part missing here is off. */
export type Config = { issues?: IssuesConfig };

export const CONFIG_FILE = "agent-harness.config.ts";

/** The config in the project's folder; throws when it is missing or exports none. */
export async function loadConfig(root: string): Promise<Config> {
  const file = path.join(root, CONFIG_FILE);
  if (!fs.existsSync(file)) throw new Error(`no ${CONFIG_FILE} in ${root}; run the command from the project's root`);
  const loaded = (await import(pathToFileURL(file).href)) as { default?: Config };
  if (!loaded.default) throw new Error(`${CONFIG_FILE} has no default export: export default { issues: … }`);
  return loaded.default;
}
