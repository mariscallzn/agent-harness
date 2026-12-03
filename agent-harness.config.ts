/**
 * This repo's own config: its project layer (decision 0006; spec §5). The house preset as is, with this repo's areas.
 * Nothing in src/ reads it, and it imports from src/, which Node runs as TypeScript here (decision 0005).
 */
import { housePreset, type Config } from "./src/cli/config.ts";

const config: Config = {
  issues: housePreset({
    areas: [
      { value: "core", about: "src/core/: code two or more parts share" },
      { value: "issues", about: "The issues part" },
      { value: "cli", about: "The agent-harness command, src/cli/" },
      { value: "ci", about: "This repo's CI and the reusable workflows projects call" },
      { value: "docs", about: "Decisions, part specs, AGENTS.md and README.md" },
    ],
  }),
};
export default config;
