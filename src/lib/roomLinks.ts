// From the tap on an invitation's link to the door of the room. What an invitation is made of is in roomInvite.ts.
//
// The app reads this file as it starts, so it brings nothing in from the games.

import { useGlobalSearchParams, useSegments } from 'expo-router';
import { createContext, useContext } from 'react';

import { codeInLink, roomCode } from './roomInvite';

/** A room's address in the app. `tap` is a new number for each tap on a link, so that the same link works a second time. */
export function roomHref(code: string, tap?: number): `/games/party?code=${string}` {
  return `/games/party?code=${code}${tap ? `&tap=${tap}` : ''}`;
}

let taps = 0;

/**
 * What the app opens for a link from outside (src/app/+native-intent.ts asks before expo-router goes anywhere). An
 * invitation becomes that room's address, made afresh from its letters. One without a proper code opens the page where
 * a code can be typed. Every other link is left exactly as it is.
 */
export function fromOutside(link: string): string {
  const code = codeInLink(link);
  if (code === null) return link;
  return code ? roomHref(code, ++taps) : '/games/party';
}

/** The room that the page on screen was opened for. Null on any other page, and when no room was named. */
export function useInvitedRoom(): string | null {
  const [first, second] = useSegments() as string[];
  const { code } = useGlobalSearchParams();
  // (a name that is in an address twice comes as a list)
  return first === 'games' && second === 'party' ? roomCode(Array.isArray(code) ? code[0] : code) : null;
}

const RoomsOpen = createContext(true);
/** The root layout says whether the rooms are open (see useRoomsOpen). */
export const RoomsOpenProvider = RoomsOpen.Provider;
/**
 * Whether anybody may go into a room yet. Everyone in a room sees who comes in, so nobody does before they are signed
 * in and past the age and terms page. (Always true where there is no such page: in the preview and in the tests.)
 */
export const useRoomsOpen = (): boolean => useContext(RoomsOpen);
