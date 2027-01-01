// An invitation to a game room: its four letters, the message that carries them, and the link that opens the app there.
//
// This file brings nothing in, so that whatever sends an invitation or opens one (the party's screens, the links that
// come from outside, an iMessage app) can use these same few lines. Four letters are all that is ever taken from an
// invitation: whatever else somebody has put in one stays outside.

/** What a code is made of: the same letters as CODE_LETTERS in src/games/party/messages.ts (a test holds the two together). */
export const ROOM_LETTERS = 'BCDFGHJKLMNPRSTWXZ';

/** The four letters, in capitals, or null when it is not a code. A space or a full stop that came along does not count. */
export function roomCode(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length > 40) return null;
  const code = raw.replace(/[^a-z0-9]/gi, '').toUpperCase();
  return code.length === 4 && [...code].every(c => ROOM_LETTERS.includes(c)) ? code : null;
}

/**
 * The message for a friend: the code on a line of its own, what to do with it, and where the app is (`app`: downloadUrl()
 * in appLinks.ts). The address comes last because a chat shows the picture of a link that ends a message. There is no
 * prayer:// link in it, because chats do not make one of those into something to tap. It says nothing about who is asking,
 * and it says that the app is for adults: a message like this is soon passed on in a family's chat.
 */
export const inviteText = (code: string, app: string): string =>
  `${code}\n\nCome and play. In Saint Central, open Story, tap Party mode, then Join with a code, and type those four letters. No names, just pals. For adults, 18 and up.\n\nGet the app: ${app}`;

/** Opens the app in that room, from anything that can open a link: a web page, a QR code, an iMessage app. */
export const roomLink = (code: string): string => `prayer://games/party?code=${code}`;

const ROOM_LINK = /^[a-z][a-z0-9+.-]*:\/{2,3}games\/party\/?(?:[?#].*)?$/i;

/** The code in such a link, '' for one with no proper code in it, and null for any other link. */
export function codeInLink(link: string): string | null {
  if (!ROOM_LINK.test(link)) return null;
  const said = /[?&]code=([^&#]*)/i.exec(link)?.[1] ?? '';
  try {
    return roomCode(decodeURIComponent(said)) ?? '';
  } catch {
    return ''; // a broken link
  }
}
