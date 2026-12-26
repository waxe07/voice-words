/**
 * What is in the recording: the words with their time, and the loudness inside each. extra - "um", "uh" and long pauses.
 * In Telegram the words and their time come from the recogniser that already works on the phone (ChatInputDictation).
 */
export type Word = { text: string; from: number; to: number; bars: number[]; extra?: boolean };
export const LENGTH = 10.814;
export const WORDS: Word[] = [
  { text: "Hi", from: 0.0, to: 0.452, bars: [0.02, 0.05, 0.52, 0.77, 0.73, 0.35] },
  { text: "Julia.", from: 0.452, to: 1.129, bars: [0.52, 0.9, 0.72, 0.74, 0.74, 0.42, 0.05, 0.02, 0.02] },
  { text: "Um,", from: 1.129, to: 1.698, bars: [0.8, 0.76, 0.72, 0.72, 0.35, 0.29, 0.08], extra: true },
  { text: "···", from: 1.698, to: 1.998, bars: [0.02, 0.02, 0.02, 0.02], extra: true },
  { text: "The", from: 1.998, to: 2.118, bars: [0.81, 0.55, 0.03] },
  { text: "posters", from: 2.118, to: 2.614, bars: [0.79, 0.77, 0.39, 0.44, 0.71, 0.35] },
  { text: "will", from: 2.614, to: 2.79, bars: [0.42, 0.72, 0.28] },
  { text: "be", from: 2.79, to: 3.129, bars: [0.69, 0.56, 0.7, 0.66] },
  { text: "ready", from: 3.129, to: 3.45, bars: [0.38, 0.21, 0.05, 0.02] },
  { text: "on", from: 3.45, to: 3.662, bars: [0.78, 0.79, 0.51] },
  { text: "Thursday.", from: 3.662, to: 4.314, bars: [0.23, 0.95, 0.84, 0.47, 0.59, 0.64, 0.4, 0.12] },
  { text: "···", from: 4.314, to: 4.734, bars: [0.02, 0.02, 0.02, 0.02, 0.02], extra: true },
  { text: "No,", from: 4.734, to: 5.238, bars: [0.68, 0.94, 0.78, 0.72, 0.56, 0.92, 0.73] },
  { text: "wait,", from: 5.238, to: 5.648, bars: [0.35, 0.32, 0.11, 0.03, 0.02] },
  { text: "on", from: 5.648, to: 5.897, bars: [0.81, 0.73, 0.3] },
  { text: "Friday,", from: 5.897, to: 6.598, bars: [0.61, 0.75, 0.7, 0.59, 0.71, 0.52, 0.26, 0.06, 0.02] },
  { text: "by", from: 6.598, to: 6.962, bars: [0.77, 0.92, 0.84, 0.4, 0.33] },
  { text: "six.", from: 6.962, to: 7.465, bars: [0.99, 0.76, 0.1, 0.23, 0.3, 0.34, 0.08] },
  { text: "···", from: 7.465, to: 8.085, bars: [0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02], extra: true },
  { text: "Uh,", from: 8.085, to: 9.111, bars: [0.82, 0.74, 0.62, 0.65, 0.62, 0.43, 0.34, 0.26, 0.07, 0.03, 0.02, 0.02, 0.02], extra: true },
  { text: "I'll", from: 9.111, to: 9.349, bars: [0.68, 0.67, 0.29] },
  { text: "bring", from: 9.349, to: 9.697, bars: [0.84, 0.72, 0.7, 0.68, 0.47] },
  { text: "them", from: 9.697, to: 9.82, bars: [0.31, 0.44, 0.61] },
  { text: "to", from: 9.82, to: 10.009, bars: [0.58, 0.82, 0.59] },
  { text: "your", from: 10.009, to: 10.228, bars: [0.54, 0.57, 0.22] },
  { text: "office.", from: 10.228, to: 10.814, bars: [0.23, 0.35, 0.27, 0.3, 0.04, 0.02, 0.02, 0.02] },
];
