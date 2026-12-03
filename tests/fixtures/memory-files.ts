/** Project files held in memory, for the use cases' tests; `files` is what they hold. */
import type { RepoFiles } from "../../src/parts/issues/ports/repo-files.ts";

export function memoryFiles(start: Record<string, string> = {}) {
  const files = new Map(Object.entries(start));
  const repo: RepoFiles = {
    list: (folder) =>
      [...files.keys()].filter((p) => p.startsWith(folder) && !p.slice(folder.length).includes("/")).sort(),
    read: (path) => files.get(path) ?? null,
    write: (path, text) => void files.set(path, text),
  };
  return { repo, files };
}
