---
description: Run the automation pipeline (research, build in Make, 20 s video, status)
argument-hint: "research 5 clinics in Djibouti | build <slug> | video <slug> | full 1 hotels worldwide | status"
---

Request: $ARGUMENTS

- Empty → run `python3 tools/pipeline.py list`, show it briefly and ask what to do next.
- `research` or `full` with no place, sector or business → ask once which one (offer Djibouti, worldwide, or a place of their choice)
  and how many. Subagents cannot ask, so ask before delegating.
- `video` and `config/seller.json` has no `contact` → ask which number or link the last scene should show. If the repo is public, say
  that the number will be visible there.
- Otherwise → delegate to the `orchestrator` agent, passing the request on word for word with today's date.

When it returns, open one result yourself, show finished videos to the user, then give its short report.
