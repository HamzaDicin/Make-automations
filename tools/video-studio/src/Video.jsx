import React from 'react';
import {AbsoluteFill, Audio, Easing, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {fit, fontFor, on, RTL, STYLES, tidy} from './theme.js';
import {ICONS} from './icons.js';

// Safe area: everything that matters sits between y=170 and y=1500; TikTok and Reels cover the rest with their own buttons.
const OVERLAP = 9, X = 84, W = 912, BODY = 650;
const ease = Easing.bezier(0.16, 1, 0.3, 1);
const ramp = (f, a, b) => interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
const Ctx = React.createContext(null);
const useV = () => React.useContext(Ctx);
const usePop = (delay, config = {damping: 15, stiffness: 150, mass: 0.7}) => { const f = useCurrentFrame(), {fps} = useVideoConfig(); return spring({frame: f - delay, fps, config}); };
// Spread n items over the first part of a scene, so the last one is always on screen long enough to read.
const at = (i, n, dur, start = 8) => start + i * Math.min(24, Math.max(4, (dur * 0.62 - start) / n));

const Icon = ({name, size = 64, color}) => { const I = ICONS[name] || ICONS.check; return <I size={size} color={color} strokeWidth={2.1} />; };
const Ghost = ({name, color}) => <div style={{position: 'absolute', [useV().rtl ? 'left' : 'right']: -170, bottom: 60, opacity: 0.13}}><Icon name={name} size={900} color={color} /></div>;
const Tile = ({icon, bg, size = 112}) => <div style={{width: size, height: size, borderRadius: size * 0.26, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}><Icon name={icon} size={size * 0.54} color={on(bg)} /></div>;
const One = ({text, width, max, weight = 800, style}) => { const {font} = useV(), {size, lines} = fit(text, font.f, {width, max, maxLines: 1, weight, min: 24}); return <span style={{fontSize: size, fontWeight: weight, whiteSpace: 'nowrap', ...style}}>{lines.flat().join(' ')}</span>; };

const Headline = ({text, top, maxLines = 2, max = 136, maxH = 9999, color, delay = 2}) => {
  const f = useCurrentFrame(), {c, font, rtl} = useV(); if (!text) return null;
  const {size, lines} = fit(text, font.f, {maxLines, max, maxH, lh: font.lh, width: W}); let n = 0;
  return <div style={{position: 'absolute', left: X, width: W, ...(top === undefined ? {bottom: 1920 - BODY + 70} : {top}), direction: rtl ? 'rtl' : 'ltr', textAlign: rtl ? 'right' : 'left', fontWeight: 800, fontSize: size, lineHeight: font.lh, letterSpacing: rtl ? 0 : -size * 0.022, color: color || c.text}}>
    {lines.map((l, i) => <div key={i} style={{overflow: 'hidden', padding: '0.06em 0 0.16em', marginBottom: '-0.14em', whiteSpace: 'nowrap'}}>
      {l.map((w, k) => { const p = ramp(f, delay + n * 2, delay + n++ * 2 + 13); return <span key={k} style={{display: 'inline-block', whiteSpace: 'pre', transform: `translateY(${(1 - p) * 118}%)`}}>{w}{k < l.length - 1 ? ' ' : ''}</span>; })}</div>)}</div>;
};

const Hook = ({s}) => {
  const f = useCurrentFrame(), {c, rtl} = useV(), p = usePop(0), shake = Math.sin(f * 1.3) * 7 * Math.max(0, 1 - f / 26);
  return <AbsoluteFill style={{background: c.main}}><Ghost name={s.icon || 'alert'} color={on(c.main)} />
    <div style={{position: 'absolute', [rtl ? 'right' : 'left']: X, top: 230, transform: `scale(${0.7 + p * 0.3}) rotate(${shake}deg)`, transformOrigin: rtl ? 'right center' : 'left center'}}><Tile icon={s.icon || 'alert'} bg={c.second} size={210} /></div>
    <Headline text={s.headline} top={500} maxLines={4} max={190} maxH={920} delay={-40} color={on(c.main)} /></AbsoluteFill>;
};

const Chat = ({s}) => {
  const f = useCurrentFrame(), {c, rtl, font} = useV(), n = s.messages.length;
  return <><Headline text={s.headline} />
    <div style={{position: 'absolute', left: X, width: W, top: BODY, display: 'flex', flexDirection: 'column', gap: 32, direction: rtl ? 'rtl' : 'ltr'}}>
      {s.messages.map((m, i) => { const t = at(i, n, s.dur, 6), p = ramp(f, t, t + 12), mine = m.from === 'business', bg = mine ? c.main : c.card; return (
        <div key={i} style={{alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: 850, background: bg, color: on(bg), borderRadius: 38, [`borderBottom${mine !== rtl ? 'Right' : 'Left'}Radius`]: 8, padding: '32px 42px', opacity: p, transform: `translateY(${(1 - p) * 60}px) scale(${0.94 + 0.06 * p})`, fontSize: 60, fontWeight: font.w, lineHeight: 1.22}}>
          {tidy(m.text)}{m.time ? <span style={{fontSize: 34, opacity: 0.62, [rtl ? 'marginRight' : 'marginLeft']: 20, direction: 'ltr', display: 'inline-block'}}>{m.time}</span> : null}</div>); })}</div></>;
};

const Flow = ({s}) => {
  const f = useCurrentFrame(), {c, rtl} = useV(), n = s.nodes.length, H = Math.min(208, 810 / n), size = Math.min(146, H * 0.72);
  const times = s.nodes.map((_, i) => at(i, n, s.dur, 8)), x = rtl ? X + W - size : X;
  const reached = times.reduce((k, t, i) => (f >= t ? i + ramp(f, t, (times[i + 1] ?? t + 1) + 4) * (i < n - 1 ? 1 : 0) : k), 0);
  return <><Headline text={s.headline} />
    <div style={{position: 'absolute', left: x + size / 2 - 5, top: BODY + size / 2, width: 10, height: (n - 1) * H, background: c.text, opacity: 0.13}} />
    <div style={{position: 'absolute', left: x + size / 2 - 5, top: BODY + size / 2, width: 10, height: reached * H, background: c.second}} />
    {s.nodes.map((k, i) => { const p = ramp(f, times[i], times[i] + 11), done = f >= times[i]; return (
      <div key={i} style={{position: 'absolute', left: X, width: W, top: BODY + i * H, height: size, display: 'flex', alignItems: 'center', gap: 38, flexDirection: rtl ? 'row-reverse' : 'row'}}>
        <div style={{transform: `scale(${done ? 0.8 + 0.2 * p : 0.8})`}}><Tile icon={k.icon} bg={done ? c.main : c.card} size={size} /></div>
        <div style={{opacity: p, transform: `translateX(${(1 - p) * (rtl ? 50 : -50)}px)`, color: c.text, direction: rtl ? 'rtl' : 'ltr'}}><One text={k.label} width={W - size - 40} max={78} /></div></div>); })}
  </>;
};

const Sheet = ({s}) => {
  const f = useCurrentFrame(), {c, rtl} = useV(), n = s.rows.length, cols = s.columns.length, cw = (W - 56) / cols, last = cols - 1;
  return <><Headline text={s.headline} />
    <div style={{position: 'absolute', left: X, width: W, top: BODY, background: c.card, borderRadius: 30, overflow: 'hidden', direction: rtl ? 'rtl' : 'ltr', color: on(c.card)}}>
      <div style={{display: 'flex', background: c.main, color: on(c.main), padding: '22px 28px'}}>{s.columns.map((t, i) => <div key={i} style={{width: cw}}><One text={t} width={cw - 20} max={44} /></div>)}</div>
      {s.rows.map((r, i) => { const t = at(i, n, s.dur, 8), p = ramp(f, t, t + 12); return (
        <div key={i} style={{display: 'flex', alignItems: 'center', height: Math.min(170, 660 / n), padding: '0 28px', borderTop: i ? '2px solid rgba(128,128,128,.22)' : 'none'}}>
          {r.map((v, k) => <div key={k} style={{width: cw, opacity: p, transform: `translateY(${(1 - p) * 26}px)`}}>
            {k === last ? <span style={{display: 'inline-block', background: i === n - 1 ? c.second : `${c.main}26`, color: i === n - 1 ? on(c.second) : on(c.card), borderRadius: 16, padding: '12px 18px'}}><One text={v} width={cw - 56} max={46} /></span> : <One text={v} width={cw - 20} max={50} weight={500} />}</div>)}</div>); })}</div></>;
};

const Notify = ({s}) => {
  const f = useCurrentFrame(), {c, rtl, font} = useV(), p = usePop(6), press = Math.round(s.dur * 0.55), q = ramp(f, press, press + 8), bg = c.card;
  return <><Headline text={s.headline} />
    <div style={{position: 'absolute', left: X, width: W, boxSizing: 'border-box', top: BODY, background: bg, color: on(bg), borderRadius: 44, padding: 48, direction: rtl ? 'rtl' : 'ltr', transform: `translateY(${(1 - p) * -160}px)`, opacity: Math.min(1, p * 1.5)}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 30}}><Tile icon={s.icon || 'bell'} bg={c.second} size={108} /><One text={s.title} width={660} max={66} /></div>
      <div style={{marginTop: 40, fontSize: 56, lineHeight: 1.3, fontWeight: font.w}}>{tidy(s.text)}</div>
      {s.button ? <div style={{marginTop: 44, display: 'inline-flex', alignItems: 'center', gap: 20, background: q > 0.5 ? c.main : c.text, color: on(q > 0.5 ? c.main : c.text), borderRadius: 26, padding: '26px 44px', transform: `scale(${1 - 0.07 * Math.sin(q * Math.PI)})`}}>
        {q > 0.5 ? <Icon name="check" size={50} color={on(c.main)} /> : null}<One text={s.button} width={620} max={58} /></div> : null}</div></>;
};

const Statement = ({s}) => { const {c} = useV(); return <AbsoluteFill style={{background: c.second}}><Headline text={s.headline} top={560} maxLines={4} max={158} color={on(c.second)} /></AbsoluteFill>; };

const Cta = ({s}) => {
  const f = useCurrentFrame(), {c, product, seller, rtl, font} = useV(), p = usePop(8), fg = on(c.main), shown = s.contact || seller.contact;
  return <AbsoluteFill style={{background: c.main}}><Ghost name={s.icon || 'check'} color={fg} />
    <Headline text={product} top={300} maxLines={2} max={180} color={fg} delay={-4} />
    <div style={{position: 'absolute', left: X, width: W, top: 740, direction: rtl ? 'rtl' : 'ltr', color: fg, fontWeight: font.w, fontSize: 68, lineHeight: 1.2, opacity: ramp(f, 4, 16)}}>{s.headline}</div>
    {shown ? <div style={{position: 'absolute', left: X, width: W, boxSizing: 'border-box', top: 960, background: c.second, color: on(c.second), borderRadius: 40, padding: '38px 46px', textAlign: rtl ? 'right' : 'left', transform: `scale(${0.85 + 0.15 * p})`, opacity: Math.min(1, p * 1.6)}}>
      {seller.label ? <div style={{fontSize: 38, fontWeight: font.w}}>{seller.label}</div> : null}<One text={shown} width={W - 100} max={92} style={{direction: 'ltr', unicodeBidi: 'embed'}} /></div> : null}
    <div style={{position: 'absolute', left: X, width: W, top: 1220, textAlign: rtl ? 'right' : 'left', color: fg, fontSize: 46, fontWeight: font.w, opacity: ramp(f, 12, 24)}}>{[seller.name, seller.url].filter(Boolean).join('  ·  ')}</div></AbsoluteFill>;
};
const SCENES = {hook: Hook, chat: Chat, flow: Flow, sheet: Sheet, notify: Notify, statement: Statement, cta: Cta};

const Captions = ({chunks}) => {
  const t = useCurrentFrame(), {rtl, font} = useV(), k = chunks.find((x) => t >= x.from && t < x.to); if (!k) return null;
  return <div style={{position: 'absolute', left: X, width: W - 60, top: 1500, display: 'flex', justifyContent: 'center'}}><div style={{background: '#121212', color: '#fff', borderRadius: 20, padding: '14px 30px', direction: rtl ? 'rtl' : 'ltr', fontSize: 54, fontWeight: font.w, lineHeight: 1.25, textAlign: 'center'}}>
    {k.words.map((w, i) => <span key={i} style={{color: t >= w.s && t < w.e ? '#FFD34D' : '#fff'}}>{w.t}{i < k.words.length - 1 ? ' ' : ''}</span>)}</div></div>;
};

const Enter = ({first, children}) => {
  const f = useCurrentFrame(), p = first ? 1 : ramp(f, 0, OVERLAP), {c} = useV();
  return <AbsoluteFill style={{background: c.bg, clipPath: p < 1 ? `inset(${(1 - p) * 100}% 0 0 0)` : undefined}}>{children}</AbsoluteFill>;
};

export const Video = (p) => {
  const c = {...(STYLES[p.style] || STYLES.paper), ...p.colors}, font = fontFor(p.language), rtl = RTL.includes(p.language);
  return <Ctx.Provider value={{c, font, rtl, product: p.product_name, seller: p.seller || {}}}>
    <AbsoluteFill style={{background: c.bg, fontFamily: `${font.f}, "Bricolage Grotesque", sans-serif`}}>
      {p.timeline.map((s, i) => { const S = SCENES[s.type], last = i === p.timeline.length - 1; return <Sequence key={i} from={s.from} durationInFrames={s.dur + (last ? 0 : OVERLAP)}><Enter first={!i}><S s={s} /></Enter></Sequence>; })}
      <Captions chunks={p.captions} />
    </AbsoluteFill>
    {p.voiceFile ? <Audio src={staticFile(p.voiceFile)} /> : null}
    {p.music ? <Audio src={staticFile(p.music.file)} volume={p.music.volume ?? 0.1} loop /> : null}
    {p.timeline.map((s, i) => (i ? <Sequence key={i} from={Math.max(0, s.from - 3)} durationInFrames={45}><Audio src={staticFile(s.type === 'cta' ? 'sfx/chime.mp3' : 'sfx/whoosh.mp3')} volume={s.type === 'cta' ? 0.2 : 0.13} /></Sequence> : null))}
  </Ctx.Provider>;
};
