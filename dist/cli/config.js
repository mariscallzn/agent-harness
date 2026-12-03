var __rewriteRelativeImportExtension = (this && this.__rewriteRelativeImportExtension) || function (path, preserveJsx) {
    if (typeof path === "string" && /^\.\.?\//.test(path)) {
        return path.replace(/\.(tsx)$|((?:\.d)?)((?:\.[^./]+?)?)\.([cm]?)ts$/i, function (m, tsx, d, ext, cm) {
            return tsx ? preserveJsx ? ".jsx" : ".js" : d && (!ext || !cm) ? m : (d + ext + "." + cm.toLowerCase() + "js");
        });
    }
    return path;
};
/**
 * A project's `agent-harness.config.ts` (decision 0004): one section per part it turns on, and loading it from the
 * project's folder. It is also what the package exports, so a project's config takes its types from here:
 * `import type { Config } from "agent-harness"`.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { housePreset as preset } from "../parts/issues/domain/house-preset.js";
export const CONFIG_FILE = "agent-harness.config.ts";
/** The harness's version, from its `package.json`, two folders up from here in `src/cli/` and in `dist/cli/` alike. */
export const VERSION = JSON.parse(fs.readFileSync(new URL("../../package.json", import.meta.url), "utf8")).version;
/**
 * The house preset (spec §6) as a project's `issues` section, quoting its rules at this version's tag:
 * `issues: housePreset({ areas: [{ value: "app", about: "The app" }] })`.
 */
export const housePreset = (options) => preset(options, VERSION);
/** The config in the project's folder; throws when it is missing or exports none. */
export async function loadConfig(root) {
    const file = path.join(root, CONFIG_FILE);
    if (!fs.existsSync(file))
        throw new Error(`no ${CONFIG_FILE} in ${root}; run the command from the project's root`);
    const loaded = (await import(__rewriteRelativeImportExtension(pathToFileURL(file).href)));
    if (!loaded.default)
        throw new Error(`${CONFIG_FILE} has no default export: export default { issues: … }`);
    return loaded.default;
}
