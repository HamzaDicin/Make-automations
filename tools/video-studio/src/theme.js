import '@fontsource/bricolage-grotesque/500.css';
import '@fontsource/bricolage-grotesque/800.css';
import '@fontsource/cairo/600.css';
import '@fontsource/cairo/800.css';
import '@fontsource/noto-sans-ethiopic/500.css';
import '@fontsource/noto-sans-ethiopic/800.css';
import {continueRender, delayRender} from 'remotion';

const FACES = ['"Bricolage Grotesque"', 'Cairo', '"Noto Sans Ethiopic"'];
if (typeof document !== 'undefined') {
  const h = delayRender('fonts');
  Promise.all(FACES.flatMap((f) => [500, 600, 800].map((w) => document.fonts.load(`${w} 40px ${f}`, 'AÉœ شهية ሰላም')))).then(() => continueRender(h));
}

// bg, card surface, text, main colour, second colour. Any of them can be changed with "colors" in video.json.
export const STYLES = {
  paper: {bg: '#F3EFE6', card: '#FFFFFF', text: '#17211C', main: '#0E6B4F', second: '#F2A93B'},
  night: {bg: '#101B2D', card: '#1C2A42', text: '#F4F6FA', main: '#FF7A59', second: '#7FD6C2'},
  sea: {bg: '#DDEFF0', card: '#FFFFFF', text: '#0C2A33', main: '#0B6E83', second: '#FF8552'},
  clay: {bg: '#F7E6DC', card: '#FFFFFF', text: '#33170F', main: '#B4401F', second: '#2C7A7B'},
};
export const RTL = ['ar', 'fa', 'ur', 'he'];
export const fontFor = (lang) => (lang === 'ar' ? {f: 'Cairo', w: 600, lh: 1.35} : ['am', 'ti'].includes(lang) ? {f: '"Noto Sans Ethiopic"', w: 500, lh: 1.3} : {f: '"Bricolage Grotesque"', w: 500, lh: 1.06});

let ctx;
const measure = (t, font) => { ctx ??= document.createElement('canvas').getContext('2d'); ctx.font = font; return ctx.measureText(t).width; };
// Keeps « ? ! : ; » on the same line as the word before them.
export const tidy = (t) => String(t).trim().replace(/\s+([?!:;»])/g, '\u00A0$1').replace(/«\s+/g, '«\u00A0');
// Largest size that wraps into maxLines without overflowing.
export const fit = (text, font, {width = 900, maxLines = 3, max = 132, min = 34, weight = 800, maxH = 9999, lh = 1.1} = {}) => {
  const words = tidy(text).split(/ +/);
  for (let size = max; ; size -= 2) {
    const css = `${weight} ${size}px ${font}`, lines = [[]];
    for (const w of words) { const cur = lines.at(-1); if (cur.length && measure([...cur, w].join(' '), css) > width) lines.push([w]); else cur.push(w); }
    if (size <= min || (lines.length <= maxLines && lines.length * size * (lh + 0.08) <= maxH && lines.every((l) => measure(l.join(' '), css) <= width))) return {size, lines};
  }
};
const lum = (hex) => { const n = parseInt(hex.slice(1), 16), f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export const on = (hex) => (contrast('#FFFFFF', hex) >= contrast('#121212', hex) ? '#FFFFFF' : '#121212');
