# Expert roster

The team that builds ClassicReader. Each expert has one job, one knowledge folder, and a short list of skills. Skills live in `.claude/skills/` so more than one expert can use the same one.

## The team

| Expert | Agent file | Job | Knowledge folder |
|--------|-----------|-----|------------------|
| Orchestrator | [orchestrator](../.claude/agents/orchestrator.md) | Splits the work, hands it out, checks it comes back done | knowledge/orchestrator/ |
| Meta agent | [meta-agent](../.claude/agents/meta-agent.md) | Watches how the team works and rewrites agent files and skills when something keeps going wrong | knowledge/meta-agent/ |
| NLTK expert | [nltk-expert](../.claude/agents/nltk-expert.md) | Corpora, frequencies, stems, WordNet, syllables, Flesch, Pyodide side of NLTK | knowledge/nltk-expert/ |
| spaCy expert | [spacy-expert](../.claude/agents/spacy-expert.md) | Cast list (NER plus EntityRuler) and sentence cores (dependency parse) | knowledge/spacy-expert/ |
| Reading coach | [reading-coach](../.claude/agents/reading-coach.md) | Makes sure every panel matches a real expert reading move and is worded for a normal adult | knowledge/reading-coach/ |
| Frontend builder | [frontend-builder](../.claude/agents/frontend-builder.md) | The page, the panels, the Pyodide paste box | knowledge/frontend-builder/ |
| Netlify engineer | [netlify-engineer](../.claude/agents/netlify-engineer.md) | netlify.toml, runtime.txt, requirements.txt, a build that passes | knowledge/netlify-engineer/ |
| QA tester | [qa-tester](../.claude/agents/qa-tester.md) | Runs tests and the browser check, reports what failed | knowledge/qa-tester/ |

Text curation and build pipeline work are shared between the NLTK and spaCy experts, so they are not separate agents. Fewer agents, clearer ownership.

## Shared skills

| Skill | What it does | Used by |
|-------|--------------|---------|
| [read-knowledge-first](../.claude/skills/read-knowledge-first/SKILL.md) | Read your knowledge folder before any work, cite it | Everyone |
| [cite-sources](../.claude/skills/cite-sources/SKILL.md) | Every claim in docs or UI copy carries a link | Everyone |
| [nlp-pipeline](../.claude/skills/nlp-pipeline/SKILL.md) | How `pipeline/build.py` is laid out and what JSON it writes | NLTK expert, spaCy expert, frontend builder, QA |
| [label-the-library](../.claude/skills/label-the-library/SKILL.md) | Every result on screen says NLTK or spaCy | Frontend builder, reading coach, QA |
| [netlify-static-deploy](../.claude/skills/netlify-static-deploy/SKILL.md) | Python at build time, static at run time | Netlify engineer, orchestrator, QA |
| [plain-language](../.claude/skills/plain-language/SKILL.md) | Write for an adult who never studied literature | Reading coach, frontend builder |

## Who hands what to whom

```
orchestrator
  ├── reading-coach      decides what each panel must help with
  ├── nltk-expert  ┐
  ├── spacy-expert ┘     fill pipeline/build.py, write site/data/*.json
  ├── frontend-builder   turns the JSON into the page, adds the paste box
  ├── netlify-engineer   config so Netlify can build it
  └── qa-tester          tests, then reports back
meta-agent watches all of it and improves the agent files and skills
```
