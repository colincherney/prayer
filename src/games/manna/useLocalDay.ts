// Today's date, kept up to date while the page is the one being looked at: it changes at midnight, and when somebody
// comes back to the page or to the app on another day. Out of sight nothing waits and nothing listens.

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';

import { localDay } from '../day';
import { untilMidnight } from './rules';

export function useLocalDay(): string {
  const [day, setDay] = useState(() => localDay());
  useFocusEffect(
    useCallback(() => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const look = () => {
        clearTimeout(timer);
        setDay(localDay());
        timer = setTimeout(look, untilMidnight(new Date()) + 500);
      };
      look();
      // (a phone asleep runs no timers, so the date is looked at again on coming back)
      const app = AppState.addEventListener('change', state => {
        if (state === 'active') look();
        else clearTimeout(timer);
      });
      return () => {
        clearTimeout(timer);
        app.remove();
      };
    }, []),
  );
  return day;
}
