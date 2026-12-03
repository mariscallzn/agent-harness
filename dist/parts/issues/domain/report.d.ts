/** What an action ends with: whether it succeeded, and the lines it has to say. */
export type Report = {
    ok: boolean;
    lines: string[];
};
