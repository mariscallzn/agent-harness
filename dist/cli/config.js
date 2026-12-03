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
export const CONFIG_FILE = "agent-harness.config.ts";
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
