/** Plays only the parts of the recording that are left. The parts are glued with fades of a few milliseconds, so there are no clicks. */
import voice from '../assets/voice.mp3';

const FADE = 0.008;
export class Sound {
  private ctx?: AudioContext;
  private data?: Promise<AudioBuffer>;
  private nodes: AudioBufferSourceNode[] = [];

  async play(parts: [number, number][]) {
    this.stop();
    const ctx = this.ctx ??= new AudioContext();
    await ctx.resume();
    const buffer = await (this.data ??= fetch(voice).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)));
    let at = ctx.currentTime + 0.03;
    for (const [from, to] of parts) {
      const source = ctx.createBufferSource(), gain = ctx.createGain(), long = to - from;
      source.buffer = buffer;
      source.connect(gain).connect(ctx.destination);
      gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(1, at + FADE);
      gain.gain.setValueAtTime(1, at + long - FADE); gain.gain.linearRampToValueAtTime(0, at + long);
      source.start(at, from, long);
      this.nodes.push(source);
      at += long;
    }
  }
  stop() { for (const n of this.nodes.splice(0)) try { n.stop(); } catch { /* it has ended already */ } }
}
