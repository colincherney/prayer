// Experiment: The nook as a room (flag nookRoom). The Prayer Nook grown into a whole room to look around in, where
// everything can be picked up, moved, turned and put on something else, the companion too. The room is the same one the
// Me tab opens when the flag is on (src/components/pets/room): what you move here is moved there.

import React, { useMemo, useState } from 'react';
import { StatusBar, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { lightingForHour } from '@/components/pets/nookData';
import { RoomScreen } from '@/components/pets/room/Room';
import { isMine, keepNook, lastNook, openRoom } from '@/components/pets/room/save';
import { useAuth } from '@/lib/auth';
import { LOCAL_KEYS, readForUser } from '@/lib/localCache';
import { router } from '@/lib/nav';
import { usePetProgress } from '@/lib/pet';
import { useOwned } from '@/lib/store';
import { useTrinkets } from '@/lib/trinkets';

export default function RoomPage() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const { owned, loaded } = useOwned();
  const { trinkets } = useTrinkets();
  const { petId, name, progress } = usePetProgress();
  const [nook] = useState(lastNook);
  const room = useMemo(() => openRoom(nook, userId), [nook, userId]);
  const [lighting] = useState(() => lightingForHour(new Date().getHours()));
  const keepsakes = useMemo(() => trinkets.filter(t => t.earned).map(t => t.id as string), [trinkets]);
  const has = useMemo(() => {
    const earned = new Set(keepsakes);
    return (key: string) => isMine(key, owned, earned);
  }, [owned, keepsakes]);
  const offered = readForUser<{ offered: number }>(LOCAL_KEYS.nookStats, userId)?.offered ?? 0;
  // What is yours has to be known first, so that nothing of it is missing when the room opens.
  if (session && !loaded) return <View style={{ flex: 1, backgroundColor: '#3A2A1E' }} />;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" />
      <RoomScreen
        nook={nook} room={room} has={has} owned={owned} keepsakes={keepsakes} lighting={lighting} petId={petId} petName={name} stage={progress.stage} offered={offered}
        onSave={next => keepNook(next, userId)} onClose={() => router.back()} onStore={() => router.push('/store')} />
    </GestureHandlerRootView>
  );
}

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
