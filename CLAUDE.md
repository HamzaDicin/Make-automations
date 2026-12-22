# Make-automations

Finds real business problems, solves them with Make.com automations, and makes a 20-second video that sells each one.
Reply in short, plain English. Client-facing work is in the clients' language, found by the research.

- Anything covering more than one step goes to the `orchestrator` agent. A single job can go straight to `opportunity-researcher`,
  `automation-builder` or `explainer-video-maker`. If a user-level or plugin agent has the same name, use the one in `.claude/agents/`.
- Ask the user for anything missing (place or sector, how many) before delegating: subagents cannot ask.
- State lives in `pipeline/pipeline.csv`; change it with `python3 tools/pipeline.py`, not by hand.
- One folder per opportunity: `opportunities/<slug>/` with `opportunity.json`, `BRIEF.md`, `resources/`, `automation/`, `video/`.
- Match the automation to the problem: complex problems get complete solutions, simple ones stay simple.
- Scenarios stay off. Never switch off or edit a Make scenario that this repo did not create.
- One ElevenLabs take per script. English voices use an American accent.
- Never contact a business, publish a video or add a paid service.
- No keys, tokens, webhook URLs or private contacts in the repo.
