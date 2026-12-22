#!/usr/bin/env python3
"""ElevenLabs voice and exact word timings in one call. Needs ELEVENLABS_API_KEY.

  python3 tools/video-studio/scripts/tts.py <slug> --dry-run   # characters only, no call
  python3 tools/video-studio/scripts/tts.py <slug>             # writes voice.mp3 + words.json

Voice and model come from "voice" in opportunities/<slug>/video/video.json.
One take only: it refuses to run if voice.mp3 already exists.
"""
import base64, json, os, sys, urllib.error, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..'))

def to_words(al):
    words, cur = [], None
    for c, s, e in zip(al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']):
        if c.isspace():
            cur = None
        elif cur is None:
            cur = {'word': c, 'start': round(s, 3), 'end': round(e, 3)}; words.append(cur)
        else:
            cur['word'] += c; cur['end'] = round(e, 3)
    return words

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(args) != 1: sys.exit(__doc__)
    d = os.path.join(ROOT, 'opportunities', args[0], 'video')
    ad = json.load(open(os.path.join(d, 'video.json'), encoding='utf-8'))
    text = open(os.path.join(d, 'voice_script.txt'), encoding='utf-8').read().strip()
    print(f'{len(text)} characters (about {len(text)} credits)')
    if '--dry-run' in sys.argv: return
    mp3, v = os.path.join(d, 'voice.mp3'), ad.get('voice') or {}
    if os.path.exists(mp3): sys.exit('voice.mp3 already exists: one take only.')
    if not v.get('voice_id'): sys.exit('video.json has no voice.voice_id')
    key = os.environ.get('ELEVENLABS_API_KEY')
    if not key: sys.exit('NO_API_KEY: use the ElevenLabs connector instead (see explainer-video-maker, step 4).')
    body = {'text': text, 'model_id': v.get('api_model_id', 'eleven_multilingual_v2'),
            'voice_settings': v.get('settings', {'stability': 0.45, 'similarity_boost': 0.8, 'style': 0.3})}
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{v['voice_id']}/with-timestamps?output_format=mp3_44100_128",
        data=json.dumps(body).encode(), headers={'xi-api-key': key, 'Content-Type': 'application/json'})
    try:
        data = json.load(urllib.request.urlopen(req, timeout=180))
    except urllib.error.HTTPError as e: sys.exit(f'HTTP {e.code}: {e.read()[:300]!r}')
    except urllib.error.URLError as e: sys.exit(f'NETWORK_BLOCKED: {e}. Allow api.elevenlabs.io or use the connector.')
    open(mp3, 'wb').write(base64.b64decode(data['audio_base64']))
    words = to_words(data.get('alignment') or data['normalized_alignment'])
    json.dump(words, open(os.path.join(d, 'words.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print(f"voice.mp3 + words.json: {len(words)} words, {words[-1]['end']:.1f} s")

if __name__ == '__main__': main()
