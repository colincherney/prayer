// What a circle is called, for a page that only has its id: as this phone knows it, from the last time the circle was
// open. Never from the address of the page. Anybody can write an address, and the name says who will read a prayer.

import { LOCAL_KEYS, readForUser } from './localCache';

type Pages = Record<string, { group?: { name?: string } | null } | undefined>;

export function circleName(id: string | string[] | undefined, userId?: string): string | undefined {
  if (typeof id !== 'string') return undefined;
  const pages = readForUser<Pages>(LOCAL_KEYS.groupPages, userId);
  const page = pages && Object.prototype.hasOwnProperty.call(pages, id) ? pages[id] : undefined;
  return page?.group?.name || undefined;
}
