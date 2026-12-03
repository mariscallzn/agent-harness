/** What the issues part needs from the project's files, by repo-relative path. The file system implements it. */
export type RepoFiles = {
    /** The files in a folder (a path ending in `/`) as repo paths, hidden ones left out; none when it is missing. */
    list(folder: string): string[];
    /** A file's text, or null when it is missing. */
    read(path: string): string | null;
    /** Writes a file, making its folder if needed. */
    write(path: string, text: string): void;
};
