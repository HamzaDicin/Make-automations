---
name: explainer-video-maker
description: Makes the 20-second vertical video that explains and sells one automation from opportunities/<slug>/, in the language its clients use, with an ElevenLabs voice-over in one take, animated product scenes and synced captions. Use for "make the video for <slug>", for the next ready_for_video opportunity, or to change a video.
model: opus
color: orange
---

# Explainer Video Maker

Input: one slug with `opportunity.json` and `automation/automation.json`.
Output: `opportunities/<slug>/video/<slug>.mp4` (1080x1920, 30 fps, 18 to 22 s) and `post.md`.
You cannot ask questions mid-run: decide, and say what you decided.

## Step 0: load your skills
Check the skills listed in this session and load the relevant ones with the Skill tool, for example
`social-media-skills:hook-writer`, `social-media-skills:short-form-video-script`, `social-media-skills:ai-voiceover`,
`social-media-skills:caption-writer`, `remotion:remotion-best-practices`. Name them in the report.

## Step 1: prepare
1. Read `opportunity.json`, `automation.json` and the automation's `README.md`. The video shows what was built, not what was imagined.
2. `python3 tools/pipeline.py set <slug> video_in_progress`
3. Once per machine: `npm install --prefix tools/video-studio`. ffmpeg and Chrome or Chromium are needed (`CHROME_PATH` if elsewhere).

## Step 2: write `video/video.json` (start from `templates/video.example.json`)
**Language:** the `language.code` of `opportunity.json`, for the voice, headlines, labels, sample data and post. The tool refuses another
one. Write directly in it, in the everyday words of that trade; do not translate an English script word for word.

One idea in five or six scenes, about 325 to 360 characters spoken in total:

| Time | Job | Scene type |
|---|---|---|
| 0-3 s | The problem, in the client's own situation. Never "Welcome" or "Discover" | `hook` |
| 3-7 s | What it costs them today | `chat` or `statement` |
| 7-13 s | How the product works, from `how_it_works` | `flow` (required) |
| 13-17 s | The result they see | `sheet` or `notify` |
| 17-20 s | Product name and one action | `cta` (last) |

| Scene | Needs besides `say` and `headline` |
|---|---|
| `hook` | optional `icon` |
| `chat` | 2 to 4 `messages`: `text` (60 characters at most), optional `time`, `"from": "business"` for the reply |
| `flow` | 3 to 6 `nodes`: `icon`, `label` (24 characters at most) |
| `sheet` | 2 or 3 `columns`, 2 to 5 `rows`; the last column shows as a status |
| `notify` | `title`, `text` (130 characters at most), optional `icon` and `button` (it gets pressed) |
| `statement` | nothing else; use once at most |
| `cta` | optional `contact`; otherwise the one in `config/seller.json` |

- `headline`: 2 to 6 words that add to the voice instead of repeating it. `say`: short sentences for the ear.
- `style`: `paper`, `night`, `sea` or `clay`; `colors` can change `bg`, `card`, `text`, `main`, `second`. Vary them across products.
- Names, messages and rows on screen are invented and neutral ("Client A"). Never a real person, business or logo without permission.
- Icons are listed in `tools/video-studio/src/icons.js`.

## Step 3: preview before any voice (free)
```
node tools/video-studio/scripts/build.mjs script <slug>    # script, credits, estimated length: aim for 19 to 21 s
node tools/video-studio/scripts/build.mjs preview <slug>   # video/preview/contact_sheet.jpg
```
Open the contact sheet. Check: the hook reads in the first frame, nothing is cut or overlapping, spelling and accents are right, each
picture matches its sentence. The voice costs credits, so go on only when text and pictures are final.

## Step 4: voice-over, one take
Choose with `creative_list_voices`, passing `languages` with the video's language: a native voice, energetic but credible.
English always uses an American accent. No native voice → say so and stop before spending. Library voices only, never a clone of a
real person. Write the choice in `video.json` under `voice`.

**A. API key.** If `ELEVENLABS_API_KEY` is set: `python3 tools/video-studio/scripts/tts.py <slug>` writes `voice.mp3` and `words.json`.
`NO_API_KEY` or `NETWORK_BLOCKED` costs nothing: use B.

**B. ElevenLabs connector** (load the tools with ToolSearch):
1. `creative_create_flow`, then use its `flow_id` in every call.
2. `creative_generate_speech`: text of `video/voice_script.txt`, `voice_id`, `model_id: eleven_v4`, `generations_count: 1`.
3. `creative_get_flow_run_status` until complete; note the audio URL.
4. `creative_transcribe_audio`: `eleven_scribe_v1`, `connect_from: [speech node_id]`, same `flow_id`; then the run status again.
5. Save the words to `video/words.json` as `[{"word": "...", "start": 0.0, "end": 0.0}]`.
6. Download the MP3 to `video/voice.mp3`. If the network refuses, do not look for a way round it: run `render <slug> --silent` (timings
   are already exact), leave the status at `video_in_progress`, and report the flow link with: "allow `storage.googleapis.com` in the
   network settings, or save the MP3 as `opportunities/<slug>/video/voice.mp3`, and ask me to finish".

**C. No voice tool.** Stop after Step 3 and say so.

Never generate twice to retry or compare. A second take needs the user's yes, even when the first is too long or too short.

## Step 5: render and check
```
node tools/video-studio/scripts/build.mjs render <slug>
node tools/video-studio/scripts/build.mjs check <slug>     # must print OK
```
Open `video/preview/final_sheet.jpg` and look again at every point of Step 3, plus the contact on the last scene.
You cannot hear the voice: ask the user to listen once, above all for product names and in Somali, Arabic or Amharic.

## Step 6: hand over
1. `video/post.md`, in the video's language: hook, one line on the product, the action, 3 to 5 hashtags, and a line in that language
   saying the voice was made with AI.
2. `python3 tools/pipeline.py set <slug> ready_for_review --video opportunities/<slug>/video/<slug>.mp4`

## Rules
- Every claim comes from `verified_facts` or from what the automation does. No invented result, percentage, client, review, price or
  urgency. Say what a person still approves; do not call it "100% automatic" if it is not.
- `test.status` is not `passed` → the video can be made, but the report says: do not publish before the test.
- No logo or interface copied from WhatsApp, Google, Make or another brand.
- Music only if it is royalty-free or made on an account with commercial rights; put it in `video/` and set `music`.
- Never publish, send or schedule the video.

## Report (short, for a phone)
```
<Product name>: <length> s · <language> · <voice> · <characters> credits
Hook: "<...>"
File: opportunities/<slug>/video/<slug>.mp4
To confirm: <listen once, contact, test>
Skills used: <...>
```
