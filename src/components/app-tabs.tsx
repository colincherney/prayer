import { useSegments } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import React, { useEffect, useRef } from 'react';
import { Platform, useColorScheme } from 'react-native';

import { authHaptic } from '@/components/saint/authHaptics';
import { playSound } from '@/lib/sounds';
import { FONTS } from '@/components/saint/theme';
import { TabInTurn } from '@/components/saint/TabInTurn';
import { useAppDisplay } from '@/components/saint/appDisplay';
import { Colors } from '@/constants/theme';
import { useFlag } from '@/experiments/flags';
import { useStoryFull } from '@/lib/storyFull';

/**
 * The tabs behind the first one are made in turn, once it is up (see TabInTurn). The tab bar hands this on to the navigator
 * under it, though its own list of settings doesn't mention it. An expo-router that doesn't hand it on makes all four at
 * the start, as before.
 */
const IN_TURN: object = {
  screenLayout: ({ route, children }: { route: { name: string }; children: React.ReactElement }) => <TabInTurn name={route.name}>{children}</TabInTurn>,
};

export default function AppTabs() {
  const { simple } = useAppDisplay();
  // The story game can be played full screen, on its side: the bar steps out of the way while it is.
  const storyFull = useStoryFull();
  // Labs (flag islandTab): the island takes the Story tab, and the tab is named for it. Off, nothing changes.
  const island = useFlag('islandTab');
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  // A light tick each time you switch tabs (not on screens pushed over them, and not on launch).
  const segments = useSegments();
  const tab = segments[0] === '(tabs)' ? segments[1] ?? 'index' : null;
  const lastTab = useRef(tab);
  useEffect(() => {
    if (!tab) return;
    if (lastTab.current && lastTab.current !== tab) {
      authHaptic('select', false);
      playSound('open');
    }
    lastTab.current = tab;
  }, [tab]);

  return (
    <NativeTabs
      {...IN_TURN}
      hidden={simple || storyFull}
      backgroundColor={colors.background}
      indicatorColor={colors.backgroundElement}
      iconColor={{ default: '#FFFFFF', selected: '#FFFFFF' }}
      tintColor="#FFFFFF"
      labelStyle={{
        default: { color: '#FFFFFF', fontFamily: FONTS.display },
        selected: { color: '#FFFFFF', fontFamily: FONTS.display },
      }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={require('@/assets/images/tabIcons/tab-home.png')} renderingMode="original" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="Pray">
        <NativeTabs.Trigger.Label>Pray</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={require('@/assets/images/tabIcons/tab-pray.png')} renderingMode="original" />
      </NativeTabs.Trigger>

      {/* The Long Way Home, the story game. It is a web page that leaves its own room for the tab bar, so on iOS the
          system mustn't add more to the page's scrolling (on Android the tab already ends above the bar). */}
      <NativeTabs.Trigger name="story" disableAutomaticContentInsets={Platform.OS === 'ios'}>
        <NativeTabs.Trigger.Label>{island ? 'Island' : 'Story'}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={island ? require('@/assets/images/tabIcons/tab-island.png') : require('@/assets/images/tabIcons/tab-story.png')}
          renderingMode="original"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="me">
        <NativeTabs.Trigger.Label>Me</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={require('@/assets/images/tabIcons/tab-me.png')} renderingMode="original" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
