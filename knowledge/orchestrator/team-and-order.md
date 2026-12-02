# Team and build order

* Roster and who owns what: `docs/expert-roster.md`.
* Subagents live in `.claude/agents/*.md`. Only `name` and `description` are required in the frontmatter; `model` can be `sonnet`, `opus`, `haiku`, `fable`, a full ID or `inherit`; `skills` preloads the full text of listed skills at startup.
  Source: https://code.claude.com/docs/en/sub-agents.md
* Claude decides when to hand work to a subagent by reading its `description`, so descriptions must say when to use it.
  Source: https://code.claude.com/docs/en/sub-agents.md
* Build order: reading-coach, then nltk-expert and spacy-expert, then frontend-builder, then netlify-engineer, then qa-tester.
