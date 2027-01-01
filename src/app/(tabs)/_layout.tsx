import React from 'react';
import { View } from 'react-native';

import AppTabs from '@/components/app-tabs';
import { TabTurns } from '@/components/saint/TabInTurn';

export default function TabsLayout() {
  return (
    <View style={{ flex: 1 }}>
      <TabTurns>
        <AppTabs />
      </TabTurns>
    </View>
  );
}
