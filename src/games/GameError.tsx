// What a game's screen shows if the game breaks: a way back and a way to try again. The rest of the app carries on.

import type { ErrorBoundaryProps } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';

import { useTheme } from '@/components/saint/theme';

import { Button, GamePage, GF } from './ui';

export function GameError({ retry }: ErrorBoundaryProps) {
  const { theme } = useTheme();
  return (
    <GamePage title="That one got away">
      <View style={{ paddingHorizontal: 20, marginTop: 12, gap: 16 }}>
        <Text style={{ fontFamily: GF.medium, fontSize: 16, lineHeight: 24, color: theme.inkSoft }}>Something in this game went wrong. Your progress is safe.</Text>
        <Button
          label="Try again"
          onPress={() => {
            retry().catch(() => {});
          }}
        />
      </View>
    </GamePage>
  );
}
