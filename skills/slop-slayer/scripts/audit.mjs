#!/usr/bin/env node
/**
 * slop-slayer audit — measure a web page the way a design critic reads it.
 *
 * Zero npm dependencies. Drives the Chrome / Edge / Chromium already installed
 * on this machine (headless, via the DevTools protocol), renders the page at a
 * desktop and a phone width, measures it, and writes:
 *   taste-report.md    human/agent readable findings, worst first, each with a fix
 *   taste-report.json  the same findings as data
 *   desktop.png / desktop-fold.png / mobile.png   screenshots
 *
 * Usage:
 *   node audit.mjs <page.html | http(s)://url> [--out dir] [--brief BRIEF.md]
 *                  [--widths 1440,390] [--height 900] [--no-shots] [--json]
 *                  [--browser /path/to/chrome]
 *
 * Exit code: 0 = gate passed, 1 = gate failed, 2 = could not run.
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const VERSION = '0.2.0';

// ---------------------------------------------------------------- setup ----
if (typeof WebSocket === 'undefined') {
  if (!process.execArgv.includes('--experimental-websocket')) {
    const r = spawnSync(process.execPath, ['--experimental-websocket', ...process.execArgv, ...process.argv.slice(1)], { stdio: 'inherit' });
    process.exit(r.status ?? 2);
  }
  console.error('slop-slayer: needs Node.js 22+ (or Node 20.10+ which supports --experimental-websocket).');
  process.exit(2);
}

const args = parseArgs(process.argv.slice(2));
if (args.help || !args.target) {
  console.log(`slop-slayer audit ${VERSION}
Usage: node audit.mjs <page.html | url> [--out dir] [--brief BRIEF.md] [--widths 1440,390] [--height 900] [--no-shots] [--json] [--browser path]`);
  process.exit(args.help ? 0 : 2);
}

function parseArgs(argv) {
  const a = { target: null, out: 'taste-audit', brief: null, widths: [1440, 390], height: 900, shots: true, json: false, browser: process.env.CHROME_PATH || process.env.BROWSER_PATH || null };
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i];
    if (v === '--out') a.out = argv[++i];
    else if (v === '--brief') a.brief = argv[++i];
    else if (v === '--widths') a.widths = String(argv[++i]).split(',').map(Number).filter(n => n > 200);
    else if (v === '--height') a.height = Number(argv[++i]) || 900;
    else if (v === '--no-shots') a.shots = false;
    else if (v === '--json') a.json = true;
    else if (v === '--browser') a.browser = argv[++i];
    else if (v === '-h' || v === '--help') a.help = true;
    else if (!a.target) a.target = v;
  }
  if (!a.widths.length) a.widths = [1440, 390];
  return a;
}

function findBrowser(explicit) {
  const c = [];
  if (explicit) c.push(explicit);
  const env = process.env;
  if (process.platform === 'win32') {
    for (const root of [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean)) {
      c.push(path.join(root, 'Google/Chrome/Application/chrome.exe'),
        path.join(root, 'Microsoft/Edge/Application/msedge.exe'),
        path.join(root, 'Chromium/Application/chrome.exe'),
        path.join(root, 'BraveSoftware/Brave-Browser/Application/brave.exe'));
    }
  } else if (process.platform === 'darwin') {
    for (const base of ['/Applications', path.join(os.homedir(), 'Applications')]) {
      c.push(`${base}/Google Chrome.app/Contents/MacOS/Google Chrome`,
        `${base}/Chromium.app/Contents/MacOS/Chromium`,
        `${base}/Microsoft Edge.app/Contents/MacOS/Microsoft Edge`,
        `${base}/Brave Browser.app/Contents/MacOS/Brave Browser`);
    }
  } else {
    for (const dir of (env.PATH || '').split(':')) {
      for (const n of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'microsoft-edge-stable', 'brave-browser']) c.push(path.join(dir, n));
    }
    c.push('/snap/bin/chromium');
  }
  return c.find(p => { try { return fs.statSync(p).isFile(); } catch { return false; } }) || null;
}

async function launch(exe) {
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'slop-slayer-'));
  const proc = spawn(exe, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${userDir}`,
    '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars',
    '--mute-audio', '--disable-extensions', '--disable-sync', '--disable-background-networking',
    '--force-color-profile=srgb', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  const ws = await new Promise((resolve, reject) => {
    let buf = '';
    const t = setTimeout(() => reject(new Error('the browser did not start within 30s')), 30000);
    proc.stderr.on('data', d => {
      buf += d;
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) { clearTimeout(t); resolve(m[1]); }
    });
    proc.on('exit', code => { clearTimeout(t); reject(new Error(`the browser exited (code ${code}). ${buf.slice(-300)}`)); });
  });
  return { proc, ws, userDir };
}

class CDP {
  constructor(url) { this.url = url; this.seq = 0; this.pending = new Map(); this.listeners = new Set(); }
  open() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.url);
      this.ws.onopen = () => resolve();
      this.ws.onerror = () => reject(new Error('could not connect to the browser'));
      this.ws.onmessage = ev => {
        const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString());
        if (msg.id && this.pending.has(msg.id)) {
          const p = this.pending.get(msg.id); this.pending.delete(msg.id);
          msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result);
        } else if (msg.method) for (const l of [...this.listeners]) l(msg);
      };
    });
  }
  send(method, params = {}, sessionId) {
    const id = ++this.seq;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => { this.pending.set(id, { resolve, reject }); this.ws.send(JSON.stringify(payload)); });
  }
  once(method, sessionId, timeout = 30000) {
    return new Promise((resolve, reject) => {
      const l = msg => { if (msg.method === method && (!sessionId || msg.sessionId === sessionId)) { clearTimeout(t); this.listeners.delete(l); resolve(msg.params); } };
      const t = setTimeout(() => { this.listeners.delete(l); reject(new Error('timeout: ' + method)); }, timeout);
      this.listeners.add(l);
    });
  }
  close() { try { this.ws.close(); } catch { /* ignore */ } }
}

// ------------------------------------------------- in-page: settle page ----
const SETTLE = `(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  try { await document.fonts.ready; } catch (e) {}
  const H = () => Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0);
  for (let y = 0; y < H() && y < 60000; y += Math.round(innerHeight * 0.7)) { scrollTo(0, y); await sleep(50); }
  scrollTo(0, H()); await sleep(200); scrollTo(0, 0); await sleep(200);
  try { document.getAnimations().forEach(a => { try { a.finish(); } catch (e) {} }); } catch (e) {}
  const st = document.createElement('style');
  st.textContent = '*,*::before,*::after{transition-duration:0s!important;transition-delay:0s!important;caret-color:transparent!important}';
  document.head && document.head.appendChild(st);
  await sleep(300);
  return true;
})()`;

// --------------------------------------------- in-page: measure page ----
// Runs inside the page. Must be self-contained (it is serialised with toString).
function measurePage(opts) {
  // Use the emulated device width, not innerWidth: phones zoom out when content overflows,
  // which would hide the overflow we are looking for.
  const W = (opts && opts.width) || innerWidth, VH = innerHeight, SY = scrollY, SX = scrollX;
  const de = document.documentElement, body = document.body;
  const OUT = { vp: { w: W, h: VH }, scrollW: Math.max(de.scrollWidth, body ? body.scrollWidth : 0), scrollH: Math.max(de.scrollHeight, body ? body.scrollHeight : 0) };
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'HEAD', 'META', 'LINK', 'TITLE', 'OPTION', 'BR', 'WBR']);

  // ---------- colour ----------
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const cache = new Map();
  function rgba(s) {
    if (!s) return [0, 0, 0, 0];
    if (cache.has(s)) return cache.get(s);
    let r;
    const m = s.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/);
    if (m) r = [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : (m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]))];
    else if (s === 'transparent') r = [0, 0, 0, 0];
    else {
      cx.clearRect(0, 0, 1, 1); cx.fillStyle = 'rgba(0,0,0,0)'; cx.fillStyle = s; cx.fillRect(0, 0, 1, 1);
      const d = cx.getImageData(0, 0, 1, 1).data; r = [d[0], d[1], d[2], d[3] / 255];
    }
    cache.set(s, r); return r;
  }
  const blend = (t, b) => { const a = t[3] + b[3] * (1 - t[3]); if (!a) return [0, 0, 0, 0]; return [0, 1, 2].map(i => (t[i] * t[3] + b[i] * b[3] * (1 - t[3])) / a).concat([a]); };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hex = c => '#' + c.slice(0, 3).map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const stopsOf = img => (img.match(/rgba?\([^)]*\)|#[0-9a-fA-F]{3,8}\b|oklch\([^)]*\)|oklab\([^)]*\)|lab\([^)]*\)|lch\([^)]*\)|hsla?\([^)]*\)|color\([^)]*\)/g) || []).map(rgba);
  const hsl = c => { const r = c[0] / 255, g = c[1] / 255, b = c[2] / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const l = (mx + mn) / 2; let h = 0, s = 0; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s, l]; };

  const css = new Map();
  const cs = el => { let s = css.get(el); if (!s) { s = getComputedStyle(el); css.set(el, s); } return s; };
  const px = v => parseFloat(v) || 0;

  const pageBg = (() => {
    let base = [255, 255, 255, 1];
    const h = rgba(cs(de).backgroundColor); if (h[3] > 0) base = blend(h, base);
    if (body) { const b = rgba(cs(body).backgroundColor); if (b[3] > 0) base = blend(b, base); }
    return base;
  })();

  function opacityOf(el) { let o = 1; for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const v = parseFloat(cs(n).opacity); o *= isNaN(v) ? 1 : v; } return o; }
  function rectOf(el) { const r = el.getBoundingClientRect(); return { x: r.left + SX, y: r.top + SY, w: r.width, h: r.height, r: r.right + SX, b: r.bottom + SY }; }
  function visible(el) {
    if (!el || el.nodeType !== 1) return false;
    const s = cs(el);
    if (s.display === 'none' || s.visibility === 'hidden' || s.visibility === 'collapse') return false;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    if (s.position === 'absolute' && r.width <= 2 && r.height <= 2) return false;
    if (/rect\(0(px)?,?\s*0(px)?,?\s*0(px)?,?\s*0(px)?\)/.test(s.clip)) return false;
    if (s.clipPath && /inset\(\s*50%/.test(s.clipPath)) return false;
    if (opacityOf(el) <= 0.05) return false;
    // closed <details>, content-visibility:hidden, hidden ancestors
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    return !clippedOut(el, r);
  }
  // hidden by an ancestor that clips (hover-roll duplicates, off-screen slides, masked text)
  function clippedOut(el, r) {
    for (let n = el.parentElement; n && n !== body && n !== de; n = n.parentElement) {
      const s = cs(n);
      if (s.overflowX === 'visible' && s.overflowY === 'visible' && (!s.clipPath || s.clipPath === 'none')) continue;
      const p = n.getBoundingClientRect();
      const ix = Math.min(r.right, p.right) - Math.max(r.left, p.left);
      const iy = Math.min(r.bottom, p.bottom) - Math.max(r.top, p.top);
      if (ix <= 1 || iy <= 1 || ix * iy < r.width * r.height * 0.15) return true;
    }
    return false;
  }
  // inside a horizontal track (carousel, marquee, logo strip) where overflow is intended
  const trackMemo = new Map();
  function inTrack(el) {
    for (let n = el, d = 0; n && n !== body && d < 9; n = n.parentElement, d++) {
      if (trackMemo.has(n)) { if (trackMemo.get(n)) return true; continue; }
      const kids = [...n.children].filter(k => { const s = cs(k); return s.display !== 'none' && !['absolute', 'fixed'].includes(s.position); });
      let isTrack = false;
      if (kids.length >= 3) {
        const rs = kids.map(k => k.getBoundingClientRect());
        const box = n.getBoundingClientRect();
        const totalW = rs.reduce((w, q) => w + q.width, 0);
        const sameRow = rs.every(q => q.top < rs[0].bottom && q.bottom > rs[0].top);
        isTrack = sameRow && (totalW > box.width * 1.25 || n.scrollWidth > n.clientWidth * 1.25);
      }
      trackMemo.set(n, isTrack);
      if (isTrack) return true;
    }
    return false;
  }
  // inside a container the visitor can scroll sideways (tables, code, galleries): overflow is intended
  function inScroller(el) { for (let n = el.parentElement; n && n !== body && n !== de; n = n.parentElement) { const o = cs(n).overflowX; if (o === 'auto' || o === 'scroll') return true; } return false; }
  const famNorm = f => (f.replace(/^.*;/, '').replace(/["']/g, '').replace(/\b(variable|vf|regular|medium|semi ?bold|demi ?bold|extra ?bold|ultra ?bold|bold|black|heavy|extra ?light|ultra ?light|light|thin|hairline|book|roman|italic|oblique|text|display|caption|micro|\d+|[a-z])\b/gi, '').replace(/\s+/g, ' ').trim()) || f;

  function bgOf(el) {
    const layers = []; let image = false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const s = cs(n);
      const bi = s.backgroundImage;
      let opaque = false;
      if (bi && bi !== 'none') {
        if (/url\(/.test(bi)) image = true;
        const st = stopsOf(bi);
        if (st.length) { layers.push({ g: st }); if (st.every(c => c[3] >= 0.99) && !/url\(/.test(bi)) opaque = true; }
      }
      const bc = rgba(s.backgroundColor);
      if (bc[3] > 0) { layers.push({ c: bc }); if (bc[3] >= 0.99) opaque = true; }
      if (opaque || n === body) break;
    }
    let bases = [pageBg];
    for (let i = layers.length - 1; i >= 0; i--) {
      const L = layers[i];
      if (L.c) bases = bases.map(b => blend(L.c, b));
      else { const nx = []; for (const b of bases) for (const g of L.g) nx.push(blend(g, b)); bases = nx.slice(0, 16); }
    }
    return { colors: bases, image };
  }

  // ---------- naming ----------
  function desc(el) {
    if (!el || el.nodeType !== 1) return '';
    if (el.id) return '#' + el.id;
    const t = el.tagName.toLowerCase();
    const c = [...el.classList].slice(0, 2);
    return c.length ? `${t}.${c.join('.')}` : t;
  }
  function sel(el) {
    if (!el || el.nodeType !== 1) return '';
    const own = desc(el);
    if (el.id) return own;
    const land = el.parentElement && el.parentElement.closest('section[id],section[class],header,footer,nav,main,aside,[id]');
    const parent = el.parentElement;
    let s = own;
    if (!el.classList.length && parent && parent !== body && parent !== land) s = desc(parent) + ' > ' + own;
    if (land && land !== body && land !== el) s = desc(land) + ' ' + s;
    return s;
  }
  const textOf = el => ((el.innerText || el.textContent || '') + '').replace(/\s+/g, ' ').trim();
  const snip = (s, n = 70) => s.length > n ? s.slice(0, n - 1) + '…' : s;

  // ---------- boxes / cards ----------
  const cardMemo = new Map();
  function boxLook(el) {
    const s = cs(el);
    const bw = px(s.borderTopWidth) + px(s.borderRightWidth) + px(s.borderBottomWidth) + px(s.borderLeftWidth);
    const hasBorder = bw >= 1 && s.borderTopStyle !== 'none' && rgba(s.borderTopColor)[3] > 0.05;
    const bc = rgba(s.backgroundColor);
    const under = el.parentElement ? bgOf(el.parentElement).colors[0] : pageBg;
    const hasBg = (bc[3] > 0.04 && contrast(blend(bc, under), under) >= 1.03) || (s.backgroundImage !== 'none' && stopsOf(s.backgroundImage).length > 0) || /url\(/.test(s.backgroundImage);
    const hasShadow = s.boxShadow && s.boxShadow !== 'none';
    return { hasBorder, hasBg, hasShadow, radius: px(s.borderTopLeftRadius), pad: Math.min(px(s.paddingTop), px(s.paddingLeft)) };
  }
  function isCard(el) {
    if (cardMemo.has(el)) return cardMemo.get(el);
    let v = false;
    if (el && el.nodeType === 1 && el !== body && el !== de && visible(el)) {
      const r = el.getBoundingClientRect();
      if (r.width <= W * 0.9 && r.width >= 60 && r.height >= 40) {
        const b = boxLook(el);
        v = (b.hasBorder || b.hasBg || b.hasShadow) && b.radius >= 4 && b.pad >= 10;
      }
    }
    cardMemo.set(el, v); return v;
  }
  function cardOf(el, stop) { for (let n = el; n && n !== stop && n !== body; n = n.parentElement) if (isCard(n)) return n; return null; }

  // ---------- inventory ----------
  const all = body ? [...body.querySelectorAll('*')].filter(el => !SKIP.has(el.tagName) && !el.closest('svg') ) : [];
  const INTERACTIVE = 'a,button,[role=button],input,select,textarea,summary,label,[onclick],[tabindex]';
  const isInteractive = el => !!el.closest(INTERACTIVE);

  // text blocks
  const texts = [];
  for (const el of all) {
    let direct = '';
    for (const n of el.childNodes) if (n.nodeType === 3) direct += n.textContent;
    direct = direct.replace(/\s+/g, ' ').trim();
    if (!direct || !visible(el)) continue;
    const s = cs(el);
    const rects = [];
    for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) if (q.width > 0.5 && q.height > 0.5) rects.push(q); }
    if (!rects.length) continue;
    let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
    for (const q of rects) { x1 = Math.min(x1, q.left); y1 = Math.min(y1, q.top); x2 = Math.max(x2, q.right); y2 = Math.max(y2, q.bottom); }
    const fs = px(s.fontSize);
    const lhPx = s.lineHeight === 'normal' ? null : px(s.lineHeight);
    // count rendered lines of the whole element
    const full = document.createRange(); full.selectNodeContents(el);
    const tops = [...full.getClientRects()].filter(q => q.height >= fs * 0.5 && q.width > 0.5).map(q => q.top).sort((a, b) => a - b);
    let lines = 0, last = -1e9; for (const t of tops) { if (t - last > fs * 0.6) { lines++; last = t; } }
    lines = Math.max(1, lines);
    // colour & contrast
    const clipText = (s.webkitBackgroundClip === 'text' || s.backgroundClip === 'text');
    let fgs = [rgba(s.color)];
    if (clipText && rgba(s.color)[3] < 0.1) { const st = stopsOf(s.backgroundImage); if (st.length) fgs = st; }
    const bg = bgOf(clipText ? (el.parentElement || el) : el);
    const op = opacityOf(el);
    let worst = 99, worstFg = fgs[0], worstBg = bg.colors[0];
    for (const f of fgs) for (const b of bg.colors) {
      const f2 = [f[0], f[1], f[2], f[3] * op];
      const ratio = contrast(blend(f2, b), b);
      if (ratio < worst) { worst = ratio; worstFg = blend(f2, b); worstBg = b; }
    }
    const fw = parseInt(s.fontWeight) || 400;
    const large = fs >= 24 || (fs >= 18.66 && fw >= 700);
    const tag = el.tagName;
    const heading = /^H[1-6]$/.test(tag) || el.getAttribute('role') === 'heading';
    const fam = famNorm((s.fontFamily.split(',')[0] || '').replace(/["']/g, '').trim());
    const q0 = rects[0];
    texts.push({
      el, _fgs: fgs, _op: op, _clip: clipText, p: { x: q0.left + Math.min(q0.width, 60) / 2 + SX, y: q0.top + q0.height / 2 + SY },
      i: texts.length, sel: sel(el), tag: tag.toLowerCase(), text: snip(textOf(el)), direct,
      fs, fw, fam, italic: s.fontStyle === 'italic', lh: lhPx, ls: s.letterSpacing === 'normal' ? 0 : px(s.letterSpacing),
      upper: s.textTransform === 'uppercase' || (direct.length > 3 && direct === direct.toUpperCase() && /[A-Z]/.test(direct)),
      align: s.textAlign, ratio: Math.round(worst * 100) / 100, need: large ? 3 : 4.5, fg: hex(worstFg), bg: hex(worstBg),
      bgImage: bg.image, clipText, rect: { x: x1 + SX, y: y1 + SY, w: x2 - x1, h: y2 - y1, r: x2 + SX, b: y2 + SY }, lines,
      chars: textOf(el).length, heading, level: heading ? (+tag[1] || 2) : 0,
      interactive: isInteractive(el), inNav: !!el.closest('nav,[role=navigation]'), inFooter: !!el.closest('footer'),
      aria: !!el.closest('[aria-hidden=true]'),
      logo: !!el.closest('[class*=logo],[id*=logo],[class*=brand],[aria-label*=logo i]') && !!el.closest('nav,header,footer,[role=banner]'),
      offscreen: ((x2 + SX > W + 1) || (x1 + SX < -1)) && !inScroller(el),
      cjk: ((direct.match(/[぀-ヿ㐀-鿿가-힯]/g) || []).length / Math.max(1, direct.length)) > 0.3,
    });
  }
  // ---------- what is really painted under each text (siblings, overlays, images, video) ----------
  const isMediaEl = e => /^(IMG|VIDEO|CANVAS|PICTURE|IFRAME|OBJECT|EMBED|svg|SVG)$/.test(e.tagName);
  function bgFromStack(stack, from) {
    const layers = []; let media = false;
    for (let k = from; k < stack.length; k++) {
      const E = stack[k];
      if (E === de) break;
      if (opacityOf(E) < 0.05) continue;
      if (isMediaEl(E) || (E.ownerSVGElement && E.tagName !== 'svg')) { media = true; break; }
      const s = cs(E);
      if (/url\(/.test(s.backgroundImage)) { media = true; break; }
      const st = s.backgroundImage !== 'none' ? stopsOf(s.backgroundImage) : [];
      if (st.length) { layers.push({ g: st }); if (st.every(c => c[3] >= 0.99)) break; }
      const bc = rgba(s.backgroundColor);
      if (bc[3] > 0) { layers.push({ c: bc }); if (bc[3] >= 0.99) break; }
    }
    let bases = [pageBg];
    for (let i = layers.length - 1; i >= 0; i--) {
      const L = layers[i];
      if (L.c) bases = bases.map(b => blend(L.c, b));
      else { const nx = []; for (const b of bases) for (const g of L.g) nx.push(blend(g, b)); bases = nx.slice(0, 16); }
    }
    return { colors: bases, media };
  }
  const fixedish = el => { for (let n = el; n && n !== body; n = n.parentElement) { const p = cs(n).position; if (p === 'fixed' || p === 'sticky') return true; } return false; };
  {
    const pe = document.createElement('style'); pe.textContent = '*{pointer-events:auto!important}';
    (document.head || de).appendChild(pe);
    for (const t of texts) {
      if (fixedish(t.el)) continue;
      const targetY = Math.max(0, t.p.y - VH / 2);
      if (Math.abs(scrollY - targetY) > VH * 0.3) scrollTo(0, targetY);
      const vx = t.p.x - scrollX, vy = t.p.y - scrollY;
      if (vx < 0 || vy < 0 || vx >= innerWidth || vy >= innerHeight) continue;
      const stack = document.elementsFromPoint(vx, vy);
      let i = stack.findIndex(e => e === t.el || t.el.contains(e));
      if (i < 0) continue;
      if (t._clip) { while (i < stack.length && (stack[i] === t.el || t.el.contains(stack[i]))) i++; }
      const res = bgFromStack(stack, i);
      if (res.media) { t.overMedia = true; continue; }
      let worst = 99, wf = null, wb = null;
      for (const f of t._fgs) for (const b of res.colors) {
        const f2 = [f[0], f[1], f[2], f[3] * t._op];
        const r = contrast(blend(f2, b), b);
        if (r < worst) { worst = r; wf = blend(f2, b); wb = b; }
      }
      if (wf) { t.ratio = Math.round(worst * 100) / 100; t.fg = hex(wf); t.bg = hex(wb); }
      if (res.colors.length > 1 || t._fgs.length > 1) {
        const mean = list => [0, 1, 2, 3].map(k => list.reduce((a, c) => a + c[k], 0) / list.length);
        const avg = mean(res.colors); avg[3] = 1;
        const f0 = mean(t._fgs); const fa = blend([f0[0], f0[1], f0[2], f0[3] * t._op], avg);
        t.ratioAvg = Math.round(contrast(fa, avg) * 100) / 100; t.grad = true;
      }
    }
    scrollTo(0, 0); pe.remove();
  }
  for (const t of texts) { delete t._fgs; delete t._op; delete t._clip; }
  const mockMemo = new Map();
  function mockOf(el) {
    for (let n = el.parentElement; n && n !== body; n = n.parentElement) {
      if (mockMemo.has(n)) { const v = mockMemo.get(n); if (v) return v; continue; }
      let v = null;
      if (n.getAttribute('aria-hidden') === 'true' || n.getAttribute('role') === 'img') v = n;
      else {
        const r = n.getBoundingClientRect();
        if (r.width < W * 0.95 && r.width * r.height > 20000) {
          const inside = texts.filter(t => n.contains(t.el));
          if (inside.length >= 10 && inside.filter(t => t.fs <= 13).length >= inside.length * 0.6) v = n;
        }
      }
      mockMemo.set(n, v);
      if (v) return v;
    }
    return null;
  }
  for (const t of texts) t.mock = !!mockOf(t.el);
  const T = texts.filter(t => !t.aria);

  // ---------- sections ----------
  function sectionList() {
    let root = body;
    for (let k = 0; k < 5; k++) {
      const kids = [...root.children].filter(c => !SKIP.has(c.tagName) && visible(c) && !['absolute', 'fixed'].includes(cs(c).position));
      const h = Math.max(1, root.getBoundingClientRect().height);
      if (kids.length === 1 && kids[0].getBoundingClientRect().height > h * 0.75) root = kids[0]; else break;
    }
    const secs = [];
    for (const c of root.children) {
      if (SKIP.has(c.tagName) || !visible(c) || ['absolute', 'fixed'].includes(cs(c).position)) continue;
      const kids = [...c.children].filter(k => visible(k) && !['absolute', 'fixed'].includes(cs(k).position));
      if (c.tagName === 'MAIN' || (c.tagName === 'DIV' && kids.length >= 2 && kids.filter(k => /^(SECTION|ARTICLE|HEADER|FOOTER)$/.test(k.tagName)).length >= 2)) secs.push(...kids);
      else secs.push(c);
    }
    return secs.filter(s => s.getBoundingClientRect().height >= 32);
  }
  const secEls = body ? sectionList() : [];
  const media = all.filter(el => /^(IMG|VIDEO|CANVAS|PICTURE|IFRAME|svg|SVG|OBJECT|EMBED)$/.test(el.tagName) && visible(el) && el.getBoundingClientRect().width >= 16);
  for (const s of (body ? [...body.querySelectorAll('svg')] : [])) if (visible(s) && s.getBoundingClientRect().width >= 16 && !s.parentElement.closest('svg')) media.push(s);

  const sections = secEls.map((s, idx) => {
    const r = rectOf(s);
    const mine = T.filter(t => s.contains(t.el));
    const myMedia = media.filter(m => s.contains(m));
    let top = 1e9, bot = -1e9, left = 1e9, right = -1e9;
    const take = q => { top = Math.min(top, q.y); bot = Math.max(bot, q.b); left = Math.min(left, q.x); right = Math.max(right, q.r); };
    mine.forEach(t => take(t.rect)); myMedia.forEach(m => take(rectOf(m)));
    for (const el of s.querySelectorAll('*')) if (isCard(el)) take(rectOf(el));
    const s0 = cs(s);
    const own = rgba(s0.backgroundColor);
    const band = (own[3] > 0.05 && contrast(blend(own, pageBg), pageBg) >= 1.1) || s0.backgroundImage !== 'none';
    const heading = s.querySelector('h1,h2,h3');
    const label = s.id ? '#' + s.id : heading ? `"${snip(textOf(heading), 34)}"` : desc(s);
    const firstKid = [...s.children].find(visible);
    return {
      el: s, idx, label, sel: desc(s), rect: r, band, empty: top === 1e9,
      cTop: top === 1e9 ? r.y : top, cBot: bot === -1e9 ? r.b : bot, cLeft: left === 1e9 ? r.x : left, cRight: right === -1e9 ? r.r : right,
      spacing: { mt: px(s0.marginTop), mb: px(s0.marginBottom), pt: px(s0.paddingTop), pb: px(s0.paddingBottom), kidMt: firstKid ? px(cs(firstKid).marginTop) : 0 },
      words: mine.filter(t => /^(p|li|blockquote|dd|span|div)$/.test(t.tag)).reduce((n, t) => n + t.direct.split(/\s+/).length, 0),
      media: myMedia.length,
      textChars: mine.reduce((n, t) => n + t.direct.length, 0),
      cardChars: mine.filter(t => cardOf(t.el, s)).reduce((n, t) => n + t.direct.length, 0),
      isNav: !!(s.matches('nav,[role=navigation]') || (s.querySelector('nav') && r.h < 160 && idx === 0)),
      isFooter: s.matches('footer') || !!s.querySelector(':scope > footer'),
    };
  });

  // ---------- headings, eyebrows ----------
  const headings = T.filter(t => t.heading && /^h[1-3]$/.test(t.tag));
  function prevVisible(el) { let p = el.previousElementSibling; while (p && !visible(p)) p = p.previousElementSibling; return p; }
  for (const h of headings) {
    let cand = prevVisible(h.el);
    if (!cand && h.el.parentElement) cand = prevVisible(h.el.parentElement);
    if (cand) {
      const ct = T.find(t => t.el === cand) || T.find(t => cand.contains(t.el));
      const txt = cand ? textOf(cand) : '';
      if (ct && txt.length > 0 && txt.length <= 64 && txt.split(/\s+/).length <= 9 && ct.fs <= Math.max(14, h.fs * 0.55) && (ct.upper || ct.ls >= 1.2)) {
        h.eyebrow = { text: snip(txt, 48), fs: ct.fs, upper: ct.upper, ls: ct.ls, numbered: /^\s*[([]?\s*\d{1,2}\s*[)\].:\/—–\-|·]?(\s|$)/.test(txt) || /^\s*0\d/.test(txt), sel: ct.sel };
      }
    }
  }

  // ---------- interactive inventory ----------
  const inter = [...(body ? body.querySelectorAll('a,button,[role=button],input[type=button],input[type=submit],summary') : [])].filter(visible).map(el => {
    const s = cs(el); const r = rectOf(el); const t = textOf(el);
    const bc = rgba(s.backgroundColor);
    const bordered = px(s.borderTopWidth) >= 1 && s.borderTopStyle !== 'none' && rgba(s.borderTopColor)[3] > 0.1;
    const filled = bc[3] > 0.1 || s.backgroundImage !== 'none';
    const buttonish = (filled || bordered) && (px(s.paddingTop) >= 5 || r.h >= 30) && px(s.paddingLeft) >= 8;
    const inPara = !!el.closest('p,li') && !buttonish;
    return {
      el, sel: sel(el), tag: el.tagName.toLowerCase(), text: snip(t, 40), href: el.getAttribute('href'), rect: r, buttonish, inPara,
      arrow: /[→↗➜➔⟶›»⇢↘]\s*$/.test(t) || /^\s*[←↖]/.test(t),
      sig: buttonish ? [filled ? (s.backgroundImage !== 'none' ? 'gradient' : 'solid') : 'none', bordered ? 'border' : 'noborder', (r => r >= Math.min(el.getBoundingClientRect().height / 2 - 1, 40) ? 'pill' : r <= 3 ? 'square' : r <= 10 ? 'soft' : 'round')(px(s.borderTopLeftRadius)), (parseInt(s.fontWeight) || 400) >= 600 ? 'bold' : 'regular'].join('|') : null,
    };
  });

  // ---------- stylesheet scan (hover / focus rules) ----------
  const hoverSels = [], focusKill = [], focusVisible = []; let sheetsUnreadable = 0;
  function walkRules(rules) {
    for (const r of rules) {
      if (r.cssRules && !r.selectorText) { walkRules(r.cssRules); continue; }
      if (!r.selectorText || !r.style) continue;
      const st = r.style;
      if (/:hover/.test(r.selectorText)) hoverSels.push({ sel: r.selectorText, changes: ['transform', 'box-shadow', 'background', 'background-color', 'color', 'border-color', 'opacity', 'text-decoration', 'filter', 'outline'].filter(p => st.getPropertyValue(p)) });
      if (/:focus(?!-visible|-within)/.test(r.selectorText)) {
        const o = (st.getPropertyValue('outline') || '') + ' ' + (st.getPropertyValue('outline-style') || '') + ' ' + (st.getPropertyValue('outline-width') || '') + ' ' + (st.getPropertyValue('outline-color') || '');
        if (/\bnone\b|(^|\s)0(px)?(\s|$)|transparent/.test(o) && !st.getPropertyValue('box-shadow')) focusKill.push(r.selectorText);
      }
      if (/:focus-visible|:focus-within/.test(r.selectorText) && (st.getPropertyValue('outline') || st.getPropertyValue('outline-style') || st.getPropertyValue('box-shadow'))) focusVisible.push(r.selectorText);
    }
  }
  for (const sh of document.styleSheets) { try { walkRules(sh.cssRules); } catch (e) { sheetsUnreadable++; } }
  const strip = s => s.replace(/:hover/g, '').replace(/::?(before|after)/g, '').trim() || '*';
  function hasHover(el) {
    for (const h of hoverSels) {
      for (const part of h.sel.split(',')) {
        if (!/:hover/.test(part)) continue;
        try {
          const base = strip(part);
          if (el.matches(base)) return h.changes.length ? h.changes : ['?'];
          const hostSel = part.split(':hover')[0].trim();
          if (hostSel && el.closest(strip(hostSel)) && el.matches(base)) return h.changes;
        } catch (e) { /* bad selector */ }
      }
    }
    return null;
  }
  const buttonsNoHover = inter.filter(b => b.buttonish && !hasHover(b.el)).map(b => ({ sel: b.sel, text: b.text }));
  // hover/pointer on things that are not clickable
  const fakeAfford = [];
  for (const el of all) {
    // skip real controls, and containers that hold a working link/button (common "card with a link" pattern)
    if (!visible(el) || el.closest(INTERACTIVE) || el.querySelector('a[href]:not([href="#"]):not([href=""]),button,[role=button]')) continue;
    const s = cs(el);
    const r = el.getBoundingClientRect();
    if (r.width * r.height < 1500) continue;
    const pointer = s.cursor === 'pointer' && !(el.parentElement && cs(el.parentElement).cursor === 'pointer');
    const hv = hasHover(el);
    const moves = hv && hv.some(c => /transform|box-shadow/.test(c));
    if (pointer || moves) fakeAfford.push({ sel: sel(el), text: snip(textOf(el), 40), pointer, moves: !!moves });
  }

  // ---------- focus ----------
  const tabbables = [...(body ? body.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]:not([tabindex="-1"])') : [])].filter(visible);

  // ---------- overflow ----------
  const clipsX = el => { for (let n = el.parentElement; n && n !== de; n = n.parentElement) { const o = cs(n).overflowX; if (o !== 'visible') return o; } return null; };
  const overflow = [];
  for (const el of all) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.right > W + 6 || r.left < -6) {
      if (inTrack(el)) continue;
      const clip = clipsX(el);
      if (clip === 'auto' || clip === 'scroll') continue; // intentional scroller
      if (overflow.some(o => o.el.contains(el))) continue;
      const s = cs(el);
      const txt = textOf(el);
      const isMedia = /^(IMG|VIDEO|CANVAS|PICTURE|IFRAME|svg|SVG)$/.test(el.tagName);
      const decor = !txt && !isMedia && ['absolute', 'fixed'].includes(s.position);
      const media = isMedia || (!txt && !!el.querySelector('img,picture,video,canvas,svg'));
      overflow.push({ el, sel: sel(el), text: snip(txt, 40), right: Math.round(r.right), left: Math.round(r.left), width: Math.round(r.width), cssWidth: s.width, minWidth: s.minWidth, clipped: !!clip, isText: T.some(t => t.el === el), decor, media, mock: !!mockOf(el) });
    }
  }

  // ---------- overlaps between text blocks ----------
  const overlaps = [];
  const TT = T.filter(t => t.rect.w * t.rect.h > 30 && opacityOf(t.el) > 0.3).slice(0, 900);
  for (let a = 0; a < TT.length; a++) for (let b = a + 1; b < TT.length; b++) {
    const A = TT[a], B = TT[b];
    if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
    if (A.mock || B.mock || A.direct === B.direct) continue;
    if (inTrack(A.el) || inTrack(B.el)) continue;
    const ca = cardOf(A.el), cb2 = cardOf(B.el);
    if (ca && cb2 && ca !== cb2) continue; // stacked/fanned cards
    const ix = Math.min(A.rect.r, B.rect.r) - Math.max(A.rect.x, B.rect.x);
    const iy = Math.min(A.rect.b - A.rect.h * 0.22, B.rect.b - B.rect.h * 0.22) - Math.max(A.rect.y + A.rect.h * 0.22, B.rect.y + B.rect.h * 0.22);
    if (ix <= 2 || iy <= 2 || ix < Math.min(A.rect.w, B.rect.w) * 0.3) continue;
    const area = ix * iy, small = Math.min(A.rect.w * A.rect.h, B.rect.w * B.rect.h);
    if (area > small * 0.2 && area > 40) overlaps.push({ a: A.sel, at: A.text, b: B.sel, bt: B.text, y: Math.round(Math.max(A.rect.y, B.rect.y)) });
    if (overlaps.length > 12) break;
  }

  // ---------- decorations painted over content (absolute pseudo-elements) ----------
  const decoOver = [];
  for (const el of all) {
    if (!visible(el) || el.children.length === 0 || el.closest(INTERACTIVE)) continue; // button/link overlays are hover effects
    for (const pseudo of ['::before', '::after']) {
      const p = getComputedStyle(el, pseudo);
      if (!p || p.content === 'none' || p.content === 'normal' || !['absolute', 'fixed'].includes(p.position)) continue;
      if (parseInt(p.zIndex) < 0 || parseFloat(p.opacity) < 0.05 || p.visibility === 'hidden') continue;
      const hasPaint = rgba(p.backgroundColor)[3] > 0.1 || p.backgroundImage !== 'none' || (px(p.borderTopWidth) + px(p.borderLeftWidth) > 0 && p.borderTopStyle !== 'none');
      if (!hasPaint) continue;
      let cb = el; while (cb && cb !== body && cs(cb).position === 'static') cb = cb.parentElement;
      const c = (cb || body).getBoundingClientRect(); const cbs = cs(cb || body);
      const w = px(p.width) + px(p.paddingLeft) + px(p.paddingRight) + px(p.borderLeftWidth) + px(p.borderRightWidth);
      const h = px(p.height) + px(p.paddingTop) + px(p.paddingBottom) + px(p.borderTopWidth) + px(p.borderBottomWidth);
      if (w < 2 || h < 1 || (w < 40 && h < 40)) continue;
      const ox = c.left + px(cbs.borderLeftWidth), oy = c.top + px(cbs.borderTopWidth);
      const x = p.left !== 'auto' ? ox + px(p.left) : (c.right - px(cbs.borderRightWidth) - px(p.right) - w);
      const y = p.top !== 'auto' ? oy + px(p.top) : (c.bottom - px(cbs.borderBottomWidth) - px(p.bottom) - h);
      const R = { x: x + SX, y: y + SY, r: x + w + SX, b: y + h + SY };
      const own = el.getBoundingClientRect();
      if (w * h >= own.width * own.height * 0.85) continue; // full overlay = background effect, not a stray line
      const hitT = T.filter(t => el.contains(t.el) && cs(t.el).position === 'static' && t.rect.x < R.r && t.rect.r > R.x && t.rect.y < R.b && t.rect.b > R.y);
      const hitC = [...el.querySelectorAll('*')].filter(k => isCard(k) && cs(k).position === 'static').map(rectOf).filter(q => q.x < R.r && q.r > R.x && q.y < R.b && q.b > R.y);
      if (hitT.length || hitC.length >= 2) decoOver.push({ sel: sel(el) + pseudo, overText: hitT.slice(0, 3).map(t => t.text), overCards: hitC.length, w: Math.round(w), h: Math.round(h) });
    }
  }

  // ---------- rows that should line up ----------
  const rows = [];
  for (const el of all) {
    const s = cs(el);
    if (!/(grid|flex)/.test(s.display) || !visible(el)) continue;
    if (/flex/.test(s.display) && /column/.test(s.flexDirection)) continue;
    const kids = [...el.children].filter(k => visible(k) && !['absolute', 'fixed'].includes(cs(k).position));
    if (kids.length < 2 || kids.length > 12) continue;
    const rs = kids.map(k => ({ k, r: k.getBoundingClientRect() }));
    const ws = rs.map(o => o.r.width); if (Math.max(...ws) > Math.min(...ws) * 1.6) continue;
    rs.sort((a, b) => a.r.top - b.r.top);
    const groups = []; for (const o of rs) { const g = groups.find(g => o.r.top < g[0].r.top + g[0].r.height * 0.5); g ? g.push(o) : groups.push([o]); }
    if (inTrack(kids[0])) continue;
    for (const g of groups) {
      if (g.length < 2) continue;
      const cards = g.every(o => isCard(o.k));
      if (!cards) continue; // only rows of card-like boxes are expected to align (galleries may stagger on purpose)
      const gw = g.map(o => o.r.width); if (Math.max(...gw) > Math.min(...gw) * 1.15) continue;
      const tops = g.map(o => o.r.top), hs = g.map(o => o.r.height);
      const minTop = Math.min(...tops);
      const atTop = g.filter(o => o.r.top - minTop <= 3).length;
      let topDiff = Math.max(...tops) - minTop;
      const outliers = g.length - atTop;
      // a real "one card sits lower" bug: most items aligned, a few pushed down, no scaling animation
      const scaled = g.some(o => /matrix\((?!1, 0, 0, 1,)/.test(cs(o.k).transform));
      if (atTop < 2 || outliers > Math.ceil(g.length / 3) || topDiff > 140 || scaled) topDiff = 0;
      const hDiff = Math.max(...hs) - Math.min(...hs);
      const ctas = g.map(o => { const b = [...o.k.querySelectorAll('a,button')].filter(visible).pop(); return b ? b.getBoundingClientRect().bottom : null; });
      const ctaDiff = ctas.every(v => v !== null) ? Math.max(...ctas) - Math.min(...ctas) : 0;
      const off = g.reduce((best, o) => (o.r.top - minTop > (best ? best.d : 0) ? { o, d: o.r.top - minTop } : best), null);
      if (topDiff > 6 || hDiff > 16 || ctaDiff > 6) {
        rows.push({ sel: sel(el), n: g.length, cards, topDiff: Math.round(topDiff), hDiff: Math.round(hDiff), ctaDiff: Math.round(ctaDiff),
          outlier: off ? { sel: sel(off.o.k), mt: cs(off.o.k).marginTop, transform: cs(off.o.k).transform } : null, align: s.alignItems });
      }
    }
  }

  // ---------- hero ----------
  const h1 = T.find(t => t.tag === 'h1') || null;
  let hero = null;
  if (h1) {
    const sec = sections.find(s => s.el.contains(h1.el)) || null;
    const scope = sec ? sec.el : h1.el.parentElement;
    let best = null;
    const cands = [...scope.querySelectorAll('*')].filter(el => visible(el) && !el.contains(h1.el));
    for (const el of cands) {
      const r = el.getBoundingClientRect(); const area = r.width * r.height;
      const isMedia = /^(IMG|VIDEO|CANVAS|PICTURE|IFRAME|svg|SVG)$/.test(el.tagName);
      if (!isMedia) {
        if (area < 60000 || textOf(el).length > 40 || ['absolute', 'fixed'].includes(cs(el).position)) continue;
        const b = boxLook(el); if (!(b.hasBg || b.hasBorder || b.hasShadow)) continue;
      } else if (area < 15000) continue;
      if (!best || area > best.area) best = { el, area, rect: rectOf(el), sel: sel(el) };
    }
    hero = { h1: { sel: h1.sel, fs: h1.fs, lines: h1.lines, lh: h1.lh, text: h1.text, rect: h1.rect, overflowR: h1.rect.r > W + 1 }, visual: best ? { sel: best.sel, top: Math.round(best.rect.y), h: Math.round(best.rect.h) } : null, sectionBottom: sec ? Math.round(sec.rect.b) : null };
  }

  // ---------- AI tells ----------
  const pageText = body ? (body.innerText || '') : '';
  const framework = !!document.querySelector('[data-framer-name],[data-framer-component-type],#__next,#__nuxt,[data-reactroot],[data-wf-page],[ng-version]') || !!window.__NEXT_DATA__;
  const tells = {};
  // glow blobs
  tells.glow = all.filter(el => { if (!visible(el)) return false; const s = cs(el); const m = s.filter.match(/blur\(([\d.]+)px\)/); const r = el.getBoundingClientRect(); if (m && +m[1] >= 30 && r.width * r.height > 30000) return true; return /radial-gradient/.test(s.backgroundImage) && r.width * r.height > 120000 && !textOf(el) && ['absolute', 'fixed'].includes(s.position); }).map(el => sel(el)).slice(0, 6);
  // accent word / highlight span in a headline
  tells.accentWord = headings.filter(h => h.level <= 2).flatMap(h => [...h.el.querySelectorAll('em,i,span,mark,strong,b')].filter(k => { const kt = textOf(k); if (!kt || kt.split(/\s+/).length > 3 || kt.length > textOf(h.el).length * 0.4) return false; const s = cs(k); const hs = cs(h.el); return s.fontStyle === 'italic' && hs.fontStyle !== 'italic' || s.fontFamily !== hs.fontFamily || ((s.webkitBackgroundClip === 'text' || s.backgroundClip === 'text')) || (rgba(s.backgroundColor)[3] > 0.1 && rgba(hs.backgroundColor)[3] < 0.1) || (hex(rgba(s.color)) !== hex(rgba(hs.color)) && rgba(s.color)[3] > 0.5); }).map(k => ({ h: snip(h.text, 50), word: snip(textOf(k), 30) })));
  tells.gradientText = T.filter(t => t.clipText).map(t => t.text).slice(0, 6);
  const ctas = inter.filter(b => b.buttonish || /more|start|get|try|learn|see|book|join|contact|sign/i.test(b.text));
  tells.arrows = { hit: ctas.filter(b => b.arrow).length, of: ctas.length, examples: ctas.filter(b => b.arrow).slice(0, 5).map(b => b.text) };
  const secHeads = headings.filter(h => h.level === 2);
  tells.eyebrows = { hit: secHeads.filter(h => h.eyebrow).length, of: secHeads.length, examples: secHeads.filter(h => h.eyebrow).slice(0, 6).map(h => h.eyebrow.text) };
  tells.numbered = secHeads.filter(h => h.eyebrow && h.eyebrow.numbered).map(h => h.eyebrow.text).concat(secHeads.filter(h => /^\s*0\d[\s.:\/—–-]/.test(h.direct)).map(h => h.text));
  const content = sections.filter(s => !s.isNav && !s.isFooter && s.textChars > 40);
  tells.cards = { hit: content.filter(s => s.cardChars / Math.max(1, s.textChars) >= 0.5).length, of: content.length };
  tells.centered = { hit: secHeads.filter(h => h.align === 'center').length, of: secHeads.length };
  const emojiRe = /\p{Extended_Pictographic}/u;
  tells.emojiIcons = T.filter(t => emojiRe.test(t.direct) && (t.direct.replace(/\p{Extended_Pictographic}|️|\s/gu, '').length <= 2 || t.heading)).map(t => t.direct).slice(0, 8);
  tells.iconTiles = (() => { const tiles = all.filter(el => { if (!visible(el)) return false; const r = el.getBoundingClientRect(); if (r.width < 28 || r.width > 80 || Math.abs(r.width - r.height) > 6) return false; const b = boxLook(el); return b.hasBg && b.radius >= 6 && (el.querySelector('svg,img') || emojiRe.test(textOf(el)) || textOf(el).length <= 2) && !el.closest('a,button'); }); const parents = new Map(); tiles.forEach(t => { const p = t.parentElement && t.parentElement.parentElement; parents.set(p, (parents.get(p) || 0) + 1); }); return Math.max(0, ...parents.values()); })();
  tells.tilted = all.filter(el => { if (!visible(el)) return false; const tr = cs(el).transform; if (!tr || tr === 'none') return false; const m = tr.match(/matrix\(([^)]+)\)/); if (!m) return false; const [a, b] = m[1].split(',').map(Number); const deg = Math.abs(Math.atan2(b, a) * 180 / Math.PI); const r = el.getBoundingClientRect(); return deg >= 1 && deg <= 20 && r.width * r.height > 8000; }).map(el => sel(el)).slice(0, 6);
  tells.glass = all.filter(el => visible(el) && /blur/.test(cs(el).backdropFilter || cs(el).webkitBackdropFilter || '') && el.getBoundingClientRect().width * el.getBoundingClientRect().height > 8000).map(el => sel(el)).slice(0, 6);
  tells.statsStrip = (() => { let n = 0; for (const el of all) { if (!visible(el)) continue; const kids = [...el.children].filter(visible); if (kids.length < 3 || kids.length > 5) continue; const ok = kids.filter(k => { const big = T.find(t => k.contains(t.el) && t.fs >= 30 && /^[\d.,]+\s*[%+xX×kKmMbB]*\+?$|^[$£€¥][\d.,]+[kKmM]?\+?$|^\d+\/\d+$|^[\d.,]+\s*(hrs?|min|s|ms|x|days?)$/.test(t.direct)); return !!big; }); if (ok.length >= 3 && ok.length === kids.length) n++; } return n; })();
  tells.placeholderVisual = all.filter(el => { if (!visible(el)) return false; const r = el.getBoundingClientRect(); if (r.width * r.height < 50000 || textOf(el).length > 0 || el.querySelector('img,svg,video,canvas,picture,iframe')) return false; const boxes = [...el.querySelectorAll('*')].filter(k => visible(k) && (rgba(cs(k).backgroundColor)[3] > 0.05 || cs(k).backgroundImage !== 'none')); return boxes.length >= 8; }).filter((el, i, arr) => !arr.some(o => o !== el && o.contains(el))).map(el => sel(el)).slice(0, 4);
  const accent = [];
  for (const el of all) { if (!visible(el)) continue; const s = cs(el); for (const c of [rgba(s.backgroundColor), ...(s.backgroundImage !== 'none' ? stopsOf(s.backgroundImage) : []), ...(T.some(t => t.el === el && (t.interactive || t.heading)) ? [rgba(s.color)] : [])]) { if (c[3] < 0.3) continue; const [h, sat, l] = hsl(c); if (h >= 228 && h <= 292 && sat >= 0.45 && l >= 0.3 && l <= 0.8) accent.push(hex(c)); } }
  tells.indigo = { count: accent.length, colors: [...new Set(accent)].slice(0, 6) };
  tells.specDressing = T.filter(t => t.fs <= 13 && (t.upper || /mono|code|courier|consol/i.test(t.fam)) && /^(v?\d+(\.\d+)+|fig\.?\s*\d+|[A-Z]{2,5}[-_]\d+|status|live|beta|new|sys\b|●|◉|▲)/i.test(t.direct)).length;
  tells.sidebar = (() => { const side = all.find(el => { if (!visible(el)) return false; const r = el.getBoundingClientRect(); return r.left <= 12 && r.width >= 160 && r.width <= 320 && r.height >= VH * 0.8 && el.querySelectorAll('a,button').length >= 5; }); if (!side) return false; return all.filter(isCard).length >= 4; })();

  // ---------- palette fingerprint (G20: preset copied unchanged) ----------
  const palette = (() => {
    const bgArea = new Map();
    for (const sct of sections) { const c = hex(bgOf(sct.el).colors[0]); bgArea.set(c, (bgArea.get(c) || 0) + sct.rect.w * sct.rect.h); }
    const bg = ([...bgArea].sort((a, b) => b[1] - a[1])[0] || [hex(pageBg)])[0];
    const inkCount = new Map();
    for (const t of T) if (/^(p|li|h1|h2|h3|dd|td|blockquote)$/.test(t.tag) && !t.mock) inkCount.set(t.fg, (inkCount.get(t.fg) || 0) + t.chars);
    const ink = ([...inkCount].sort((a, b) => b[1] - a[1])[0] || [null])[0];
    const acc = new Map();
    // colourful = real chroma (RGB max-min), not HSL saturation, which is inflated for very light tints
    const addAcc = (c, w) => { if (!c || c[3] < 0.5) return; const chroma = (Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2])) / 255; if (chroma < 0.18) return; const k = hex(c); acc.set(k, (acc.get(k) || 0) + w); };
    for (const b of inter) {
      const st = cs(b.el);
      const own = rgba(st.backgroundColor);
      if (b.buttonish && own[3] >= 0.5) addAcc(blend(own, pageBg), 3);
      else if (b.tag === 'a') addAcc(rgba(st.color), 1);
    }
    for (const t of T) if (t.heading || t.fs >= 18) addAcc(rgba(cs(t.el).color), 1);
    const ranked = [...acc].sort((a, b) => b[1] - a[1]);
    const accent = (ranked[0] || [null])[0];
    const accents = ranked.filter(([, w]) => w >= 2).slice(0, 8).map(([c]) => c);
    return { bg, ink, accent, accents };
  })();

  // ---------- copy ----------
  const words = (pageText.match(/[A-Za-zÀ-ɏ'’-]+|[一-鿿]/g) || []).length;
  const emDash = (pageText.match(/—/g) || []).length;
  const BUZZ = ['seamless', 'seamlessly', 'empower', 'empowers', 'empowering', 'unlock', 'unleash', 'supercharge', 'elevate', 'revolutionize', 'revolutionary', 'game-changer', 'game changer', 'cutting-edge', 'next-level', 'next level', 'all-in-one', 'effortless', 'effortlessly', 'robust', 'leverage', 'streamline', 'synergy', 'world-class', 'best-in-class', 'state-of-the-art', 'harness', 'transform your', 'take your', 'to the next level', 'the future of', 'reimagine', 'reimagined', 'redefine', 'redefined', 'magic', 'magical', 'delightful', 'beautiful place', 'powerful', 'intuitive', 'blazing', 'lightning-fast', 'one-stop'];
  const lowered = pageText.toLowerCase();
  const buzz = BUZZ.filter(b => new RegExp('\\b' + b.replace(/[-\s]/g, '[-\\s]') + '\\b').test(lowered));
  const slogans = headings.filter(h => { const parts = h.direct.split(/(?<=[.!])\s+/).filter(Boolean); return parts.length >= 2 && parts.length <= 3 && parts.every(p => /[.!]$/.test(p) && p.split(/\s+/).length <= 5); }).map(h => h.text);
  const proofRes = [/trusted by\s+[\d,.]+\s*[kK+]?/i, /\b\d{2,3}(\.\d)?%\s+(customer\s+)?(satisfaction|happy|uptime)/i, /\b24\/7\b/, /★{4,}|⭐{4,}/, /\bthousands of\b/i, /\b10x\b/i, /#1\b/, /\bloved by\b/i];
  const fakeProof = proofRes.filter(r => r.test(pageText)).map(r => (pageText.match(r) || [''])[0]);
  const placeholder = [...(pageText.match(/lorem ipsum|dolor sit amet|placeholder (text|image|copy)|your (company|logo|name|text) here|image goes here|insert (text|image) here/gi) || []), ...(pageText.match(/\bTODO\b|\bTBD\b|\bFIXME\b|\bXXX\b/g) || [])].slice(0, 5);
  const headingTexts = headings.map(h => h.direct.toLowerCase()); const dupHeadings = [...new Set(headingTexts.filter((t, i) => headingTexts.indexOf(t) !== i))];

  // ---------- system stats ----------
  const famChars = {}; for (const t of T) famChars[t.fam] = (famChars[t.fam] || 0) + t.direct.length;
  const bodyFam = {}; for (const t of T.filter(t => /^(p|li|blockquote|dd|td)$/.test(t.tag) && t.chars >= 30 && t.fs <= 20 && !t.mock && !/mono|code|courier|consol/i.test(t.fam))) bodyFam[t.fam] = (bodyFam[t.fam] || []).concat([t.sel]);
  const sizes = [...new Set(T.map(t => Math.round(t.fs)))].sort((a, b) => a - b);
  const weights = [...new Set(T.map(t => t.fw))].sort();
  const radii = new Set(), shadows = new Set(), spacing = [];
  for (const el of all.slice(0, 3000)) {
    if (!visible(el)) continue;
    const s = cs(el); const b = boxLook(el);
    if ((b.hasBg || b.hasBorder || b.hasShadow) && b.radius > 0 && b.radius < 300) radii.add(Math.round(b.radius));
    if (b.hasShadow) shadows.add(s.boxShadow);
    for (const p of ['marginTop', 'marginBottom', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'rowGap', 'columnGap']) { const v = px(s[p]); if (v > 2 && v < 400) spacing.push(Math.round(v)); }
  }
  const btnSigs = [...new Set(inter.filter(b => b.sig).map(b => b.sig))];

  // ---------- mobile nav ----------
  let nav = null;
  const navEl = body && (body.querySelector('nav') || body.querySelector('header'));
  if (navEl && visible(navEl)) {
    const r = navEl.getBoundingClientRect();
    const links = [...navEl.querySelectorAll('a,button')].filter(visible);
    const wrapped = links.filter(l => { const t = T.find(x => l.contains(x.el)); return t && t.lines > 1; }).map(l => textOf(l));
    const offscreen = links.filter(l => l.getBoundingClientRect().right > W + 6 && textOf(l)).map(l => textOf(l));
    nav = { h: Math.round(r.height), wrapped: wrapped.slice(0, 5), offscreen: offscreen.slice(0, 5), links: links.length };
  }

  // ---------- small things ----------
  const imgs = [...(body ? body.querySelectorAll('img') : [])];
  const brokenImgs = imgs.filter(i => i.complete && i.naturalWidth === 0).map(i => sel(i));
  const noAlt = imgs.filter(i => !i.hasAttribute('alt')).map(i => sel(i));
  const deadLinks = inter.filter(b => b.tag === 'a' && !b.el.hasAttribute('href')).map(b => ({ sel: b.sel, text: b.text }));
  const hashLinks = inter.filter(b => b.tag === 'a' && /^(#|javascript:|)$/.test((b.href || '').trim()) && b.el.hasAttribute('href')).map(b => b.text);
  const smallTargets = inter.filter(b => !b.inPara && (b.rect.w < 44 || b.rect.h < 44)).map(b => ({ sel: b.sel, text: b.text, w: Math.round(b.rect.w), h: Math.round(b.rect.h) }));
  const summaries = [...(body ? body.querySelectorAll('summary') : [])].filter(s => (cs(s).display !== 'list-item' || cs(s).listStyleType === 'none') && !s.querySelector('svg,img') && ['none', 'normal'].includes(getComputedStyle(s, '::after').content) && ['none', 'normal'].includes(getComputedStyle(s, '::before').content)).length;
  const borderColors = new Set();
  for (const el of all.slice(0, 3000)) { if (!visible(el)) continue; const s = cs(el); if (px(s.borderTopWidth) >= 1 && s.borderTopStyle !== 'none' && rgba(s.borderTopColor)[3] > 0.05 && isCard(el)) borderColors.add(hex(blend(rgba(s.borderTopColor), pageBg))); }
  const textOverImage = T.filter(t => t.bgImage).map(t => ({ sel: t.sel, text: t.text })).slice(0, 6);

  const strip2 = t => { const { el, ...rest } = t; return rest; };
  return Object.assign(OUT, {
    texts: T.map(strip2),
    sections: sections.map(({ el, ...s }) => s),
    headings: headings.map(h => ({ sel: h.sel, level: h.level, text: h.text, fs: h.fs, fw: h.fw, align: h.align, lines: h.lines, lh: h.lh, eyebrow: h.eyebrow || null, y: Math.round(h.rect.y) })),
    hero, overflow: overflow.map(({ el, ...o }) => o), overlaps, decoOver, rows,
    buttonsNoHover, fakeAfford: fakeAfford.slice(0, 10), focusKill, focusVisible, tabbables: tabbables.length, sheetsUnreadable,
    tells, palette, copy: { words, emDash, buzz, slogans, fakeProof, placeholder, dupHeadings, text: pageText.slice(0, 60000) }, framework,
    sys: { famChars, bodyFam, sizes, weights, radii: [...radii].sort((a, b) => a - b), shadows: shadows.size, spacing, btnSigs, btnCount: inter.filter(b => b.sig).length },
    nav, brokenImgs, noAlt: noAlt.slice(0, 8), noAltCount: noAlt.length, deadLinks: deadLinks.slice(0, 8), deadCount: deadLinks.length, hashLinks: hashLinks.length,
    smallTargets: smallTargets.slice(0, 10), smallTargetCount: smallTargets.length, summaries, textOverImage, borderColors: [...borderColors],
  });
}

// ------------------------------------------------------------ analysis ----
const CAT = {
  layout: 'Layout, spacing & hierarchy', type: 'Typography', color: 'Colour & contrast', copy: 'Copy & content',
  interact: 'Interaction & affordances', render: 'Rendering & breakage', brand: 'Brand fit & tone', polish: 'Polish & consistency', generic: 'Originality / generic feel',
};
const SEV_ORDER = { Blocker: 0, Major: 1, Minor: 2 };

// Suggest the smallest colour change that passes: move the text colour toward black/white;
// if the text is already at the extreme, darken/lighten the background instead.
function suggestFix(fgHex, bgHex, need) {
  const toRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const toHex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const fg = toRgb(fgHex), bg = toRgb(bgHex);
  const textGoesDark = lum(fg) <= lum(bg);
  const target = textGoesDark ? [0, 0, 0] : [255, 255, 255];
  for (let t = 0.02; t <= 1.0001; t += 0.02) {
    const c = fg.map((v, i) => v + (target[i] - v) * t);
    if (cr(c, bg) >= need + 0.15) return `text → ${toHex(c)}`;
  }
  const away = textGoesDark ? [255, 255, 255] : [0, 0, 0];
  for (let t = 0.02; t <= 1.0001; t += 0.02) {
    const c = bg.map((v, i) => v + (away[i] - v) * t);
    if (cr(fg, c) >= need + 0.15) return `background → ${toHex(c)}`;
  }
  return textGoesDark ? 'text → #111111' : 'text → #ffffff';
}

function analyse(runs, ctx) {
  const issues = [];
  const add = (o) => issues.push(Object.assign({ where: [], evidence: '', fix: '' }, o));
  const D = runs.find(r => !r.mobile) || runs[0];
  const M = runs.find(r => r.mobile) || null;

  for (const run of runs) {
    const m = run.data; const vp = run.mobile ? `phone ${m.vp.w}px` : `desktop ${m.vp.w}px`;
    const isM = run.mobile;

    // --- rendering
    if (m.scrollW > m.vp.w + 1) {
      const c = m.overflow.filter(o => !o.clipped).slice(0, 5);
      add({ rule: 'R1 horizontal-overflow', cat: CAT.render, sev: isM ? 'Blocker' : 'Major', vp,
        evidence: `The page is ${m.scrollW}px wide on a ${m.vp.w}px screen, so it scrolls sideways.`,
        where: c.map(o => `\`${o.sel}\` (box ${o.width}px wide, css width ${o.cssWidth}${o.minWidth && o.minWidth !== '0px' && o.minWidth !== 'auto' ? `, min-width ${o.minWidth}` : ''})`),
        fix: 'Remove fixed pixel widths on large boxes. Use `width: 100%; max-width: <old width>px;` (or `width: min(<old>px, 100%)`), let grids collapse (`grid-template-columns: 1fr` under 768px), and give images `max-width: 100%; height: auto`. Never hide the problem with `overflow-x: hidden` on body.' });
    }
    {
      const boxes = m.overflow.filter(o => o.clipped && !o.decor && !o.mock && !o.media);
      const words = m.texts.filter(t => t.offscreen && !t.aria && !t.mock);
      const where = dedupeCount([...boxes.map(o => `\`${o.sel}\`${o.text ? ` "${o.text}"` : ''} (${o.width}px wide, right edge at ${o.right}px, css width ${o.cssWidth})`), ...words.map(t => `\`${t.sel}\` "${t.text}" (text reaches x=${Math.round(t.rect.r)}px)`)]);
      if (where.length) add({ rule: 'R2 content-cut-off', cat: CAT.render, sev: 'Major', vp,
        evidence: `Content is wider than the ${m.vp.w}px screen and gets cut off at the edge.`, where: where.slice(0, 6),
        fix: 'Make it fit: replace fixed widths with `width: 100%; max-width: <old>px`, scale type with `clamp()` so the longest word fits at 360px, let rows wrap (`flex-wrap: wrap` / one-column grid under 768px).' });
    }
    if (m.overlaps.length) add({ rule: 'R3 text-overlap', cat: CAT.render, sev: 'Major', vp,
      evidence: `${m.overlaps.length} place(s) where text sits on top of other text.`, where: m.overlaps.slice(0, 5).map(o => `\`${o.a}\` "${o.at}" overlaps \`${o.b}\` "${o.bt}" (y≈${o.y}px)`),
      fix: 'Remove negative margins / absolute positioning that pulls blocks over each other, or give the overlapping block its own space in the layout. If a layered look is intended, keep text out of the overlap zone.' });
    if (m.decoOver.length) add({ rule: 'R4 decoration-over-content', cat: CAT.render, sev: 'Major', vp,
      evidence: 'A decorative line/shape is painted on top of content; designers read this as a rendering error, not a choice.',
      where: m.decoOver.slice(0, 4).map(d => `\`${d.sel}\` (${d.w}×${d.h}px) crosses ${d.overText.length ? 'text "' + d.overText.join('", "') + '"' : d.overCards + ' cards'}`),
      fix: 'Put the decoration behind the content (`z-index: -1` on the pseudo-element plus `position: relative; z-index: 0` on its parent; or `position: relative` on the cards so they paint above it), or route it through the gaps between cards. Delete it if it adds nothing.' });
    if (m.brokenImgs.length) add({ rule: 'R5 broken-image', cat: CAT.render, sev: 'Major', vp, evidence: `${m.brokenImgs.length} image(s) failed to load.`, where: m.brokenImgs.slice(0, 5).map(s => `\`${s}\``), fix: 'Fix the path, or replace with an inline SVG / CSS illustration that shows the real subject.' });

    // --- hero & hierarchy
    if (m.hero && !isM) {
      const h = m.hero.h1;
      if (h.lines >= 4 || (h.lines >= 3 && h.fs >= 64)) add({ rule: 'L1 oversized-headline', cat: CAT.layout, sev: 'Major', vp,
        evidence: `The H1 is ${Math.round(h.fs)}px and wraps to ${h.lines} lines, so it eats the first screen.`, where: [`\`${h.sel}\` "${h.text}"`],
        fix: 'Size the H1 to fit in 2 lines (3 at most for long names): e.g. `font-size: clamp(40px, 5.2vw, 72px); line-height: 1.05; max-width: 16ch` (adjust ch so it breaks where the meaning breaks). Shorten the headline if it still needs 3+ lines.' });
      if (m.hero.visual && m.hero.visual.top >= m.vp.h - 40) add({ rule: 'L2 hero-visual-below-fold', cat: CAT.layout, sev: 'Major', vp,
        evidence: `The main visual in the hero starts at y=${m.hero.visual.top}px, below the first screen (${m.vp.h}px). Visitors see a wall of text first.`, where: [`\`${m.hero.visual.sel}\``],
        fix: 'Bring the product visual into the first screen: shrink the H1 (see L1), cut hero padding, or use a two-column hero (text left, visual right) at desktop widths.' });
      if (h.lh === null && h.fs >= 40) add({ rule: 'T5 heading-line-height-unset', cat: CAT.type, sev: 'Minor', vp,
        evidence: `The H1 has no line-height set (browser default ≈1.2× = loose for ${Math.round(h.fs)}px display type).`, where: [`\`${h.sel}\``], fix: 'Set display headings to `line-height: 1.0–1.12` and add slight negative tracking only if the typeface needs it.' });
    }
    if (m.hero && isM && m.hero.h1.overflowR) add({ rule: 'R6 headline-overflows-phone', cat: CAT.render, sev: 'Major', vp,
      evidence: `The H1 (${Math.round(m.hero.h1.fs)}px) is wider than the ${m.vp.w}px screen; words are cut or force sideways scrolling.`, where: [`\`${m.hero.h1.sel}\``],
      fix: 'Use fluid type: `font-size: clamp(34px, 9vw, 72px)` and `overflow-wrap: break-word`. Check the longest word fits at 360px.' });
    if (m.hero && isM && !m.hero.h1.overflowR && (m.hero.h1.lines >= 5 || m.hero.h1.rect.b > m.vp.h * 0.8)) add({ rule: 'L1 oversized-headline', cat: CAT.layout, sev: 'Major', vp,
      evidence: `On the phone the H1 is ${Math.round(m.hero.h1.fs)}px and wraps to ${m.hero.h1.lines} lines, ending at y=${Math.round(m.hero.h1.rect.b)}px of a ${m.vp.h}px screen: the first screen is only the headline, the call to action is below it.`, where: [`\`${m.hero.h1.sel}\``],
      fix: 'Scale the H1 down on small screens (`font-size: clamp(34px, 9vw, 72px)`) so headline, one line of support and the primary button all fit in the first phone screen.' });

    // heading hierarchy
    const lv = l => m.headings.filter(h => h.level === l).map(h => h.fs);
    const med = a => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : null;
    const h1s = med(lv(1)), h2s = med(lv(2)), h3s = med(lv(3));
    const bodySizes = m.texts.filter(t => t.tag === 'p' && t.chars > 60).map(t => t.fs); const bodyFs = med(bodySizes) || 16;
    if (!isM && ((h2s && h3s && h3s > h2s * 1.1) || (h1s && h2s && h2s > h1s * 1.25))) add({ rule: 'L3 hierarchy-inverted', cat: CAT.layout, sev: 'Minor', vp, evidence: `Heading sizes do not step down: H1 ${h1s}px, H2 ${h2s}px, H3 ${h3s}px.`, fix: 'Use one type scale so each level is clearly smaller than the one above (e.g. 1.25–1.333 ratio).' });
    if (!isM && h2s && h2s < bodyFs * 1.3) add({ rule: 'L4 weak-section-headings', cat: CAT.layout, sev: 'Minor', vp, evidence: `Section headings (${h2s}px) are barely larger than body text (${bodyFs}px).`, fix: 'Make H2 at least ~1.5× body size or separate it clearly with weight and space.' });

    // sections: gaps & rhythm & grid
    const secs = m.sections.filter(s => !s.empty);
    if (secs.length >= 3 && !isM) {
      const gaps = [];
      for (let i = 1; i < secs.length; i++) {
        const a = secs[i - 1], b = secs[i];
        const top = b.band ? b.rect.y : b.cTop; const bot = a.band ? a.rect.b : a.cBot;
        gaps.push({ g: Math.round(top - bot), a, b });
      }
      const pos = gaps.map(x => x.g).filter(g => g > 0).sort((x, y) => x - y);
      const medGap = pos.length ? pos[Math.floor(pos.length / 2)] : 0;
      const big = gaps.filter(x => x.g >= 220 && x.g > Math.max(medGap * 1.8, medGap + 150));
      if (big.length) add({ rule: 'L5 unexplained-gap', cat: CAT.layout, sev: 'Major', vp,
        evidence: `Empty space between sections is normally ~${medGap}px here, but jumps to ${big.map(x => x.g + 'px').join(', ')}. Designers call this "massive unexplained gaps": the page looks broken or unfinished.`,
        where: big.map(x => `between ${x.a.label} and ${x.b.label} — ${x.a.label}: padding-bottom ${x.a.spacing.pb}px, margin-bottom ${x.a.spacing.mb}px; ${x.b.label}: margin-top ${x.b.spacing.mt}px, padding-top ${x.b.spacing.pt}px`),
        fix: `Use one section spacing token for every section (e.g. \`--section-y: ${Math.max(64, Math.min(128, Math.round(medGap / 2 / 8) * 8))}px\` applied as padding-block) and remove one-off margins.` });
      const tiny = gaps.filter(x => x.g >= 0 && x.g < 40 && !x.a.band && !x.b.band);
      if (tiny.length) add({ rule: 'L6 sections-cramped', cat: CAT.layout, sev: 'Minor', vp, evidence: `Sections touch each other: ${tiny.map(x => x.g + 'px').join(', ')} between blocks.`, where: tiny.map(x => `between ${x.a.label} and ${x.b.label}`), fix: 'Give every section the same vertical padding token.' });
      if (pos.length >= 4) {
        const mean = pos.reduce((a, b) => a + b, 0) / pos.length; const sd = Math.sqrt(pos.reduce((a, b) => a + (b - mean) ** 2, 0) / pos.length);
        if (sd / mean > 0.4 && !big.length) add({ rule: 'L7 uneven-section-rhythm', cat: CAT.layout, sev: 'Minor', vp, evidence: `Space between sections ranges from ${pos[0]}px to ${pos[pos.length - 1]}px with no pattern.`, fix: 'Pick one section spacing (and at most one larger "chapter" spacing) and use it everywhere.' });
        else if (sd / mean > 0.4) add({ rule: 'L7 uneven-section-rhythm', cat: CAT.layout, sev: 'Minor', vp, evidence: `Besides the big gap, section spacing also varies from ${pos[0]}px to ${pos[pos.length - 1]}px.`, fix: 'Use one section spacing token everywhere.' });
      }
      // grid edges
      const wide = secs.filter(s => (s.cRight - s.cLeft) >= m.vp.w * 0.5);
      const count = {}; wide.forEach(s => { const k = Math.round(s.cLeft / 4) * 4; count[k] = (count[k] || 0) + 1; });
      const gridLeft = +Object.entries(count).sort((a, b) => b[1] - a[1])[0]?.[0];
      if (!isNaN(gridLeft) && wide.length >= 2) {
        const off = secs.filter(s => { const w = s.cRight - s.cLeft; const centred = Math.abs((s.cLeft + s.cRight) / 2 - m.vp.w / 2) <= 14; if (centred) return false; if (s.isFooter || s.isNav) return false; return Math.abs(s.cLeft - gridLeft) > 8 && w < m.vp.w * 0.95; });
        if (off.length) add({ rule: 'L8 off-grid-section', cat: CAT.layout, sev: 'Major', vp,
          evidence: `Most sections start at x=${gridLeft}px, but ${off.map(s => `${s.label} starts at x=${Math.round(s.cLeft)}px`).join('; ')}. It "doesn't line up with the sections around it".`,
          where: off.map(s => `\`${s.sel}\``), fix: 'Put the section inside the same container as the others (same max-width, same side padding, `margin-inline: auto`). If it should be narrower, centre the narrow column inside the shared container instead of shifting its left edge.' });
      }
    }
    // rows
    const rowIssues = m.rows.filter(r => r.topDiff > 6);
    if (rowIssues.length) add({ rule: 'L9 row-misaligned', cat: CAT.layout, sev: 'Major', vp,
      evidence: `Items that sit side by side don't line up at the top (off by ${rowIssues.map(r => r.topDiff + 'px').join(', ')}).`,
      where: rowIssues.slice(0, 4).map(r => `\`${r.sel}\` (${r.n} items${r.outlier ? `; outlier \`${r.outlier.sel}\` margin-top ${r.outlier.mt}${r.outlier.transform !== 'none' ? ', transform ' + r.outlier.transform : ''}` : ''})`),
      fix: 'Remove the offset on the odd one out (margin-top / transform). Emphasise a featured card with colour, border or a badge, not by shifting it. Use `align-items: stretch` so cards share top and bottom edges.' });
    const ragged = m.rows.filter(r => r.topDiff <= 6 && r.cards && (r.hDiff > 16 || r.ctaDiff > 6));
    if (ragged.length && !isM) add({ rule: 'L10 ragged-cards', cat: CAT.polish, sev: 'Minor', vp,
      evidence: `Cards in a row have different heights or their buttons sit at different heights (${ragged.map(r => `heights ±${r.hDiff}px, buttons ±${r.ctaDiff}px`).join('; ')}).`,
      where: ragged.slice(0, 4).map(r => `\`${r.sel}\``), fix: 'Make the row `align-items: stretch`, make each card `display:flex; flex-direction:column`, and push the button down with `margin-top:auto`.' });

    // --- typography
    const T = m.texts;
    const tiny = T.filter(t => t.fs < 12 && t.chars > 1 && !t.mock);
    if (tiny.length) add({ rule: 'T1 text-too-small', cat: CAT.type, sev: 'Major', vp, evidence: `${tiny.length} text element(s) under 12px (${[...new Set(tiny.map(t => t.fs + 'px'))].join(', ')}).`, where: dedupe(tiny.map(t => `\`${t.sel}\` ${t.fs}px "${t.text}"`)).slice(0, 6), fix: 'Nothing a visitor must read goes below 12px; labels/captions 13–14px, body 16–18px.' });
    const smallBody = T.filter(t => t.fs >= 12 && t.fs < 14 && t.chars >= 40 && !t.inFooter && !t.mock && !(t.upper && t.chars <= 80));
    if (smallBody.length) add({ rule: 'T2 body-text-too-small', cat: CAT.type, sev: 'Major', vp, evidence: `${smallBody.length} paragraph(s) of real content set at ${[...new Set(smallBody.map(t => t.fs + 'px'))].join('/')}.`, where: dedupe(smallBody.map(t => `\`${t.sel}\` ${t.fs}px "${t.text}"`)).slice(0, 5), fix: 'Set reading text to at least 15–16px (`font-size: 1rem`); use 14px only for short secondary lines.' });
    if (!isM) {
      const fams = Object.entries(m.sys.bodyFam);
      if (fams.length > 1) add({ rule: 'T3 two-body-fonts', cat: CAT.type, sev: 'Major', vp, evidence: `Reading text uses ${fams.length} different typefaces: ${fams.map(([f, s]) => `${f} (${s.length}×)`).join(', ')}. Designers: "Two separate body fonts are being utilized."`, where: fams.map(([f, s]) => `${f}: \`${s[0]}\``), fix: 'Use one family for all reading text. Keep a second family only for display headings (or code).' });
      const famTotal = Object.values(m.sys.famChars).reduce((a, b) => a + b, 0) || 1; const famCount = Object.entries(m.sys.famChars).filter(([f, n]) => !/mono|code|consol|courier/i.test(f) && n / famTotal >= 0.03).length;
      if (famCount > 3) add({ rule: 'T4 too-many-typefaces', cat: CAT.type, sev: 'Minor', vp, evidence: `${famCount} typefaces in use: ${Object.keys(m.sys.famChars).join(', ')}.`, fix: 'Two families maximum (display + text), plus mono for code.' });
      const tightLoose = T.filter(t => /^(p|li)$/.test(t.tag) && t.fs <= 22 && t.lines >= 2 && t.lh && (t.lh / t.fs < (t.cjk ? 1.5 : 1.3) || t.lh / t.fs > (t.cjk ? 2.2 : 2.05)));
      if (tightLoose.length) add({ rule: 'T6 body-line-height', cat: CAT.type, sev: 'Minor', vp, evidence: `${tightLoose.length} paragraph(s) with line-height outside 1.3–2.0.`, where: dedupe(tightLoose.map(t => `\`${t.sel}\` ${(t.lh / t.fs).toFixed(2)}`)).slice(0, 4), fix: 'Body copy: `line-height: 1.5–1.7`. Headings: 1.05–1.25.' });
      const looseHeads = T.filter(t => t.heading && t.fs >= 32 && ((t.lh === null && t.lines >= 2) || (t.lh && t.lh / t.fs > 1.35)) && t.tag !== 'h1');
      if (looseHeads.length) add({ rule: 'T5 heading-line-height-unset', cat: CAT.type, sev: 'Minor', vp, evidence: `${looseHeads.length} multi-line heading(s) with default/loose line-height.`, where: dedupe(looseHeads.map(t => `\`${t.sel}\``)).slice(0, 4), fix: 'Headings: `line-height: 1.1–1.2`.' });
      const wideMeasure = T.filter(t => /^(p|li|blockquote|dd)$/.test(t.tag) && t.lines >= 2 && t.chars / t.lines > (t.cjk ? 45 : 90));
      if (wideMeasure.length) add({ rule: 'T7 lines-too-long', cat: CAT.type, sev: wideMeasure.some(t => t.chars / t.lines > (t.cjk ? 55 : 110)) ? 'Major' : 'Minor', vp, evidence: `${wideMeasure.length} paragraph(s) run ~${Math.round(Math.max(...wideMeasure.map(t => t.chars / t.lines)))} characters per line (comfortable: 45–75; Chinese/Japanese 30–40).`, where: dedupe(wideMeasure.map(t => `\`${t.sel}\` "${t.text}"`)).slice(0, 4), fix: 'Cap reading width: `max-width: 65ch` on paragraphs (keep the container wide, narrow the text).' });
      if (m.sys.sizes.length > 10) add({ rule: 'T8 no-type-scale', cat: CAT.type, sev: 'Minor', vp, evidence: `${m.sys.sizes.length} different font sizes: ${m.sys.sizes.join(', ')}px.`, fix: 'Pick a scale of 6–8 steps (e.g. 13/15/17/20/25/32/44/60) and map every text style to it.' });
      if (m.sys.weights.length > 4) add({ rule: 'T9 too-many-weights', cat: CAT.type, sev: 'Minor', vp, evidence: `${m.sys.weights.length} font weights: ${m.sys.weights.join(', ')}.`, fix: 'Use 2–3 weights (e.g. 400 / 600 / 800).' });
    }

    // --- colour & contrast
    const low = T.filter(t => t.ratio < t.need && !t.aria && !t.logo && !t.mock && !t.overMedia);
    if (low.length) {
      const groups = new Map();
      for (const t of low) { const k = t.fg + '/' + t.bg; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(t); }
      const items = [...groups.values()].map(g => ({ g, worst: Math.min(...g.map(t => t.ratio)), need: Math.max(...g.map(t => t.need)), key: g.some(t => t.heading || t.interactive || t.inNav) }));
      items.sort((a, b) => a.worst - b.worst);
      const sevOf = it => { if (it.g.every(t => t.grad && t.ratioAvg >= t.need)) return 'Minor'; return (it.worst < 2 && it.key) ? 'Blocker' : (it.worst < 3 || (it.key && it.worst < it.need)) ? 'Major' : 'Minor'; };
      for (const s of ['Blocker', 'Major', 'Minor']) {
        const its = items.filter(it => sevOf(it) === s);
        if (!its.length) continue;
        add({ rule: 'C1 low-contrast-text', cat: CAT.color, sev: s, vp,
          evidence: `${its.reduce((n, it) => n + it.g.length, 0)} text element(s) below WCAG contrast (needs 4.5:1, or 3:1 for large text).`,
          where: its.slice(0, 10).map(it => `${it.g[0].fg} on ${it.g[0].bg} = ${it.worst}:1 → ${suggestFix(it.g[0].fg, it.g[0].bg, it.need)} — e.g. \`${it.g[0].sel}\` "${it.g[0].text}"${it.g.length > 1 ? ` (+${it.g.length - 1} more)` : ''}${it.g[0].clipText ? ' [gradient text]' : ''}`),
          fix: 'Change the text colour (or the background) to the suggested value. Light text on a light gradient is never fine: darken the panel or switch the text to the dark ink colour. Grey supporting text should be ~#555–#6b6b6b on white, not #999+.' });
      }
    }
    const overMedia = m.texts.filter(t => t.overMedia && !t.aria && !t.mock).map(t => ({ sel: t.sel, text: t.text }));
    if (overMedia.length && !m.textOverImage.length) m.textOverImage = overMedia.slice(0, 6);
    if (m.textOverImage.length) add({ rule: 'C2 text-over-image', cat: CAT.color, sev: 'Minor', vp, evidence: 'Text sits on a background image; contrast cannot be guaranteed.', where: m.textOverImage.map(t => `\`${t.sel}\` "${t.text}"`), fix: 'Add a solid or gradient scrim behind the text (e.g. `background: linear-gradient(rgba(0,0,0,.55), rgba(0,0,0,.55)), url(...)`) or move the text off the image.' });

    // --- interaction
    if (!isM) {
      if (m.focusKill.length && !m.focusVisible.length) add({ rule: 'I1 focus-removed', cat: CAT.interact, sev: 'Major', vp, evidence: `Focus outlines are removed (${m.focusKill.slice(0, 3).join(', ')}) and nothing replaces them. Keyboard users can't see where they are.`, fix: 'Delete the `outline: none` rule, or add `:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }`.' });
      if (m.fakeAfford.length) add({ rule: 'I2 fake-affordance', cat: CAT.interact, sev: m.fakeAfford.some(f => f.moves) ? 'Major' : 'Minor', vp, evidence: 'Things that are not clickable act clickable (hand cursor or hover lift). Designers flag "hover effects on things that are not actually clickable".', where: m.fakeAfford.slice(0, 5).map(f => `\`${f.sel}\` "${f.text}"${f.pointer ? ' cursor:pointer' : ''}${f.moves ? ' hover-lift' : ''}`), fix: 'Either make the whole card a real link (wrap it in `<a href>`), or remove `cursor: pointer` and the `:hover` transform/shadow.' });
      if (m.buttonsNoHover.length) add({ rule: 'I3 no-hover-state', cat: CAT.interact, sev: 'Minor', vp, evidence: `${m.buttonsNoHover.length} button(s) have no hover style.`, where: dedupe(m.buttonsNoHover.map(b => `\`${b.sel}\` "${b.text}"`)).slice(0, 6), fix: 'Give every button a hover and active state (darken background 6–10%, or underline links) and a `:focus-visible` ring.' });
      if (m.deadCount) add({ rule: 'I4 dead-links', cat: CAT.interact, sev: m.fakeAfford.some(f => f.moves) || m.deadCount >= 3 && !m.framework ? 'Major' : 'Minor', vp, evidence: `${m.deadCount} link(s) have no href: unless a script handles them they do nothing, and keyboard users can't reach them.`, where: dedupeCount(m.deadLinks.map(d => `\`${d.sel}\` "${d.text}"`)).slice(0, 5), fix: 'Give each link a real destination (e.g. `#pricing`), turn it into a `<button>` if it triggers something, or remove it.' });
      if (m.summaries) add({ rule: 'I5 accordion-no-indicator', cat: CAT.interact, sev: 'Minor', vp, evidence: `${m.summaries} <summary> element(s) have their marker removed and no replacement icon, so it is unclear they open.`, fix: 'Add a + / chevron that rotates on `[open]`, e.g. `summary::after{content:"+";float:right} details[open] summary::after{content:"–"}`.' });
    }
    if (isM && m.nav && (m.nav.wrapped.length || m.nav.offscreen.length || m.nav.h > m.vp.h * 0.2)) add({ rule: 'I6 nav-not-mobile', cat: CAT.interact, sev: 'Major', vp,
      evidence: `The navigation doesn't adapt to the phone: ${[m.nav.wrapped.length ? `links wrap (${m.nav.wrapped.join(', ')})` : '', m.nav.offscreen.length ? `items pushed off-screen (${m.nav.offscreen.join(', ')})` : '', m.nav.h > m.vp.h * 0.2 ? `nav is ${m.nav.h}px tall` : ''].filter(Boolean).join('; ')}.`,
      fix: 'Under ~768px hide the text links and keep logo + one primary button (or a menu button that opens the links). Nav height ≤ 64px.' });
    if (isM && m.smallTargetCount > 2) add({ rule: 'I7 small-tap-targets', cat: CAT.interact, sev: 'Minor', vp, evidence: `${m.smallTargetCount} buttons/links are smaller than 44×44px on the phone.`, where: m.smallTargets.slice(0, 5).map(s => `\`${s.sel}\` "${s.text}" ${s.w}×${s.h}`), fix: 'Pad interactive elements to at least 44px tall (`min-height: 44px; display: inline-flex; align-items: center`).' });
  }

  // --- page-level (desktop data) : generic / AI tells, copy, polish
  const m = D.data; const vp = `desktop ${m.vp.w}px`;
  const t = m.tells;
  const tell = (rule, sev, evidence, where, fix) => add({ rule, cat: CAT.generic, sev, vp, evidence, where, fix, tell: true });
  if (t.eyebrows.hit >= 2 && t.eyebrows.hit / Math.max(1, t.eyebrows.of) >= 0.4) tell('G1 eyebrow-labels', t.eyebrows.hit / t.eyebrows.of >= 0.6 ? 'Major' : 'Minor', `${t.eyebrows.hit} of ${t.eyebrows.of} section headings have a small all-caps letter-spaced label above them. In Contra's training set 93% of AI pages do this on half their sections vs 11% of human pages.`, t.eyebrows.examples.map(e => `"${e}"`), 'Delete the labels. If a section needs a category, put it in the heading itself or use it once, not as a pattern. Let size, weight and space make the hierarchy.');
  if (t.numbered.length >= 2) tell('G2 numbered-sections', 'Major', `Sections are numbered (${t.numbered.slice(0, 4).join(' / ')}). No human-designed page in Contra's set does this.`, [], 'Remove the 01/02/03 indices. Number things only when order matters to the reader (steps in a process).');
  if (t.accentWord.length) tell('G3 accent-word-in-headline', 'Major', `A headline switches style for one word (${t.accentWord.slice(0, 3).map(a => `"${a.word}" in "${a.h}"`).join('; ')}). Designers: "no AI patterns like italicized type in the title, blue highlighted spans".`, [], 'Set the whole headline in one style. If emphasis is needed, earn it with word choice or with size/weight of the entire line.');
  if (t.glow.length) tell('G4 glow-blobs', 'Minor', 'Blurred colour blobs glow behind the hero — the stock "AI landing page" backdrop.', t.glow.map(s => `\`${s}\``), 'Remove them. Use a real image, a flat brand colour field, or a texture/illustration that relates to the subject.');
  if (t.arrows.hit >= 3 && t.arrows.hit / Math.max(1, t.arrows.of) >= 0.5) tell('G5 arrows-everywhere', 'Minor', `${t.arrows.hit} of ${t.arrows.of} buttons/links end with an arrow (${t.arrows.examples.slice(0, 3).join(' · ')}). Arrow habits identify the model that made the page.`, [], 'Keep an arrow only where it means "go somewhere else" (e.g. an external link). Plain verbs on buttons.');
  if (t.cards.of >= 3 && t.cards.hit / t.cards.of >= 0.6) tell('G6 everything-in-cards', 'Major', `${t.cards.hit} of ${t.cards.of} content sections put their content in bordered/filled boxes.`, [], 'Keep cards only for things that are genuinely separate objects (pricing plans, products). Group the rest with spacing, alignment, rules and typography: lists, two-column text, a table, a timeline.');
  if (m.copy.slogans.length >= 2) tell('G7 slogan-headings', 'Minor', `Headings written as short parallel slogans: ${m.copy.slogans.slice(0, 3).map(s => `"${s}"`).join(', ')}.`, [], 'Write headings that say something specific about this product (what it does, for whom, the proof). One slogan per page is plenty.');
  if (m.copy.emDash >= 3) tell('G8 em-dashes', 'Minor', `${m.copy.emDash} em dashes (—) in the copy; designers called them "a dead giveaway for AI writing".`, [], 'Rewrite those sentences with full stops, commas or colons.');
  if (t.indigo.count >= 3) tell('G9 default-indigo-violet', 'Minor', `Indigo/violet accents used ${t.indigo.count}× (${t.indigo.colors.join(', ')}) — the "unofficial flag of AI-generated interfaces". Keep it only if the brand truly calls for it.`, [], 'Derive the accent from the brand\'s own world (its product, materials, place, era) and test it for contrast. One accent, used sparingly.');
  if (t.gradientText.length) tell('G10 gradient-text', 'Minor', `Gradient-filled text: ${t.gradientText.slice(0, 3).map(s => `"${s}"`).join(', ')}.`, [], 'Use a solid ink colour for text.');
  if (t.iconTiles >= 3 || t.emojiIcons.length >= 2) tell('G11 icon-tiles', 'Minor', `${t.iconTiles >= 3 ? `${t.iconTiles} small tinted squares holding an icon, repeated across cards` : ''}${t.emojiIcons.length >= 2 ? `${t.iconTiles >= 3 ? '; ' : ''}emoji used as icons (${t.emojiIcons.slice(0, 5).join(' ')})` : ''}.`, [], 'Replace with one consistent line-icon set drawn in SVG at the same stroke weight, or drop icons and let a specific visual or a number carry the item.');
  if (t.centered.of >= 4 && t.centered.hit / t.centered.of >= 0.8) tell('G12 everything-centred', 'Minor', `${t.centered.hit} of ${t.centered.of} section headings are centred.`, [], 'Left-align most sections to a shared edge; centre only short statements (hero or final call to action).');
  if (t.placeholderVisual.length) tell('G13 placeholder-visual', 'Major', 'A large "visual" is just empty tinted boxes/bars: it reads as a placeholder, not a product.', t.placeholderVisual.map(s => `\`${s}\``), 'Draw the real thing with HTML/SVG and real content: actual names, times, numbers, labels from the product (e.g. a real schedule with real shifts). Specific beats decorative.');
  if (m.copy.fakeProof.length >= 2 || t.statsStrip) tell('G14 generic-social-proof', m.copy.fakeProof.length >= 2 ? 'Major' : 'Minor', m.copy.fakeProof.length ? `Vague, unverifiable proof: ${m.copy.fakeProof.slice(0, 4).map(s => `"${s.replace(/\s+/g, ' ')}"`).join(', ')}${t.statsStrip ? `; ${t.statsStrip} row(s) of big numbers` : ''}.` : `${t.statsStrip} row(s) of big headline numbers. Keep them only if they are real and come from the brief.`, [], 'Use only proof the brief provides (real names, real numbers, real quotes with specifics). If there is none, cut the section or replace it with a concrete demonstration of how the product works.');
  if (m.copy.buzz.length >= 3) tell('G15 buzzwords', m.copy.buzz.length >= 5 ? 'Major' : 'Minor', `Marketing filler words: ${m.copy.buzz.slice(0, 10).join(', ')}.`, [], 'Replace each with the concrete fact it stands for: what the user does, what changes, by how much, how it works.');
  if (t.tilted.length >= 2) tell('G16 tilted-cards', 'Minor', 'Cards/phones/stickers set at an angle.', t.tilted.slice(0, 4).map(s => `\`${s}\``), 'Straighten them unless the tilt carries meaning for this brand.');
  if (t.glass.length >= 2) tell('G17 glassmorphism', 'Minor', 'Frosted-glass panels (backdrop-filter blur).', t.glass.slice(0, 4).map(s => `\`${s}\``), 'Use solid surfaces.');
  if (t.specDressing >= 6) tell('G18 spec-sheet-dressing', 'Minor', `${t.specDressing} tiny mono/all-caps status labels dressing up ordinary sections as technical readouts.`, [], 'Keep labels that carry real information; delete the decoration.');
  if (t.sidebar) tell('G19 sidebar-card-grid', 'Minor', 'Left sidebar + grid of rounded stat cards: the default "product slop" dashboard layout.', [], 'Design from the user\'s main task: what do they need to see first? Use tables, lists and one focal chart instead of a grid of equal cards.');

  const pm = presetMatch(m.palette);
  if (pm) tell('G20 preset-palette-unchanged', 'Major', `The page's background ${m.palette.bg}, text ${m.palette.ink}${pm.accent ? ` and accent ${pm.accent}` : ''} are the "${pm.name}" palette from directions.md, unchanged. Every model that picks this direction for a similar brief will hand back the same look.`, [],
    'Make the departures the spec asks for: move the accent toward your brand-world object (a visible change, then re-check contrast), and/or pick palette B or C of the direction, then adjust it. If the brief or the client fixes these exact colours, say so and ignore this finding.');

  // copy & content
  const dates = dateConflicts(m.copy.text);
  if (dates.length) add({ rule: 'D1 date-weekday-mismatch', cat: CAT.copy, sev: 'Major', vp,
    evidence: `Dates disagree with their weekdays elsewhere on the page: ${dates.slice(0, 4).map(d => `"${d.bad.text}" vs "${d.ref.text}"`).join('; ')}.`,
    where: dates.slice(0, 4).map(d => `"${d.bad.ctx}"`),
    fix: 'Pick one calendar and make every date agree with it (same month: if 24 is a Monday, 28 is a Friday). Check totals and repeated figures at the same time.' });
  if (m.copy.placeholder.length) add({ rule: 'P1 placeholder-text', cat: CAT.copy, sev: 'Blocker', vp, evidence: `Placeholder text left in: ${m.copy.placeholder.map(s => `"${s}"`).join(', ')}.`, fix: 'Write the real copy.' });
  if (m.copy.dupHeadings.filter(h => h.split(/\s+/).length >= 3).length) add({ rule: 'P2 duplicate-headings', cat: CAT.copy, sev: 'Minor', vp, evidence: `Repeated headings: ${m.copy.dupHeadings.map(s => `"${s}"`).join(', ')}.`, fix: 'Merge or delete the duplicated section.' });
  const walls = m.sections.filter(s => s.words >= 160 && s.media === 0);
  if (walls.length) add({ rule: 'P3 text-wall', cat: CAT.copy, sev: 'Minor', vp, evidence: `${walls.map(s => `${s.label}: ${s.words} words, no visual`).join('; ')}. Designers: "a lot of reading rather than a landing page".`, fix: 'Cut to the 2–3 sentences that matter, and show the rest (diagram, real screenshot drawn in HTML, a short list with numbers).' });
  const screens = m.scrollH / m.vp.h;
  if (m.copy.words > 1600 || (screens > 14 && m.copy.words > 900)) add({ rule: 'P4 page-too-long', cat: CAT.copy, sev: 'Minor', vp, evidence: `The page is ${screens.toFixed(1)} screens long with ~${m.copy.words} words.`, fix: 'Remove sections that repeat earlier points; one idea per section.' });

  // polish & consistency
  if (m.sys.radii.length > 4) add({ rule: 'K1 too-many-radii', cat: CAT.polish, sev: 'Minor', vp, evidence: `${m.sys.radii.length} different corner radii: ${m.sys.radii.join(', ')}px.`, fix: 'Use 2–3 radius tokens (e.g. 4 / 10 / 999) and apply them by component type.' });
  if (m.sys.btnSigs.length > 3) add({ rule: 'K2 too-many-button-styles', cat: CAT.polish, sev: m.sys.btnSigs.length >= 5 ? 'Major' : 'Minor', vp, evidence: `${m.sys.btnSigs.length} different button treatments for ${m.sys.btnCount} buttons.`, fix: 'Define exactly three: primary (filled), secondary (outline or tonal), tertiary (text link). Same action = same style everywhere.' });
  if (m.sys.shadows > 4) add({ rule: 'K3 too-many-shadows', cat: CAT.polish, sev: 'Minor', vp, evidence: `${m.sys.shadows} different box-shadows.`, fix: 'Two shadow tokens at most (resting, raised), or none.' });
  if (m.borderColors.length > 3) add({ rule: 'K5 inconsistent-borders', cat: CAT.polish, sev: 'Minor', vp, evidence: `Boxes use ${m.borderColors.length} different border colours: ${m.borderColors.slice(0, 6).join(', ')}.`, fix: 'One border/hairline colour token (plus an emphasis variant if needed).' });
  const pushed = m.sections.filter(s => s.band && !s.empty && s.cTop - s.rect.y < 24 && s.rect.h > 120);
  if (pushed.length) add({ rule: 'L11 content-against-edge', cat: CAT.layout, sev: 'Minor', vp, evidence: `Content touches the top edge of its panel: ${pushed.map(s => `${s.label} (${Math.round(s.cTop - s.rect.y)}px)`).join(', ')}.`, fix: 'Give coloured panels the same inner padding as other sections.' });
  const sp = m.sys.spacing; const off4 = sp.filter(v => v % 4 !== 0).length / Math.max(1, sp.length); const distinct = new Set(sp).size;
  if (sp.length > 30 && (off4 > 0.3 || distinct > 22)) add({ rule: 'K4 spacing-not-on-scale', cat: CAT.polish, sev: 'Minor', vp, evidence: `${distinct} different spacing values; ${Math.round(off4 * 100)}% are off a 4px grid.`, fix: 'Use a spacing scale (4, 8, 12, 16, 24, 32, 48, 64, 96, 128) through CSS variables.' });

  // accessibility bits
  if (m.noAltCount) add({ rule: 'A1 image-without-alt', cat: CAT.interact, sev: 'Minor', vp, evidence: `${m.noAltCount} image(s) without alt text.`, where: m.noAlt.map(s => `\`${s}\``), fix: 'Add `alt` describing the image (or `alt=""` if decorative).' });

  // de-duplicate same rule across viewports (keep worst)
  const merged = [];
  for (const i of issues) {
    const ex = merged.find(x => x.rule === i.rule && x.sev === i.sev && x.evidence === i.evidence);
    if (ex) { ex.vp += ` + ${i.vp}`; continue; }
    merged.push(i);
  }
  merged.sort((a, b) => SEV_ORDER[a.sev] - SEV_ORDER[b.sev] || (b.tell ? 1 : 0) - (a.tell ? 1 : 0) || a.rule.localeCompare(b.rule));
  merged.forEach((x, n) => { x.id = `#${n + 1}`; });
  return merged;
}

function dedupe(a) { return [...new Set(a)]; }

// Palettes published in references/directions.md (bg, ink, accent). Used by G20.
const PRESETS = [
  ['1A Editorial · University press', '#f6f3ec', '#1b1a17', '#8f2d1f'], ['1B Editorial · Newsprint and blue pencil', '#f2f1ee', '#161616', '#1d4e89'], ['1C Editorial · Gallery catalogue', '#151413', '#efe9df', '#d9a05b'],
  ['2A Swiss · Signal red', '#ffffff', '#0f0f0f', '#d7261e'], ['2B Swiss · Transit yellow', '#f7f6f2', '#111111', '#ffcc00'], ['2C Swiss · Blueprint', '#eef2f6', '#0e1a2b', '#0b5cad'],
  ['3A Warm Craft · Butcher paper and brick', '#f4eee3', '#231f1a', '#a63a24'], ['3B Warm Craft · Enamel sign', '#f3efe4', '#1b2433', '#1d6a4e'], ['3C Warm Craft · Chalkboard and mustard', '#23282a', '#f2eee6', '#e3b23c'],
  ['4A Technical · Terminal', '#0f1311', '#e6ebe8', '#63d69a'], ['4B Technical · Lab notebook', '#f6f7f5', '#101412', '#1f7a4c'], ['4C Technical · Amber phosphor', '#120f0a', '#f3e9d2', '#ffb000'],
  ['5A Brutalist Zine · Orange on newsprint', '#f1efe9', '#000000', '#ff4d00'], ['5B Brutalist Zine · Riso pink', '#fdf6f2', '#121212', '#ff48b0'], ['5C Brutalist Zine · Acid on black', '#0b0b0b', '#f4f4f0', '#d4ff00'],
  ['6A Calm Care · Clinic green', '#f5f4ef', '#1e2a26', '#2e6b57'], ['6B Calm Care · Linen and clay', '#f7f2ec', '#2a211c', '#9c4f35'], ['6C Calm Care · Sea and sand', '#f2f5f5', '#15292e', '#1f6f7a'],
  ['7A Luxury Minimal · Gallery wall', '#f4f1ec', '#141312', null], ['7B Luxury Minimal · Night', '#0e0e0d', '#efece6', null], ['7C Luxury Minimal · Bone and oxblood', '#efe9df', '#191614', '#5b1a1f'],
  ['8A Playful Bold · Primary blocks', '#fff6e5', '#1c1b22', '#1a5fe0'], ['8B Playful Bold · Sherbet', '#fff1f4', '#22152a', '#b3174f'], ['8C Playful Bold · Forest camp', '#f4f1e4', '#1d2418', '#2f6b2b'],
  ['9A Cinematic Dark · Ember', '#0c0b0d', '#f1ede6', '#e2582c'], ['9B Cinematic Dark · Night harbour teal', '#071012', '#e9f4f2', '#2fd1c5'], ['9C Cinematic Dark · Desert dusk', '#140d0b', '#f6e7d8', '#f08a4b'],
  ['10A Product UI · Teal', '#f7f7f5', '#17181a', '#0e7c66'], ['10B Product UI · Graphite and amber', '#121315', '#ececee', '#f0a030'], ['10C Product UI · Paper and ink blue', '#fafaf8', '#1a1d21', '#1d5fbf'],
];
function hexToLab(h) {
  const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const X = (c[0] * 0.4124 + c[1] * 0.3576 + c[2] * 0.1805) / 0.95047, Y = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, Z = (c[0] * 0.0193 + c[1] * 0.1192 + c[2] * 0.9505) / 1.08883;
  const g = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  return [116 * g(Y) - 16, 500 * (g(X) - g(Y)), 200 * (g(Y) - g(Z))];
}
const deltaE = (a, b) => { const p = hexToLab(a), q = hexToLab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
function presetMatch(pal) {
  if (!pal || !pal.bg || !pal.ink) return null;
  for (const [name, bg, ink, accent] of PRESETS) {
    if (deltaE(pal.bg, bg) >= 5 || deltaE(pal.ink, ink) >= 5) continue;
    const used = (pal.accents && pal.accents.length ? pal.accents : (pal.accent ? [pal.accent] : []));
    if (accent && used.some(c => deltaE(c, accent) < 8)) return { name, bg, ink, accent };
    if (!accent && !used.length) return { name, bg, ink, accent: null };
  }
  return null;
}

// Dates that disagree with their weekday inside the same page (e.g. "Mon 24 to Sun 30 Nov" and "Sat 28 Nov").
function dateConflicts(text) {
  const WD = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
  const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const W = '(Mon(?:day)?|Tue(?:s(?:day)?)?|Wed(?:nesday)?|Thu(?:r(?:s(?:day)?)?)?|Fri(?:day)?|Sat(?:urday)?|Sun(?:day)?|MON|TUE|WED|THU|FRI|SAT|SUN)';
  const M = '(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?|JAN|FEB|MAR|APR|MAY|JUNE?|JULY?|AUG|SEPT?|OCT|NOV|DEC)';
  const tupleRe = new RegExp('\\b' + W + '\\.?,?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?![:.]\\d)(?:\\s+(?:of\\s+)?' + M + '\\b)?', 'g');
  const monthRe = new RegExp('\\b' + M + '\\b', 'g');
  const found = [];
  for (const line of String(text).split(/\n+/)) {
    const months = [...new Set([...line.matchAll(monthRe)].map(m => m[1].slice(0, 3).toLowerCase()))];
    for (const m of line.matchAll(tupleRe)) {
      const day = +m[2]; if (day < 1 || day > 31) continue;
      const mon = (m[3] ? m[3].slice(0, 3).toLowerCase() : (months.length === 1 ? months[0] : null));
      if (!mon || !MON.includes(mon)) continue;
      found.push({ wd: WD[m[1].slice(0, 3).toLowerCase()], day, mon, text: m[0].trim(), ctx: line.trim().slice(0, 70) });
    }
  }
  const out = [];
  const byMonth = {};
  for (const x of found) (byMonth[x.mon] = byMonth[x.mon] || []).push(x);
  for (const list of Object.values(byMonth)) {
    const groups = new Map();
    for (const x of list) { const o = (((x.wd - x.day) % 7) + 7) % 7; if (!groups.has(o)) groups.set(o, []); groups.get(o).push(x); }
    if (groups.size < 2) continue;
    const sorted = [...groups.values()].sort((a, b) => b.length - a.length);
    for (const g of sorted.slice(1)) for (const x of g) out.push({ bad: x, ref: sorted[0][0] });
  }
  return out;
}
function dedupeCount(a) { const m = new Map(); for (const x of a) m.set(x, (m.get(x) || 0) + 1); return [...m].map(([x, n]) => n > 1 ? `${x} ×${n}` : x); }

const TELL_WEIGHT = { G1: 12, G2: 10, G3: 9, G4: 6, G5: 5, G6: 10, G7: 6, G8: 5, G9: 7, G10: 4, G11: 5, G12: 4, G13: 9, G14: 8, G15: 7, G16: 3, G17: 3, G18: 3, G19: 4, G20: 8 };
function scores(issues) {
  const n = s => issues.filter(i => i.sev === s && !i.tell).length;
  const counts = { Blocker: issues.filter(i => i.sev === 'Blocker').length, Major: issues.filter(i => i.sev === 'Major').length, Minor: issues.filter(i => i.sev === 'Minor').length };
  const penalty = n('Blocker') * 10 + n('Major') * 4 + n('Minor') * 1;
  const craft = Math.round(100 * Math.exp(-penalty / 60));
  const total = Object.values(TELL_WEIGHT).reduce((a, b) => a + b, 0);
  const hit = issues.filter(i => i.tell).reduce((a, i) => a + (TELL_WEIGHT[i.rule.split(' ')[0]] || 3), 0);
  const aiLook = Math.round(100 * hit / total);
  const gate = counts.Blocker === 0 && counts.Major === 0 && aiLook <= 15;
  return { craft, aiLook, counts, gate };
}

// -------------------------------------------------------- brief hints ----
function briefHints(briefText, pageText) {
  const lines = briefText.split(/\r?\n/).map(l => l.trim()).filter(l => /^([-*•]|\d+[.)])\s+/.test(l)).map(l => l.replace(/^([-*•]|\d+[.)])\s+/, '').replace(/\*\*/g, ''));
  const stop = new Set('a an the and or of to in on for with by from is are be it its this that your you our we as at not no but into per one two three what how who all any each more most less than then so very just can will should must'.split(' '));
  const page = pageText.toLowerCase();
  return lines.slice(0, 30).map(l => {
    const words = (l.toLowerCase().match(/[a-z0-9£$€%'-]{3,}/g) || []).filter(w => !stop.has(w));
    const found = words.filter(w => page.includes(w.replace(/s$/, '')));
    const cov = words.length ? found.length / words.length : 1;
    return { req: l, cov: Math.round(cov * 100), missing: words.filter(w => !found.includes(w)).slice(0, 6) };
  });
}

// ------------------------------------------------------------- report ----
function writeReport(outDir, target, issues, sc, runs, hints, shots) {
  const L = [];
  const icon = { Blocker: '🟥', Major: '🟧', Minor: '🟨' };
  L.push(`# Taste audit — ${path.basename(target)}`);
  L.push('');
  L.push(`slop-slayer ${VERSION} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · viewports: ${runs.map(r => `${r.data.vp.w}×${r.data.vp.h}${r.mobile ? ' (phone)' : ''}`).join(', ')}`);
  L.push('');
  L.push('| Craft score | AI-look score | Blockers | Majors | Minors | Gate |');
  L.push('|---|---|---|---|---|---|');
  L.push(`| **${sc.craft}**/100 (higher is better) | **${sc.aiLook}**/100 (lower is better) | ${sc.counts.Blocker} | ${sc.counts.Major} | ${sc.counts.Minor} | ${sc.gate ? '✅ PASS' : '❌ FAIL'} |`);
  L.push('');
  L.push('Gate = 0 Blockers, 0 Majors, AI-look ≤ 15. Severity: **Blocker** = can\'t be shown to a client while this remains · **Major** = needs rework before showing · **Minor** = polish.');
  L.push('');
  const block = (title, list) => {
    if (!list.length) return;
    L.push(`## ${title}`); L.push('');
    for (const i of list) {
      L.push(`### ${icon[i.sev]} ${i.id} [${i.sev}] ${i.rule} — ${i.cat}`);
      L.push(`*${i.vp}*`);
      L.push('');
      L.push(`**Evidence:** ${i.evidence}`);
      if (i.where && i.where.length) { L.push(''); L.push('**Where:**'); for (const w of i.where) L.push(`- ${w}`); }
      L.push(''); L.push(`**Fix:** ${i.fix}`); L.push('');
    }
  };
  block('Fix first: Blockers and Majors', issues.filter(i => i.sev !== 'Minor' && !i.tell));
  block('AI tells (what makes it look machine-made)', issues.filter(i => i.tell));
  block('Polish: Minors', issues.filter(i => i.sev === 'Minor' && !i.tell));
  if (hints) {
    L.push('## Brief coverage hints (keyword match — verify by reading)'); L.push('');
    L.push('| Requirement | Words found | Possibly missing |'); L.push('|---|---|---|');
    for (const h of hints) L.push(`| ${h.req.replace(/\|/g, '/')} | ${h.cov}% | ${h.missing.join(', ')} |`);
    L.push('');
  }
  L.push('## Check by hand (the script cannot judge these)'); L.push('');
  L.push('Answer each with yes/no and a one-line reason. A "no" is a Major issue.');
  L.push('');
  L.push('1. **Brief:** is every requirement in the brief visibly answered on the page, and nothing contradicts it (prices, plans, claims)?');
  L.push('2. **Subject:** does the main visual show this product/subject with real content (names, numbers, states), not abstract shapes?');
  L.push('3. **Swap test:** if you replace the brand name with a competitor\'s, does the page still work? If yes, it is generic: apply a direction from `references/directions.md` and add one signature element from the brand\'s world.');
  L.push('4. **Voice:** read the hero and two headings aloud. Do they sound like the brand in the brief, using words the audience uses? Any sentence a competitor could also say?');
  L.push('5. **Proof:** is every testimonial, logo and number real (given in the brief)? If not, remove it.');
  L.push('6. **Focus:** in each screen-height, is there exactly one thing that draws the eye first, and is it the most important thing?');
  L.push('7. **Numbers:** do dates match their weekdays, do totals equal the sum of their parts, does every figure that appears twice agree, and does each metric have context (a target, a comparison or a unit)?');
  L.push('');
  if (shots.length) { L.push('## Screenshots'); L.push(''); for (const s of shots) L.push(`- ${s}`); L.push(''); }
  fs.writeFileSync(path.join(outDir, 'taste-report.md'), L.join('\n'));
}

// --------------------------------------------------------------- main ----
async function main() {
  const target = /^https?:\/\//i.test(args.target) ? args.target : pathToFileURL(path.resolve(args.target)).href;
  if (!/^https?:/i.test(target) && !fs.existsSync(path.resolve(args.target))) { console.error(`slop-slayer: file not found: ${args.target}`); process.exit(2); }
  const exe = findBrowser(args.browser);
  if (!exe) { console.error('slop-slayer: no Chrome / Edge / Chromium found. Install one, or pass --browser <path> (or set CHROME_PATH).'); process.exit(2); }
  const outDir = path.resolve(args.out); fs.mkdirSync(outDir, { recursive: true });

  const { proc, ws, userDir } = await launch(exe);
  const cdp = new CDP(ws); await cdp.open();
  const runs = []; const shots = [];
  try {
    const vps = args.widths.map(w => ({ width: w, height: w < 768 ? 844 : args.height, mobile: w < 768 }));
    for (const vp of vps) {
      const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
      const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
      const s = (mth, p) => cdp.send(mth, p, sessionId);
      await s('Page.enable');
      await s('Emulation.setDeviceMetricsOverride', { width: vp.width, height: vp.height, deviceScaleFactor: 1, mobile: vp.mobile, screenWidth: vp.width, screenHeight: vp.height });
      if (vp.mobile) await s('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      const loaded = cdp.once('Page.loadEventFired', sessionId, 45000);
      await s('Page.navigate', { url: target });
      await loaded.catch(() => {});
      await s('Runtime.evaluate', { expression: SETTLE, awaitPromise: true, returnByValue: true });
      const res = await s('Runtime.evaluate', { expression: `(${measurePage.toString()})(${JSON.stringify({ mobile: vp.mobile, width: vp.width })})`, returnByValue: true, awaitPromise: true });
      if (res.exceptionDetails) throw new Error('measure failed: ' + (res.exceptionDetails.exception?.description || res.exceptionDetails.text));
      runs.push({ mobile: vp.mobile, data: res.result.value });
      if (args.shots) {
        const name = vp.mobile ? 'mobile' : 'desktop';
        const metrics = await s('Page.getLayoutMetrics');
        const H = Math.min(Math.ceil((metrics.cssContentSize || metrics.contentSize).height), 16000);
        const shot = await s('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: vp.width, height: H, scale: 1 } });
        fs.writeFileSync(path.join(outDir, `${name}.png`), Buffer.from(shot.data, 'base64')); shots.push(path.join(outDir, `${name}.png`));
        const fold = await s('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: vp.width, height: vp.height, scale: 1 } });
        fs.writeFileSync(path.join(outDir, `${name}-fold.png`), Buffer.from(fold.data, 'base64')); shots.push(path.join(outDir, `${name}-fold.png`));
      }
      await cdp.send('Target.closeTarget', { targetId });
    }
  } finally {
    cdp.close(); try { proc.kill(); } catch { /* ignore */ }
    setTimeout(() => { try { fs.rmSync(userDir, { recursive: true, force: true }); } catch { /* ignore */ } }, 500);
  }

  const issues = analyse(runs, {});
  const sc = scores(issues);
  const pageText = (runs[0].data.copy.text || '');
  const hints = args.brief && fs.existsSync(args.brief) ? briefHints(fs.readFileSync(args.brief, 'utf8'), pageText) : null;
  writeReport(outDir, args.target, issues, sc, runs, hints, shots);
  const json = { tool: 'slop-slayer', version: VERSION, target: args.target, scores: sc, palette: (runs.find(r => !r.mobile) || runs[0]).data.palette, issues, brief: hints };
  fs.writeFileSync(path.join(outDir, 'taste-report.json'), JSON.stringify(json, null, 2));
  if (args.json) console.log(JSON.stringify(json, null, 2));
  else {
    console.log(`Craft ${sc.craft}/100 · AI-look ${sc.aiLook}/100 · ${sc.counts.Blocker} blocker · ${sc.counts.Major} major · ${sc.counts.Minor} minor · gate ${sc.gate ? 'PASS' : 'FAIL'}`);
    console.log(`Report: ${path.join(outDir, 'taste-report.md')}`);
  }
  process.exitCode = sc.gate ? 0 : 1;
}

main().catch(e => { console.error('slop-slayer: ' + (e && e.message || e)); process.exit(2); });
