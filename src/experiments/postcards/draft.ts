// A postcard you are making to send to a friend: which card it starts from, and what you have changed on it.
// Only the rules, so the tests can load this file with nothing but the list of cards.

import type { PostcardPlace, Scene } from '../verses/postcards';

export type Draft = {
  /** Which card it is made from: its place and its verse. */
  card: number;
  /** The painting on the front. Starts as the card's own. */
  scene: Scene;
  /** "Dear ___," */
  to: string;
  /** The note. Starts as your companion's. */
  note: string;
  /** "Love, ___" */
  from: string;
};

export const TO_MAX = 24;
export const FROM_MAX = 24;
/** As much as fits on the back of the card in the size it is drawn. */
export const NOTE_MAX = 150;

/** Text someone typed, made safe to draw on a card: one line of spaces, no line breaks, no longer than `max`. */
export function tidy(text: string, max: number): string {
  return String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max).trim();
}

/** A new draft from one of the cards. */
export function draftFrom(cards: readonly PostcardPlace[], card: number, from: string): Draft {
  const at = ((Math.floor(card) % cards.length) + cards.length) % cards.length;
  const c = cards[at];
  return { card: at, scene: c.scene, to: 'friend', note: c.note, from: tidy(from, FROM_MAX) || 'a friend' };
}

/**
 * The same draft moved on to another card. The painting and the note follow the new card unless you had changed
 * them yourself; the names you typed are kept.
 */
export function onCard(cards: readonly PostcardPlace[], draft: Draft, card: number): Draft {
  const was = cards[draft.card];
  const next = draftFrom(cards, card, draft.from);
  return {
    ...next,
    to: draft.to,
    scene: draft.scene === was.scene ? next.scene : draft.scene,
    note: draft.note === was.note ? next.note : draft.note,
  };
}

/** What is drawn and sent: every field tidied, and never an empty name or an empty note. */
export function finished(cards: readonly PostcardPlace[], draft: Draft): Draft {
  const c = cards[draft.card];
  return {
    card: draft.card,
    scene: draft.scene,
    to: tidy(draft.to, TO_MAX) || 'friend',
    note: tidy(draft.note, NOTE_MAX) || c.note,
    from: tidy(draft.from, FROM_MAX) || 'a friend',
  };
}

/** The words that go out beside the picture, ending in where to get the app. */
export function shareMessage(cards: readonly PostcardPlace[], draft: Draft, link: string): string {
  const c = cards[draft.card];
  const d = finished(cards, draft);
  return `Dear ${d.to}, a postcard for you from ${c.place}.\n“${c.verse}” ${c.ref}\n\nSent with Saint Central, the app I pray with: ${link}`;
}
