/**
 * Telegram for iOS where a recorded voice message can be corrected by its words: swipe a slip of the tongue, and it is gone from the recording.
 */
import { CHAT } from './chat';
import { Draft } from './draft';
import { FLOOR, H, W, type Feed } from './feed';
import { settled } from './glass';
import { ICONS } from './icons';
import { Spring, Tracker } from './motion';
import { backButton, chatScreen, el, title } from './screen';
import { Sound } from './sound';

if (/iPhone|iPad|Macintosh/.test(navigator.userAgent)) document.body.classList.add('apple');
const phone = document.getElementById('phone')!, bare = new URLSearchParams(location.search).has('bare');

let feed: Feed, draft: Draft, field: HTMLElement;
const sound = new Sound(), room = new Spring(0, { stiffness: 210, damping: 26 });      // the history makes room for the card
room.unit = 60;

async function start() {
  await document.fonts.ready;
  let root: HTMLElement;
  ({ feed, field, root } = chatScreen(phone));
  title(phone); backButton(phone);
  el('island', phone); el('clock', phone, '13:54'); el('system', phone, ICONS.system);
  draft = new Draft(root!);
  room.set(space());
  listen(); fit(); wake();
  Object.assign(window, { __settled: settled, __scene: { feed, draft, get running() { return running; } }, __ready: true });
}
const space = () => draft.open.target ? Math.max(0, FLOOR - (856 - 50 - 13 - draft.tall.target) + 5) : 0;

function frame(dt: number) {
  draft.step(dt); feed.step(dt);
  room.to(space()); room.step(dt);
  feed.rise = room.value;
  feed.draw(); draft.draw();
  const closed = 1 - Math.min(1, Math.max(0, draft.open.value));
  field.style.opacity = String(closed); field.style.visibility = closed < 0.004 ? 'hidden' : '';
}
function press(name: string) {
  if (name === 'play') { if (draft.head >= 0) { draft.head = -1; sound.stop(); } else { draft.head = 0; if (!bare) sound.play(draft.parts); } return; }
  draft.head = -1; sound.stop();
  if (name === 'clean') draft.cutExtra();
  if (name === 'back') draft.back();
  if (name === 'bin') draft.open.to(0);
  if (name === 'send') {
    const bars = draft.cells.filter((c) => !c.out).flatMap((c) => c.word.bars);
    feed.append({ who: 'w', mine: true, time: '13:54', minute: 834, day: 'Today', voice: { bars, length: draft.length } });
    draft.open.to(0);
  }
  navigator.vibrate?.(8);
}

// ---------- gestures ----------
type Grab = { kind: 'words' | 'button' | 'scroll' | 'field' | 'idle'; name?: string; from: number; to: number; last: number; track: Tracker };
let grab: Grab | undefined;
const local = (e: PointerEvent): [number, number] => { const b = phone.getBoundingClientRect(), k = b.width / W; return [(e.clientX - b.left) / k, (e.clientY - b.top) / k]; };

function listen() {
  phone.addEventListener('pointerdown', (e) => {
    if (grab) return;
    const [x, y] = local(e), open = draft.open.target === 1;
    phone.setPointerCapture(e.pointerId);
    grab = { kind: 'idle', from: -1, to: -1, last: y, track: new Tracker() };
    const name = open ? draft.button(x, y) : undefined, i = open && !name ? draft.under(x, y) : -1;
    if (name) { grab.kind = 'button'; grab.name = name; } else if (i >= 0) { grab.kind = 'words'; grab.from = grab.to = i; draft.head = -1; sound.stop(); draft.mark(i, i); navigator.vibrate?.(5); } else if (!open && y > 800 && x > 330) grab.kind = 'field';
    else if (y > 112 && y < (open ? draft.top : FLOOR)) { grab.kind = 'scroll'; grab.track.reset(y, performance.now()); feed.scroll.grab(); }
    wake();
  });
  phone.addEventListener('pointermove', (e) => {
    if (!grab) return;
    const [x, y] = local(e);
    if (grab.kind === 'words') { const i = draft.under(x, Math.min(y, 800)); if (i >= 0 && i !== grab.to) { grab.to = i; draft.mark(grab.from, i); navigator.vibrate?.(4); } }
    if (grab.kind === 'scroll') { grab.track.push(y, performance.now()); feed.scroll.drag(grab.last - y); }
    grab.last = y;
    wake();
  });
  const finish = (e: PointerEvent) => {
    if (!grab) return;
    const g = grab, [x, y] = local(e);
    grab = undefined;
    if (g.kind === 'words') { if (e.type === 'pointercancel') draft.mark(-1, -1); else { draft.cut(draft.marked); navigator.vibrate?.(12); } }
    if (g.kind === 'button' && draft.button(x, y) === g.name) press(g.name!);
    if (g.kind === 'scroll') feed.scroll.release(-g.track.velocity(performance.now()));
    if (g.kind === 'field') { while (draft.changed) draft.back(); draft.open.to(1); }      // the microphone brings the same recording once more
    wake();
  };
  phone.addEventListener('pointerup', finish);
  phone.addEventListener('pointercancel', finish);
}

// ---------- the loop runs only while something moves ----------
let running = false, last = 0;
function wake() {
  if (running || !draft) return;
  running = true; last = 0;
  requestAnimationFrame(loop);
}
function loop(now: number) {
  frame(last ? Math.min((now - last) / 1000, 1 / 24) : 1 / 60);
  last = now;
  if (grab || !draft.resting || !feed.resting || !room.resting) requestAnimationFrame(loop); else running = false;
}

/** On a computer - a phone in a frame, on a phone - the whole screen. */
function fit() {
  const w = innerWidth, h = innerHeight, wide = !bare && w > 520, k = bare ? 1 : wide ? Math.min(1.15, (h - 60) / (H + 24)) : Math.min(w / W, h / H);
  document.body.classList.toggle('framed', wide);
  document.body.classList.toggle('film', bare);          // recording without a graphics card: the blur needs a page to the right of the screen
  phone.style.transform = k === 1 ? '' : `scale(${k})`;
  if (bare) phone.style.cssText = 'left:0;top:0;margin:0';
}
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('resize', () => { fit(); wake(); });
start();
