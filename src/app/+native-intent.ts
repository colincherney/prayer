// expo-router asks here about every link that comes from outside the app, before it opens anything.

import { fromOutside } from '@/lib/roomLinks';

export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  return fromOutside(path);
}
