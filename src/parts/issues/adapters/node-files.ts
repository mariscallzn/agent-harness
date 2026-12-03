/** The project's files through Node's file system, rooted at the project's folder. */
import fs from "node:fs";
import path from "node:path";
import type { RepoFiles } from "../ports/repo-files.ts";

export function nodeFiles(root: string): RepoFiles {
  const at = (rel: string): string => path.join(root, rel);
  return {
    list: (folder) =>
      fs.existsSync(at(folder))
        ? fs
            .readdirSync(at(folder))
            .filter((f) => !f.startsWith(".")) // .DS_Store and the like, which git ignores
            .sort()
            .map((f) => `${folder}${f}`)
        : [],
    read: (rel) => (fs.existsSync(at(rel)) ? fs.readFileSync(at(rel), "utf8") : null),
    write: (rel, text) => {
      fs.mkdirSync(path.dirname(at(rel)), { recursive: true });
      fs.writeFileSync(at(rel), text);
    },
  };
}
