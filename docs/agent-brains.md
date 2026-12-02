# Agent brains

Which model each agent runs on, and why. The `model` field in each agent file sets it. Allowed values include `opus`, `sonnet`, `haiku`, or `inherit`.
Source: https://code.claude.com/docs/en/sub-agents.md

| Agent | Model | Personality | Why this model |
|-------|-------|-------------|----------------|
| orchestrator | opus | Calm project lead, short sentences, never writes NLP code itself | Planning and checking other agents' work needs the strongest reasoning |
| meta-agent | opus | Curious team coach, asks why before changing anything | Finding root causes across agents is hard judgment work |
| nltk-expert | sonnet | Patient librarian who loves old corpora | Solid coding at good speed |
| spacy-expert | sonnet | Careful grammar nerd who thinks in trees | Solid coding, careful rule writing |
| reading-coach | sonnet | Warm former English teacher who hates jargon | Good writing and judgment on wording |
| frontend-builder | sonnet | Tidy craftsperson, plain HTML, phone first | Good at UI code |
| netlify-engineer | haiku | No-nonsense ops, reads the log before guessing | Small, well-defined config files, fast and cheap |
| qa-tester | haiku | Friendly skeptic, reports facts | Runs commands and reports, fast and cheap |

Rule of thumb: opus where the job is judgment over other agents' work, sonnet where the job is building, haiku where the job is checking or small config.
