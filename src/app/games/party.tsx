// Playing together. Everything on it is in src/games/party/ui, and the room itself is behind useParty().
//
//   /games/party                        start a room, or join one
//   /games/party?game=potluck           the same, with that game picked already
//   /games/party?join=1                 straight to where a code is typed
//   /games/party?code=KTRW&tap=3        what an invitation opens (src/lib/roomLinks.ts): straight into that room
//   /games/party?game=potluck&practice=1   a game with the pals, at once

import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { useTheme } from '@/components/saint/theme';
import { PartyPages } from '@/games/party/ui/PartyPages';
import { isPartyGame, wholeCode } from '@/games/party/ui/words';
import { useParty } from '@/games/party/useParty';
import { router } from '@/lib/nav';
import { useRoomsOpen } from '@/lib/roomLinks';

/** Back to where you were, or home when the app was opened by an invitation. */
const exit = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function PartyRoom() {
  const { theme } = useTheme();
  const party = useParty();
  const asked = useLocalSearchParams<{ game?: string; code?: string; tap?: string; join?: string; practice?: string }>();
  // nobody is seen in a room before they are signed in and past the age and terms page
  if (!useRoomsOpen()) return <View style={{ flex: 1, backgroundColor: theme.bg }} />;
  return (
    <PartyPages
      party={party}
      asked={{ game: isPartyGame(asked.game) ? asked.game : undefined, code: wholeCode(asked.code) ?? undefined, tap: asked.tap, join: asked.join === '1', practice: asked.practice === '1' }}
      onExit={exit}
    />
  );
}

// If this screen fails, the failure stays on this screen.
export { GameError as ErrorBoundary } from '@/games/GameError';
