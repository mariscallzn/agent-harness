/** How a finding names the issue: `#7`, or `the new issue` for a draft. */
export const named = (issue) => (issue.number ? `#${issue.number}` : "the new issue");
