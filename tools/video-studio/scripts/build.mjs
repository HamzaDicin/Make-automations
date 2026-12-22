#!/usr/bin/env node
// Video studio CLI. Run from the repo root:
//   node tools/video-studio/scripts/build.mjs script  <slug>            voice_script.txt, words, credits, estimated length
//   node tools/video-studio/scripts/build.mjs preview <slug>            contact sheet; works before the voice exists
//   node tools/video-studio/scripts/build.mjs render  <slug> [--silent] full MP4 (needs voice.mp3 + words.json)
//   node tools/video-studio/scripts/build.mjs check   <slug>            verify the MP4 and extract frames
// Add --example to try it on templates/video.example.json (output in opportunities/_example/, ignored by git).
import fs from 'node:fs'; import path from 'node:path'; import {execFileSync} from 'node:child_process'; import {fileURLToPath} from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), STUDIO = path.resolve(HERE, '..'), ROOT = path.resolve(STUDIO, '../..');
const args = process.argv.slice(2), example = args.includes('--example'), silent = args.includes('--silent');
const [cmd, given] = args.filter((x) => !x.startsWith('--')), slug = example ? '_example' : given;
const die = (m) => { console.error('ERROR: ' + m); process.exit(1); };
if (!['script', 'preview', 'render', 'check'].includes(cmd) || !slug) die('usage: build.mjs <script|preview|render|check> <slug> [--silent]');
const DIR = path.join(ROOT, 'opportunities', slug), VID = path.join(DIR, 'video'), FPS = 30, MIN = 18, MAX = 22;
const readJson = (p, fallback) => { if (fallback !== undefined && !fs.existsSync(p)) return fallback; try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { die(`${path.relative(ROOT, p)}: ${e.message}`); } };
if (example && cmd !== 'check') { fs.mkdirSync(VID, {recursive: true}); fs.copyFileSync(path.join(ROOT, 'templates/video.example.json'), path.join(VID, 'video.json')); }
if (!fs.existsSync(path.join(VID, 'video.json'))) die(`no opportunities/${slug}/video/video.json (start from templates/video.example.json)`);
const v = readJson(path.join(VID, 'video.json')), opp = readJson(path.join(DIR, 'opportunity.json'), {}), seller = readJson(path.join(ROOT, 'config/seller.json'), {});
const out = path.join(VID, `${slug}.mp4`), silentOut = path.join(VID, `${slug}-silent.mp4`);
const probe = (f, a) => execFileSync('ffprobe', ['-v', 'error', ...a, f]).toString().trim();
const dur = (f) => parseFloat(probe(f, ['-show_entries', 'format=duration', '-of', 'csv=p=0']));

// ---------- validation ----------
const errs = [], warns = [], ICONS = [...fs.readFileSync(path.join(STUDIO, 'src/icons.js'), 'utf8').split('ICONS = {')[1].matchAll(/(\w+): [A-Z]/g)].map((m) => m[1]);
const STYLES = ['paper', 'night', 'sea', 'clay'], TYPES = ['hook', 'chat', 'flow', 'sheet', 'notify', 'statement', 'cta'];
if (!v.product_name) errs.push('product_name is empty');
if (!STYLES.includes(v.style)) errs.push(`style must be ${STYLES.join(', ')}`);
for (const [k, x] of Object.entries(v.colors || {})) if (!/^#[0-9a-f]{6}$/i.test(x)) errs.push(`colors.${k} must look like #0E6B4F`);
if (opp.language?.code && opp.language.code !== v.language) errs.push(`language is "${v.language}" but the research says the clients use "${opp.language.code}"`);
if (!v.scenes?.length) errs.push('scenes is empty');
const list = (at, x, name, lo, hi) => { if (!(Array.isArray(x) && x.length >= lo && x.length <= hi)) errs.push(`${at}: needs ${lo} to ${hi} "${name}"`); return Array.isArray(x) ? x : []; };
(v.scenes || []).forEach((s, i) => {
  const at = `scene ${i + 1} (${s.type})`;
  if (!TYPES.includes(s.type)) errs.push(`${at}: unknown type, use ${TYPES.join(', ')}`);
  if (!s.say?.trim()) errs.push(`${at}: "say" is empty`);
  if (!s.headline?.trim()) errs.push(`${at}: "headline" is empty`);
  if (s.type === 'chat') for (const m of list(at, s.messages, 'messages', 2, 4)) if ((m.text || '').length > 60) errs.push(`${at}: message over 60 characters`);
  if (s.type === 'flow') for (const n of list(at, s.nodes, 'nodes', 3, 6)) { if ((n.label || '').length > 24) errs.push(`${at}: label "${n.label}" is over 24 characters`); if (!ICONS.includes(n.icon)) errs.push(`${at}: icon "${n.icon}" does not exist`); }
  if (s.type === 'sheet') { const c = list(at, s.columns, 'columns', 2, 3); for (const r of list(at, s.rows, 'rows', 2, 5)) if (r.length !== c.length) errs.push(`${at}: a row does not have ${c.length} cells`); }
  if (s.type === 'notify') { if (!s.title || !s.text) errs.push(`${at}: needs "title" and "text"`); if ((s.text || '').length > 130) errs.push(`${at}: text is over 130 characters`); }
  if (s.icon && !ICONS.includes(s.icon)) errs.push(`${at}: icon "${s.icon}" does not exist, use ${ICONS.join(', ')}`);
});
if (v.scenes?.at(-1)?.type !== 'cta') errs.push('the last scene must be type "cta"');
if (v.scenes?.length && !v.scenes.some((s) => s.type === 'flow')) errs.push('one scene must be type "flow": the video has to show how the product works');
const all = JSON.stringify(v.scenes || []);
if (/[^\p{Script=Latin}\p{Script=Arabic}\p{Script=Ethiopic}\p{Script=Common}\p{Script=Inherited}]/u.test(all)) errs.push('this writing system has no font here yet: add its @fontsource package in src/theme.js and to this check');
const biz = opp.target?.business_name;
if (biz && opp.target?.permission !== 'granted' && all.toLowerCase().includes(biz.toLowerCase())) errs.push(`the video names "${biz}", which has not given permission: speak to the whole sector instead`);
if (!v.scenes?.at(-1)?.contact && !seller.contact) warns.push('config/seller.json has no contact: the last scene shows no number');
warns.forEach((w) => console.warn('WARN: ' + w));
if (errs.length) die('\n  - ' + errs.join('\n  - '));

// ---------- timing ----------
const say = v.scenes.map((s) => s.say.trim().replace(/\s+/g, ' ')), script = say.join('\n');
const tokens = say.flatMap((t, scene) => t.split(' ').map((x) => ({t: x, scene})));
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]/gu, '');
// Ten real ElevenLabs takes ran at 17 to 20 characters a second, pauses included. Calm voices run slower.
const CPS = 18.4;
const estimate = () => { let t = 0; const raw = tokens.map((k) => { const s = t, d = 0.16 + norm(k.t).length * 0.052; t = s + d + (/[.!?…]$/.test(k.t) ? 0.38 : /[,;:]$/.test(k.t) ? 0.18 : 0.03); return {...k, s, e: s + d}; });
  const q = script.length / CPS / raw.at(-1).e; return raw.map((w) => ({...w, s: 0.1 + w.s * q, e: 0.1 + w.e * q})); };
// Match the script to the transcript, so captions keep our spelling and take the real times.
const align = (heard) => {
  const a = tokens.map((k) => norm(k.t)), b = heard.map((w) => norm(w.t)), n = a.length, m = b.length;
  const sim = (x, y) => (x && x === y ? 3 : x && y && (x.startsWith(y) || y.startsWith(x)) ? 1 : -1);
  const D = Array.from({length: n + 1}, (_, i) => Array.from({length: m + 1}, (_, j) => (i && j ? 0 : -(i + j))));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.max(D[i - 1][j - 1] + sim(a[i - 1], b[j - 1]), D[i - 1][j] - 1, D[i][j - 1] - 1);
  const r = tokens.map((k) => ({...k})); let hit = 0;
  for (let i = n, j = m; i && j;) {
    const q = sim(a[i - 1], b[j - 1]);
    if (D[i][j] === D[i - 1][j - 1] + q) { if (q > 0) { r[i - 1].s = heard[j - 1].s; r[i - 1].e = heard[j - 1].e; hit++; } i--; j--; } else if (D[i][j] === D[i - 1][j] - 1) i--; else j--;
  }
  if (hit / n < 0.6) die(`only ${hit}/${n} script words match words.json: the audio does not match video.json`);
  for (let i = 0; i < n; i++) if (r[i].s === undefined) { let j = i; while (j < n && r[j].s === undefined) j++;
    const a0 = i ? r[i - 1].e : heard[0].s, a1 = j < n ? r[j].s : Math.max(a0 + 0.2, heard.at(-1).e), st = (a1 - a0) / (j - i); for (let k = i; k < j; k++) { r[k].s = a0 + (k - i) * st; r[k].e = r[k].s + st; } i = j - 1; }
  console.log(`timings: ${hit}/${n} words matched`); return r;
};
const wordsFile = path.join(VID, 'words.json'), voice = path.join(VID, 'voice.mp3');
function buildProps() {
  let real = false, W;
  if (fs.existsSync(wordsFile)) { const raw = readJson(wordsFile); W = align((raw.words || raw).filter((w) => !w.type || w.type === 'word').map((w) => ({t: w.word ?? w.text, s: +w.start, e: +w.end}))); real = true; }
  else { W = estimate(); console.warn('WARN: no words.json, timings are ESTIMATED'); }
  const fr = (t) => Math.round(t * FPS), starts = v.scenes.map((_, i) => (i ? Math.max(1, fr(W.find((w) => w.scene === i).s) - 4) : 0));
  let end = W.at(-1).e; if (fs.existsSync(voice)) end = Math.max(end, dur(voice) - 0.4);
  const total = fr(end + (v.tail_s ?? 1.4));
  const timeline = v.scenes.map((s, i) => ({...s, from: starts[i], dur: (starts[i + 1] ?? total) - starts[i]}));
  const captions = []; let cur = []; const flush = () => { if (cur.length) captions.push({words: cur}); cur = []; };
  W.forEach((w, i) => { if (cur.length && (cur.map((x) => x.t).join(' ').length + w.t.length > 24 || W[i - 1].scene !== w.scene)) flush(); cur.push({t: w.t, s: fr(w.s), e: fr(w.e)}); if (/[.!?…,;:؟،።]$/.test(w.t) && cur.length > 1) flush(); }); flush();
  captions.forEach((k, i) => { k.from = k.words[0].s; k.to = Math.min(captions[i + 1]?.words[0].s ?? Infinity, k.words.at(-1).e + 10); });
  const label = seller.contact_label || {};
  return {real, props: {timeline, captions, total, language: v.language, style: v.style, colors: v.colors || {}, product_name: v.product_name, seller: {name: seller.name, contact: seller.contact, url: seller.url, label: label[v.language] || label.en || ''}, music: v.music || null, voiceFile: fs.existsSync(voice) ? 'video/voice.mp3' : null}};
}
async function open(props) {
  const pub = path.join(STUDIO, '.public', slug); fs.rmSync(pub, {recursive: true, force: true}); fs.mkdirSync(path.join(pub, 'video'), {recursive: true});
  fs.cpSync(path.join(STUDIO, 'sfx'), path.join(pub, 'sfx'), {recursive: true});
  for (const f of ['voice.mp3', v.music?.file && path.basename(v.music.file)].filter(Boolean)) if (fs.existsSync(path.join(VID, f))) fs.copyFileSync(path.join(VID, f), path.join(pub, 'video', f));
  let B, R; try { B = await import('@remotion/bundler'); R = await import('@remotion/renderer'); } catch { die('run once: npm install --prefix tools/video-studio'); }
  const chrome = process.env.CHROME_PATH || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  const base = {inputProps: props, ...(chrome ? {browserExecutable: chrome, chromeMode: 'chrome-for-testing'} : {}), logLevel: 'error'};
  const serveUrl = await B.bundle({entryPoint: path.join(STUDIO, 'src/index.jsx'), publicDir: pub});
  return {R, base, serveUrl, composition: await R.selectComposition({serveUrl, id: 'Explainer', ...base})};
}
const sheet = (files, to) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...files.flatMap((f) => ['-i', f]), '-filter_complex', files.map((_, i) => `[${i}]scale=360:-1[a${i}]`).join(';') + ';' + files.map((_, i) => `[a${i}]`).join('') + `xstack=inputs=${files.length}:fill=black:layout=${files.map((_, i) => `${(i % 5) * 366}_${Math.floor(i / 5) * 646}`).join('|')}`, '-frames:v', '1', '-update', '1', to]);
const rel = (p) => path.relative(ROOT, p);

if (cmd === 'script') {
  fs.writeFileSync(path.join(VID, 'voice_script.txt'), script + '\n');
  const s = estimate().at(-1).e + (v.tail_s ?? 1.4); console.log(`${script}\n\n${script.length} characters (about ${script.length} credits), ${tokens.length} words, about ${s.toFixed(0)} s`);
  if (s < 18.8 || s > 21.2) console.warn(`WARN: aim for 19 to 21 s before recording (usually 325 to 360 characters): ${s < 18.8 ? 'add' : 'cut'} a few words`);
} else if (cmd === 'preview') {
  const {props} = buildProps(), {R, base, serveUrl, composition} = await open(props), dir = path.join(VID, 'preview'); fs.rmSync(dir, {recursive: true, force: true}); fs.mkdirSync(dir, {recursive: true});
  const files = [];
  for (const [i, s] of props.timeline.entries()) for (const k of i ? [0.35, 0.9] : [0, 0.9]) { const frame = Math.min(props.total - 1, Math.round(s.from + s.dur * k)), f = path.join(dir, `s${i + 1}-${frame}.jpg`); await R.renderStill({serveUrl, composition, ...base, frame, output: f, imageFormat: 'jpeg'}); files.push(f); }
  sheet(files, path.join(dir, 'contact_sheet.jpg')); console.log(`${rel(path.join(dir, 'contact_sheet.jpg'))}  (${(props.total / FPS).toFixed(1)} s)`);
} else if (cmd === 'render') {
  const {real, props} = buildProps(), s = props.total / FPS;
  if (!silent && !(real && props.voiceFile)) die('voice.mp3 and words.json are both needed. Use --silent for a version without voice.');
  if (real && (s < MIN || s > MAX)) die(`the video would last ${s.toFixed(1)} s, it must be ${MIN} to ${MAX} s. Up to 2 s too short: raise "tail_s" in video.json (max 2.5). Otherwise the script needs changing, which means a new take: ask the user first.`);
  if (silent) props.voiceFile = null;
  const {R, base, serveUrl, composition} = await open(props), tmp = path.join(VID, '.raw.mp4'), to = silent ? silentOut : out;
  await R.renderMedia({serveUrl, composition, ...base, codec: 'h264', crf: 18, imageFormat: 'jpeg', jpegQuality: 92, audioCodec: 'aac', outputLocation: tmp});
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', tmp, '-c:v', 'copy', '-af', silent ? 'anull' : 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', to]); fs.rmSync(tmp);
  console.log(`${rel(to)}  ${dur(to).toFixed(1)} s, ${(fs.statSync(to).size / 1e6).toFixed(1)} MB`);
} else {
  const f = fs.existsSync(out) ? out : silentOut; if (!fs.existsSync(f)) die('no MP4 to check');
  const d = dur(f), size = probe(f, ['-select_streams', 'v', '-show_entries', 'stream=width,height,r_frame_rate', '-of', 'csv=p=0']).replace(/,$/, ''), a = probe(f, ['-select_streams', 'a', '-show_entries', 'stream=codec_name', '-of', 'csv=p=0']), bad = [];
  if (!size.startsWith('1080,1920,30/1')) bad.push('video is ' + size); if (!a) bad.push('no audio track'); if (d < MIN || d > MAX) bad.push(`${d.toFixed(1)} s, must be ${MIN} to ${MAX} s`);
  if (f === silentOut) bad.push('this is the silent version'); if (fs.existsSync(voice) && dur(voice) > d + 0.05) bad.push('the voice is cut off');
  if (fs.statSync(path.join(VID, 'video.json')).mtimeMs > fs.statSync(f).mtimeMs) bad.push('video.json changed after the render: render again');
  const dir = path.join(VID, 'preview'); fs.mkdirSync(dir, {recursive: true}); const files = [];
  for (let i = 0; i < 10; i++) { const p = path.join(dir, `final-${i}.jpg`); execFileSync('ffmpeg', ['-y', '-v', 'error', '-ss', String((d * (i + 0.5)) / 10), '-i', f, '-frames:v', '1', '-update', '1', p]); files.push(p); }
  sheet(files, path.join(dir, 'final_sheet.jpg')); console.log(`${path.basename(f)}: ${size}, audio ${a || 'none'}, ${d.toFixed(1)} s\nframes: ${rel(path.join(dir, 'final_sheet.jpg'))}\n${bad.length ? 'PROBLEMS: ' + bad.join('; ') : 'OK'}`); process.exit(bad.length ? 1 : 0);
}
