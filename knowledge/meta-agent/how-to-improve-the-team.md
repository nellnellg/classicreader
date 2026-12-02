# How to improve the team

* Agent files are plain Markdown with YAML frontmatter in `.claude/agents/`. Unknown fields are silently ignored, so a typo in a field name fails quietly. Check spelling first when an agent ignores a setting.
  Source: https://code.claude.com/docs/en/sub-agents.md
* Skills live at `.claude/skills/<name>/SKILL.md`. `description` decides when Claude loads one, so put the key use case first. It is cut off at 1,536 characters together with `when_to_use`.
  Source: https://code.claude.com/docs/en/skills.md
* Skills listed in an agent's `skills` field are preloaded in full. Up to 32 per agent. A skill with `disable-model-invocation: true` cannot be preloaded.
  Source: https://code.claude.com/docs/en/sub-agents.md
* Fix order: knowledge note first (cheapest), then skill, then agent instructions.
