/**
 * A recorded voice message before it is sent. It is shown as words, and under every word is its own piece of the wave.
 * What is swiped goes out of the recording, and the rest closes up. The voice stays real: nothing is synthesised, only cut.
 */
import { Glass } from './glass';
import { clamp, lerp, part, smooth, Spring } from './motion';
import { el, PANEL } from './screen';
import { WORDS, type Word } from './words';

const X = 14, WIDE = 374, FOOT = 856;               // pt: the card and its lower edge
const PADX = 16, PADY = 13, LINE = 53, BAR = 50, GAP = 7;
const FLOW = { stiffness: 230, damping: 26 };
const RED = [255, 105, 97];
const I = {
  bin: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"><path d="M4.500 6.500h15M9.500 6V4.600c0-.6.500-1.100 1.100-1.100h2.800c.6 0 1.100.500 1.100 1.100V6M6.300 6.500l.8 12.200c.1 1 .900 1.800 1.900 1.800h6c1 0 1.800-.8 1.900-1.800l.8-12.200M10 10.500v6M14 10.500v6"/></svg>',
  play: '<svg width="16" height="18" viewBox="0 0 16 18" fill="#fff"><path d="M2.600 2.200v13.600c0 .9 1 1.500 1.800 1L14.900 10c.7-.5.700-1.500 0-2L4.400 1.200C3.600.7 2.600 1.300 2.600 2.200z"/></svg>',
  pause: '<svg width="16" height="18" viewBox="0 0 16 18" fill="#fff"><rect x="2" y="1.500" width="4.200" height="15" rx="1.600"/><rect x="9.800" y="1.500" width="4.200" height="15" rx="1.600"/></svg>',
  back: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"><path d="M8.500 5L4.500 9l4 4M4.800 9H14a5.500 5.500 0 0 1 0 11h-3.500"/></svg>',
  send: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M10 16.500v-13M4.500 8.700L10 3.300l5.500 5.400"/></svg>',
};

type Cell = { word: Word; node: HTMLElement; wide: number; cell: number; x: Spring; y: Spring; on: Spring; hot: Spring; hop: Spring; line: number; out: number };
type Button = { node: HTMLElement; x: number; w: number };

export class Draft {
  readonly root: HTMLElement;
  readonly cells: Cell[];
  readonly open = new Spring(1, { stiffness: 210, damping: 25 });
  readonly tall = new Spring(0, { stiffness: 210, damping: 26 });
  private shown = new Spring(0, { stiffness: 90, damping: 19 });
  readonly buttons: Record<'bin' | 'play' | 'clean' | 'back' | 'send', Button>;
  private glass: Glass;
  private words: HTMLElement;
  private paper: CanvasRenderingContext2D;
  private sum: HTMLElement;
  private undo = new Spring(0, { stiffness: 300, damping: 24 });
  private clean = new Spring(1, { stiffness: 300, damping: 27 });
  private steps: Cell[][] = [];
  /** Seconds of the edited recording, -1 when it does not play. */
  head = -1;

  constructor(parent: Element) {
    this.root = el('draft', parent);
    this.glass = new Glass(this.root, { ...PANEL, tint: 'rgb(48 48 52 / .78)', blur: 9 });
    this.words = el('words', this.root);
    const canvas = document.createElement('canvas'), dots = Math.min(3, Math.max(2, devicePixelRatio));
    canvas.width = WIDE * dots; canvas.height = 330 * dots; canvas.style.cssText = `width:${WIDE}px;height:330px`;
    this.words.append(canvas);
    this.paper = canvas.getContext('2d')!; this.paper.scale(dots, dots);
    this.cells = WORDS.map((word) => {
      const node = document.createElement('div');
      node.className = 'word'; node.textContent = word.text;
      this.words.append(node);
      const wide = node.offsetWidth, s = (v: number, c: { stiffness: number; damping: number }, unit = 1) => { const q = new Spring(v, c); q.unit = unit; return q; };
      return { word, node, wide, cell: Math.max(wide, word.bars.length * 3.5), x: s(0, FLOW, 40), y: s(0, FLOW, 40), on: s(1, { stiffness: 380, damping: 34 }), hot: s(0, { stiffness: 700, damping: 48 }), hop: s(0, { stiffness: 170, damping: 26 }), line: 0, out: 0 };
    });
    const button = (cls: string, html: string, x: number, w: number): Button => { const node = el(`btn ${cls}`, this.root, html); node.style.width = `${w}px`; return { node, x, w }; };
    this.buttons = { bin: button('', I.bin, 22, 36), play: button('plain', I.play, 62, 36), clean: button('plain wide', '<span>Remove pauses</span>', 104, 132), back: button('plain', I.back, 104, 36), send: button('send', I.send, 344, 36) };
    this.sum = el('sum', this.root);
    this.layout(true);
    this.shown.set(this.length);
  }

  /** Seconds that are left. */
  get length() { return this.cells.reduce((s, c) => s + (c.out ? 0 : c.word.to - c.word.from), 0); }
  get parts(): [number, number][] {
    const list: [number, number][] = [];
    for (const { word: w, out } of this.cells) {
      if (out) continue;
      const last = list[list.length - 1];
      if (last && Math.abs(last[1] - w.from) < 0.002) last[1] = w.to; else list.push([w.from, w.to]);
    }
    return list;
  }
  get extra() { return this.cells.filter((c) => c.word.extra && !c.out).length; }
  get changed() { return this.steps.length > 0; }
  get top() { return FOOT - BAR - PADY - this.tall.value; }

  private layout(now = false) {
    let x = 0, line = 0;
    for (const c of this.cells) {
      if (c.out) continue;
      if (x + c.cell > WIDE - PADX * 2 && x > 0) { x = 0; line++; }
      const y = line * LINE;
      if (now || c.on.value < 0.02) { c.x.set(x); c.y.set(y); } else if (line !== c.line) {
        // To another line a word does not fly across the text: it fades here and comes up there.
        c.hop.set(1); c.hop.to(0); c.x.to(x); c.y.to(y);
      } else { c.x.to(x); c.y.to(y); }
      c.line = line;
      x += c.cell + GAP;
    }
    const tall = (line + 1) * LINE - 4;
    if (now) this.tall.set(tall); else this.tall.to(tall);
    this.undo.to(this.changed ? 1 : 0); this.clean.to(this.extra ? 1 : 0);
    this.shown.to(this.length);
  }

  /** The word at this point of the screen. */
  under(x: number, y: number) {
    const px = x - X - PADX, line = Math.floor((y - this.top - PADY + 4) / LINE), row = this.cells.filter((c) => !c.out && c.line === line);
    if (!row.length || y < this.top) return -1;
    const near = row.reduce((a, c) => Math.abs(c.x.target + c.cell / 2 - px) - c.cell / 2 < Math.abs(a.x.target + a.cell / 2 - px) - a.cell / 2 ? c : a);
    return this.cells.indexOf(near);
  }
  mark(a: number, b: number) { const lo = Math.min(a, b), hi = Math.max(a, b); this.cells.forEach((c, i) => c.hot.to(a >= 0 && i >= lo && i <= hi && !c.out ? 1 : 0)); }
  get marked() { return this.cells.filter((c) => c.hot.target === 1); }
  cut(list: Cell[]) {
    if (!list.length || list.length === this.cells.filter((c) => !c.out).length) { this.mark(-1, -1); return; }
    this.steps.push(list);
    list.forEach((c, i) => { c.out = 1 + i; c.on.to(0); c.hot.to(1); });
    this.layout();
  }
  cutExtra() { this.cut(this.cells.filter((c) => c.word.extra && !c.out)); }
  /** Brings back what was cut last. */
  back() {
    const list = this.steps.pop();
    if (!list) return;
    for (const c of list) { c.out = 0; c.on.value = Math.min(c.on.value, 0.01); c.on.to(1); c.hot.set(0); }
    this.layout();
  }

  get resting() { return this.head < 0 && [this.open, this.tall, this.shown, this.undo, this.clean].every((s) => s.resting) && this.cells.every((c) => c.x.resting && c.y.resting && c.on.resting && c.hot.resting && c.hop.resting); }
  step(dt: number) {
    for (const s of [this.open, this.tall, this.shown, this.undo, this.clean]) s.step(dt);
    for (const c of this.cells) for (const s of [c.x, c.y, c.on, c.hot, c.hop]) s.step(dt);
    if (this.head >= 0) { this.head += dt; if (this.head >= this.length) this.head = -1; }
  }

  draw() {
    const o = clamp(this.open.value, 0, 1.05), full = FOOT - this.top, h = lerp(50, full, o), y = FOOT - h, cx = this.paper;
    this.root.style.visibility = o < 0.004 ? 'hidden' : ''; this.root.style.opacity = String(clamp(o * 2.5));
    this.glass.setShape({ x: X, y, w: WIDE, h, r: 26 });
    this.words.style.transform = `translate(${X + PADX}px,${(y + PADY).toFixed(2)}px)`; this.words.style.opacity = String(smooth(part(o, 0.45, 1)));
    cx.clearRect(0, 0, WIDE, 330);
    let at = 0;
    for (const c of this.cells) {
      const long = c.word.to - c.word.from, a = clamp(c.on.value), hot = clamp(c.hot.value), hop = clamp(c.hop.value), seen = a * (1 - Math.sin(Math.PI * clamp(hop)) * (hop > 0 ? 1 : 0)), size = 0.72 + 0.28 * a;
      // While a word changes the line it is drawn at the old place first and at the new one after.
      const fresh = hop < 0.5, wx = hop > 0 ? (fresh ? c.x.target + 8 * hop * 2 : c.x.value) : c.x.value, wy = (hop > 0 ? (fresh ? c.y.target : c.y.value) : c.y.value) - (1 - a) * 9;
      const said = this.head < 0 ? 1 : c.out ? 0 : clamp((this.head - at) / 0.12 + 0.2), base = c.word.extra ? 150 : 255, rgb = [0, 1, 2].map((i) => Math.round(lerp(i === 2 && c.word.extra ? 158 : base, RED[i], hot)));
      c.node.style.transform = `translate(${wx.toFixed(2)}px,${wy.toFixed(2)}px) scale(${size.toFixed(4)})`;
      c.node.style.opacity = (seen * (0.42 + 0.58 * said)).toFixed(3); c.node.style.color = `rgb(${rgb.join(' ')})`; c.node.style.visibility = seen < 0.004 ? 'hidden' : '';
      if (seen > 0.004) {
        const n = c.word.bars.length, gap = c.cell / n;
        c.word.bars.forEach((v, k) => {
          const tall = Math.max(2.2, v * 17) * a, bx = wx + c.cell / 2 + ((k + 0.5) * gap - c.cell / 2) * size, on = this.head < 0 || (!c.out && at + long * k / n < this.head);
          cx.globalAlpha = seen * (on ? 1 : 0.34);
          cx.fillStyle = hot > 0.02 ? `rgb(${[164, 120, 255].map((q, i) => Math.round(lerp(c.word.extra ? [110, 110, 120][i] : q, RED[i], hot))).join(' ')})` : c.word.extra ? '#6e6e78' : '#a478ff';
          cx.beginPath(); cx.roundRect(bx - 1.1, wy + 37 - tall / 2, 2.2, tall, 1.1); cx.fill();
        });
        if (hot > 0.02) { cx.globalAlpha = seen * hot; cx.fillStyle = '#ff6961'; cx.beginPath(); cx.roundRect(wx - 1, wy + 13.4, (c.wide + 2) * clamp(hot * 1.2), 1.8, 0.9); cx.fill(); }
      }
      if (!c.out) at += long;
    }
    cx.globalAlpha = 1;
    // Buttons
    const by = FOOT - 43, b = this.buttons, u = this.undo.value, k = this.clean.value, show = (n: Button, x: number, a: number) => { n.node.style.transform = `translate(${x.toFixed(2)}px,${by}px) scale(${(0.7 + 0.3 * clamp(a)).toFixed(3)})`; n.node.style.opacity = String(clamp(a) * smooth(part(o, 0.3, 0.9))); n.node.style.visibility = a < 0.01 ? 'hidden' : ''; };
    b.back.x = 104; b.clean.x = 104 + 42 * u;
    show(b.bin, b.bin.x, 1); show(b.play, b.play.x, 1); show(b.back, b.back.x, u); show(b.clean, b.clean.x, k); show(b.send, b.send.x, 1);
    const icon = this.head >= 0 ? 'pause' : 'play';
    if (b.play.node.dataset.icon !== icon) { b.play.node.dataset.icon = icon; b.play.node.innerHTML = I[icon]; }
    const time = Math.round(this.head >= 0 ? this.head : this.shown.value);
    this.sum.textContent = `0:${String(time).padStart(2, '0')}`; this.sum.style.transform = `translate(291px,${by}px)`; this.sum.style.opacity = String(smooth(part(o, 0.3, 0.9)));
  }
  /** The button at this point of the screen. */
  button(x: number, y: number) { return y < FOOT - BAR ? undefined : (Object.keys(this.buttons) as (keyof Draft['buttons'])[]).find((n) => { const b = this.buttons[n]; return b.node.style.visibility !== 'hidden' && x > b.x - 3 && x < b.x + b.w + 3; }); }
}
