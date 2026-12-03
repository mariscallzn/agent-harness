/**
 * The layers of decision 0008: each file under `src/` has a layer, found from its path, and imports, reads the clock
 * and uses `process` only as its layer allows.
 */
import path from "node:path";
import { code, typescript, type Rule } from "./source.ts";

type Layer = "domain" | "ports" | "use-cases" | "adapters" | "cli";
/** Where a file sits: its owner (`core`, `part:<name>` or `cli`) and its layer. */
type Place = { owner: string; layer: Layer };

/** What each layer may import, inside its own part or `src/core/`. Adapters may import only core's adapters. */
const MAY_IMPORT: Record<Exclude<Layer, "cli">, Layer[]> = {
  domain: ["domain"],
  ports: ["domain"],
  "use-cases": ["domain", "ports"],
  adapters: ["domain", "ports", "adapters"],
};
/** The packages and `node:` modules each inner layer may import: only `yaml`, in the domain. */
const MAY_USE: Record<string, string[]> = { domain: ["yaml"], ports: [], "use-cases": [] };
const CLOCK_ADAPTER = /^src\/(?:core|parts\/[a-z0-9-]+)\/adapters\/clock\.ts$/;

function placeOf(file: string): Place | null {
  if (file.startsWith("src/cli/")) return { owner: "cli", layer: "cli" };
  const m = /^src\/(core|parts\/([a-z0-9-]+))\/(domain|ports|use-cases|adapters)\//.exec(file);
  if (!m) return null;
  return { owner: m[2] ? `part:${m[2]}` : "core", layer: m[3] as Layer };
}

/** Every module a file imports or re-exports, statically or dynamically. */
function importsOf(text: string): string[] {
  const re =
    /^[ \t]*(?:import|export)\b[^;'"]*?\bfrom\s*["']([^"']+)["']|^[ \t]*import\s*["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)/gm;
  return [...code(text).matchAll(re)].map((m) => (m[1] ?? m[2] ?? m[3])!);
}

const resolve = (from: string, spec: string): string =>
  path.posix.normalize(path.posix.join(path.posix.dirname(from), spec));

/** Why `file` may not import `spec`, or null when it may. */
function importProblem(file: string, place: Place, spec: string): string | null {
  if (!spec.startsWith(".")) {
    if (place.layer === "cli" || place.layer === "adapters") return null;
    return MAY_USE[place.layer]!.includes(spec) ? null : `the ${place.layer} layer imports no package or node: module`;
  }
  const target = resolve(file, spec);
  const there = placeOf(target);
  if (!there) return `${target} is in no layer`;
  if (there.owner === "cli") return place.owner === "cli" ? null : "nothing imports the CLI";
  if (place.layer === "cli") return null;
  if (place.owner === "core" && there.owner !== "core") return "core imports no part";
  if (there.owner !== "core" && there.owner !== place.owner) return "a part imports no other part";
  if (!MAY_IMPORT[place.layer].includes(there.layer)) return `the ${place.layer} layer may not import ${there.layer}`;
  if (place.layer === "adapters" && there.layer === "adapters" && there.owner !== "core") {
    return "an adapter imports only core's adapters";
  }
  return null;
}

/** Every way the source breaks the layers, one line each. */
export const layers: Rule = ({ src }) =>
  typescript(src).flatMap(({ path: file, text }) => {
    const place = placeOf(file);
    if (!place) return [`${file}: is in no layer; put it in src/cli/ or a layer of src/core/ or a part`];
    const body = code(text);
    return [
      ...importsOf(text).flatMap((spec) => {
        const why = importProblem(file, place, spec);
        return why ? [`${file}: imports "${spec}": ${why}`] : [];
      }),
      ...(/\bDate\.now\(|\bnew Date\(\s*\)/.test(body) && !CLOCK_ADAPTER.test(file)
        ? [`${file}: reads the clock: only the clock adapter does; take a clock`]
        : []),
      ...(/\bprocess\b/.test(body) && place.layer !== "cli" ? [`${file}: uses process: only the CLI does`] : []),
    ];
  });
