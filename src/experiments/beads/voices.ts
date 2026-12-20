// The four voices the prayer beads can be read aloud in (two women, two men; chosen by the app's owner on 19 Dec 2026).
// Every prayer in prayers.ts was recorded once in each voice with ElevenLabs, then made small: one .m4a per prayer per
// voice (mono speech, about 50 KB each), in the public bucket `app-sounds` under beads/<voice>/<prayer>.m4a. A phone
// only ever fetches the prayers it is asked to read, in the one voice chosen (see speak.ts).
//
// If a prayer's words change in prayers.ts, its four recordings have to be made again: the voice reads what was
// written on the day it was recorded.

export type VoiceId = 'chulu' | 'beth' | 'amir' | 'rowan';
export type Voice = { id: VoiceId; name: string; about: string };

export const VOICES: Voice[] = [
  { id: 'chulu', name: 'Chulu', about: 'A woman’s voice' },
  { id: 'beth', name: 'Beth', about: 'A woman’s voice' },
  { id: 'amir', name: 'Amir', about: 'A man’s voice' },
  { id: 'rowan', name: 'Rowan', about: 'A man’s voice' },
];

export const DEFAULT_VOICE: VoiceId = 'chulu';
/** Where the chosen voice is kept on the phone. */
export const VOICE_KEY = 'saint.labs.beads.voice';

export const isVoice = (v: unknown): v is VoiceId => VOICES.some(x => x.id === v);
/** The voice of that id, or the first one for anything else (nothing saved yet, or a voice that was taken away). */
export const voiceOf = (id: unknown): Voice => VOICES.find(v => v.id === id) ?? VOICES[0];

/** Where a prayer's recording is: in the bucket, and under the phone's own folder of fetched sounds. */
export const voiceFile = (voice: VoiceId, prayer: string): string => `beads/${voice}/${prayer}.m4a`;
