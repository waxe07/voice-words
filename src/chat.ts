export type Person = { name: string; avatar: string; color: string };
export type Message = { who: string; mine: boolean; time: string; minute: number; day: string; text?: string; photo?: string; album?: string[]; voice?: { bars: number[]; length: number } };
/** One line: who (w - waxe, other letters - people), time, then text. @name - photo, @a+b+c - album, the words after it are the caption. */
export const talk = (days: [string, string][]): Message[] => days.flatMap(([day, lines]) => lines.trim().split('\n').map((line) => message(day, line)));
export function message(day: string, line: string): Message {
  const [, who, time, rest] = /^(\S) (\d\d:\d\d) (.+)$/.exec(line.trim())!, [h, m] = time.split(':').map(Number);
  const base = { who, mine: who === 'w', time, minute: h * 60 + m, day }, media = /^@([\w+]+) ?(.*)$/.exec(rest);
  if (!media) return { ...base, text: rest };
  const ids = media[1].split('+');
  return { ...base, ...(ids.length > 1 ? { album: ids } : { photo: ids[0] }), text: media[2] || undefined };
}

export const CHAT: { name: string; avatar: string; status: string; people?: Record<string, Person>; messages: Message[] } = {
  name: 'Julia Berg', avatar: 'julia', status: 'online', messages: talk([
    ['Yesterday', `
      j 18:04 The client signed off on the posters
      w 18:09 Great, they go to print in the morning`],
    ['Today', `
      w 12:15 The printer started, first sheets look good
      j 12:20 Can you send a photo of the first one?
      w 12:31 It's still wet. The colours are right this time
      j 13:52 Hi! The client asks when they get the posters
      j 13:53 And do I have to pick them up?`]]),
};
