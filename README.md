# Make-automations

Four Claude Code agents that turn a real business problem into a working Make.com automation and a 20-second video to sell it.

| Agent | Job |
|---|---|
| `orchestrator` | Plans, delegates, checks every step, reports |
| `opportunity-researcher` | Finds and proves problems in the place, sector or business you name; stores sources and test data |
| `automation-builder` | Builds and tests the automation with the connections already in your Make account |
| `explainer-video-maker` | 20 s vertical video, ElevenLabs voice, in the clients' language |

## Use it

Open this repo in Claude Code and type:

```
/automate research 5 clinics in Djibouti
/automate full 1 logistics in Dire Dawa
/automate build <slug>
/automate video <slug>
/automate status
```

Plain sentences work too: "find 3 problems hotels have worldwide and build the best one".

## Pipeline

`ready_for_build` → `building` → `ready_for_video` → `video_in_progress` → `ready_for_review` → `approved` → `delivered`

Each step is checked before the next one starts. An advanced problem with an automation that has no real logic is refused.

## Set up once

- Connect **Make** and **ElevenLabs** in Claude.
- `config/seller.json`: your name and the number or link shown at the end of the videos.
- Node 20+, Python 3, ffmpeg, Chrome or Chromium, then `npm install --prefix tools/video-studio`.
- In Claude on the web, allow `storage.googleapis.com` in the network settings so the voice file can be downloaded
  (or set `ELEVENLABS_API_KEY` in your environment and allow `api.elevenlabs.io`; never put the key in the repo).

Try the video tool without spending anything: `node tools/video-studio/scripts/build.mjs preview --example`

## Good to know

- Make's free plan runs 2 active scenarios at a time and does not run inactive ones. Automatic tests need one free slot.
- Research, prices and pitches are saved in this repo. Keep it private if competitors should not read them.
- Fonts cover Latin (French, English, Somali, Afar…), Arabic and Amharic.
- Remotion, the video library, is free for individuals and companies of up to 3 people; larger companies need a licence.
