// The four voices the prayer beads can be read aloud in (two women, two men), and the two languages they read.
// Danielle and Bjorn (the voices of the Saint Central ads) took the places of Chulu and Amir on 19 Dec 2026, at the
// owner's asking, and read every prayer in Spanish too. Beth and Rowan read English only.
//
// Every prayer in prayers.ts was recorded once in each voice with ElevenLabs, then made small: one .m4a per prayer per
// voice (mono speech, about 50 KB each), in the public bucket `app-sounds` under beads/<voice>/<prayer>.m4a, and the
// Spanish ones (the words in spanish.ts) under beads/<voice>-es/<prayer>.m4a. A phone only ever fetches the prayers it
// is asked to read, in the one voice and language chosen (see speak.ts).
//
// If a prayer's words change in prayers.ts or spanish.ts, its recordings have to be made again: the voice reads what
// was written on the day it was recorded. How they are made: beads-audio/README.txt, beside the app's folder.

export type VoiceId = 'danielle' | 'beth' | 'bjorn' | 'rowan';
export type Lang = 'en' | 'es';
export type Voice = { id: VoiceId; name: string; about: string; aboutEs: string; langs: readonly Lang[] };

export const VOICES: Voice[] = [
  { id: 'danielle', name: 'Danielle', about: 'A woman’s voice', aboutEs: 'Voz de mujer', langs: ['en', 'es'] },
  { id: 'beth', name: 'Beth', about: 'A woman’s voice', aboutEs: 'Voz de mujer', langs: ['en'] },
  { id: 'bjorn', name: 'Bjorn', about: 'A man’s voice', aboutEs: 'Voz de hombre', langs: ['en', 'es'] },
  { id: 'rowan', name: 'Rowan', about: 'A man’s voice', aboutEs: 'Voz de hombre', langs: ['en'] },
];

/** The languages, each named in itself. */
export const LANGS: { id: Lang; name: string }[] = [
  { id: 'en', name: 'English' },
  { id: 'es', name: 'Español' },
];

export const DEFAULT_VOICE: VoiceId = 'danielle';
/** Where the chosen voice is kept on the phone. */
export const VOICE_KEY = 'saint.labs.beads.voice';
/** Where the chosen language is kept on the phone. Nothing there yet: the phone's own language decides (lang.ts). */
export const LANG_KEY = 'saint.labs.beads.lang';

export const isVoice = (v: unknown): v is VoiceId => VOICES.some(x => x.id === v);
export const isLang = (v: unknown): v is Lang => v === 'en' || v === 'es';

/** Voices that were taken away, and who reads in their place: a phone that had chosen one keeps a voice of its kind. */
const NOW: Record<string, VoiceId> = { chulu: 'danielle', amir: 'bjorn' };

/**
 * The voice of that id, or the first one for anything else (nothing saved yet, or something that was never a voice).
 * In a language the voice does not read, the voice of the same kind that does: Beth hands over to Danielle in
 * Spanish, Rowan to Bjorn.
 */
export const voiceOf = (id: unknown, lang: Lang = 'en'): Voice => {
  const wanted = typeof id === 'string' && Object.hasOwn(NOW, id) ? NOW[id] : id;
  const voice = VOICES.find(v => v.id === wanted) ?? VOICES[0];
  if (voice.langs.includes(lang)) return voice;
  return VOICES.find(v => v.langs.includes(lang) && v.about === voice.about) ?? VOICES.find(v => v.langs.includes(lang)) ?? voice;
};

/** The voices that read a language, in the order they are offered. */
export const voicesFor = (lang: Lang): Voice[] => VOICES.filter(v => v.langs.includes(lang));

/** The folder a voice's recordings are in, for one language: in the bucket, and in the phone's own cache. */
export const voiceFolder = (voice: VoiceId, lang: Lang = 'en'): string => (lang === 'es' ? `${voice}-es` : voice);

/** Where a prayer's recording is: in the bucket, and under the phone's own folder of fetched sounds. */
export const voiceFile = (voice: VoiceId, prayer: string, lang: Lang = 'en'): string => `beads/${voiceFolder(voice, lang)}/${prayer}.m4a`;
