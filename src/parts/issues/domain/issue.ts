/** An issue as the rules see it: its title, body, labels and parent. A draft not yet created has number 0. */
export type Issue = {
  number: number;
  title: string;
  body: string;
  labels: string[];
  parent: { number: number; labels: string[] } | null;
};

/** How a finding names the issue: `#7`, or `the new issue` for a draft. */
export const named = (issue: Issue): string => (issue.number ? `#${issue.number}` : "the new issue");
