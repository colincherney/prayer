import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';

/**
 * The time, as it was when this page last came into view or the app was last opened with it in front. Nothing ticks.
 * (A clock read while drawing would stay at the first time it was read: the React Compiler keeps it.)
 */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useFocusEffect(
    useCallback(() => {
      const look = () => setNow(new Date());
      look();
      const back = AppState.addEventListener('change', state => {
        if (state === 'active') look();
      });
      return () => back.remove();
    }, []),
  );
  return now;
}
