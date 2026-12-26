# Voice words: fix a voice message before you send it

A recorded voice message is shown as words, and every word has its own piece of the wave.
Swipe over the wrong ones, and they are cut out of the recording.

[![A recorded voice message as words in a chat](Media/preview.jpg)](Media/demo.mp4)

* [Media/demo.mp4](Media/demo.mp4): the concept (1080×1080, 60 fps, loops)
* [Media/calm.mp4](Media/calm.mp4): the same story with an almost still camera
* [Media/interface.mp4](Media/interface.mp4): a plain screen recording, without the 3D phone

## Why

Everybody makes a slip in a voice message: "on Thursday, no, wait, on Friday". Now you either send it as it is or record all of it again.
Telegram can trim the ends of a recording, but not the middle.

* **Swipe over the words** that should not be there. The rest closes up, and the length gets shorter.
* **Remove pauses** takes out every "um", "uh" and long silence at once.
* **Listen** to what is left, **undo** any step, send.

The voice stays real. Nothing is generated, the recording is only cut.

## Try it

Download [prototype.html](prototype.html) and open it in a browser, on a computer or on a phone. One file, works offline.

Build it yourself (Node 18+):

```sh
npm install
node build.mjs      # dist/voice-words.html
```

## Status

This is a **working standalone prototype** in TypeScript: every gesture and animation in the videos runs from this code.
It is not wired into a Telegram client yet, that would be the next step.

The recording and the time of its words are prepared in `src/words.ts`. The cutting and the sound are live: the prototype plays exactly what is left.

## How it could plug into Telegram iOS

The prototype follows the metrics and behaviour of the official sources (`4334a025cfdf`, 30 Nov 2026).

| Step | What is already there |
|---|---|
| Words with their time | `ChatInputDictation` already recognises speech on the phone and gives the time of every segment |
| Cutting | The recorder can already trim the ends of a recording, this is the same cut in the middle |
| The panel | Stands in the place of the recorded wave above the input field |

**What is open.** Languages: the recogniser on the phone knows only some of them. For the others the wave with pauses can be cut without words.
A cut inside a phrase can be heard if the intonation is very different, the prototype only fades the edges for a few milliseconds.

## Repository

| Path | What |
|---|---|
| `src/draft.ts` | The words with their waves, cutting, undo |
| `src/sound.ts` | Plays only the parts that are left |
| `src/words.ts` | What is in the recording |
| `src/main.ts` | Gestures |
| `src/feed.ts`, `src/screen.ts` | Chat history, title bar, input field |
| `src/motion.ts` | Exact springs, finger velocity, scrolling with inertia |
| `src/glass.ts`, `src/liquid.ts` | The glass of the buttons |
| `src/chat.ts` | The conversation in the prototype |

## Good to know

* No libraries. The render loop sleeps when nothing moves.
* The voice in the recording is synthetic: Kokoro-82M, Apache 2.0. In the app it is your own voice.
* The conversation and the people are made up. The authors of the photos are in [PHOTOS.md](PHOTOS.md).
* The bubble shape is ported from Telegram iOS, the icons and the chat pattern come from its resources, so the code is under
  [GPL-2.0](LICENSE).

Concept and design: [@waxe07](https://t.me/waxe07)
