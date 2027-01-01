// Keeping the room. It is saved at once, whenever something has been put down: on the phone, and with the account, in one
// new field (`room`) beside the old nook, which stays exactly as it is for versions of the app that know nothing of rooms.
//
// An older version of the app that saves the nook leaves that field out. So that a room somebody has furnished all
// evening is not lost to that, the phone keeps a second copy of it, for the account it belongs to.

import { saveToCloud } from '@/lib/cloudProgress';
import { LOCAL_KEYS, readForUser, readLocal, writeForUser, writeLocal } from '@/lib/localCache';
import { itemProductId, owns, sceneProductId } from '@/lib/store';

import { DEFAULT_NOOK, migrateNook, ROWS, SCENES, type ItemDef, type NookState, type SceneId } from '../nookData';
import { TRINKET_INFO, type TrinketId } from '../trinketArt';
import { KEEP, PAL_KEY, readRoom, type Room } from './model';
import { roomIn, FREE_PIECES, WINDOW } from './setup';
import { shellOf } from './shells';

const ITEMS = new Map<string, ItemDef>(ROWS.flatMap(row => row.items).map(it => [it.id, it]));
const FREE = new Set<string>([...FREE_PIECES, WINDOW, PAL_KEY]);

/** The room in a saved nook, or the room that is made of it the first time. */
export function openRoom(nook: NookState, userId?: string): Room {
  const spare = nook.room || !userId ? undefined : readForUser<unknown>(LOCAL_KEYS.nookRoom, userId);
  return roomIn(spare ? { ...nook, room: spare } : nook, readRoom, (scene, walls) => shellOf(scene as SceneId, walls));
}

/** The old nook with this room in it. Nothing else of it changes, except the place it is in: that is the same for both. */
export const withRoom = (nook: NookState, scene: SceneId, room: Room): NookState => ({ ...nook, scene, room });

/** What was saved last on this phone. */
export const lastNook = (): NookState => {
  const saved = readLocal(LOCAL_KEYS.nook);
  return saved ? migrateNook(saved) : DEFAULT_NOOK;
};

/** On the phone now, and with the account a moment later (cloudProgress gathers what comes quickly after each other). */
export function keepNook(nook: NookState, userId?: string) {
  writeLocal(LOCAL_KEYS.nook, nook).catch(() => {});
  saveToCloud('nook', nook);
  if (userId && nook.room) writeForUser(LOCAL_KEYS.nookRoom, userId, nook.room);
}

/** May this be in my room? What is not mine any more stays in the saved room, unseen, and is back where it was when it is mine again. */
export function isMine(key: string, owned: ReadonlySet<string>, keepsakes: ReadonlySet<string>): boolean {
  if (FREE.has(key)) return true;
  if (key.startsWith(KEEP)) return keepsakes.has(key.slice(KEEP.length));
  const item = ITEMS.get(key);
  return !!item && (!item.locked || owns(owned, itemProductId(key)));
}

export const sceneIsMine = (id: string, owned: ReadonlySet<string>): boolean => {
  const scene = SCENES.find(s => s.id === id);
  return !!scene && (!scene.locked || owns(owned, sceneProductId(id)));
};

/** The name of a thing, as it is said aloud and written under its picture. */
const OWN_NAMES: Record<string, string> = {
  [WINDOW]: 'Window', palbed: 'Bed', table: 'Table', shelf: 'Wall shelf', stool: 'Chair', lowcase: 'Low bookcase', curtain: 'Curtain',
};
export const nameOf = (key: string): string =>
  OWN_NAMES[key] ?? (key.startsWith(KEEP) ? TRINKET_INFO[key.slice(KEEP.length) as TrinketId]?.name : ITEMS.get(key)?.name) ?? 'Keepsake';

/** Which drawer of the basket a thing lies in. */
export type Drawer = 'floor' | 'small' | 'wall' | 'beam' | 'flat' | 'keep' | 'places';
