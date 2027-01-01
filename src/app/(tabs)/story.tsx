import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useLocalSearchParams, type ErrorBoundaryProps } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  BackHandler,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TurboModuleRegistry,
  View,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { WebView as WebViewType, WebViewMessageEvent, WebViewProps } from 'react-native-webview';

import { authHaptic, gameHaptic } from '@/components/saint/authHaptics';
import { FONTS, mixColors, relativeLuminance, type Theme, useTheme } from '@/components/saint/theme';
import { useFlag } from '@/experiments/flags';
import { ExperimentBoundary } from '@/experiments/safety';
import { setStoryOpen, useStoryOpen } from '@/experiments/world/door';
import { localDay } from '@/games/day';
import { GAMES, gameOf, type GameId } from '@/games/list';
import { usePlayed } from '@/games/saved';
import { useAuth } from '@/lib/auth';
import { useMemoryPressure } from '@/lib/memoryPressure';
import { router } from '@/lib/nav';
import { loadPetId } from '@/lib/pet';
import { RELEASE_SCHEDULE, useReleases } from '@/lib/releases';
import { PLUS_PRODUCT, itemProductId, useOwned } from '@/lib/store';
import { setMusicBlocked } from '@/lib/sounds';
import { setStoryFull } from '@/lib/storyFull';

/** The Labs island is only read when its switch is on: it is big, and its map is worked out as it is read. */
const labsIsland = () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@/experiments/world/IslandWorld') as typeof import('@/experiments/world/IslandWorld');
const IslandBar = () => React.createElement(labsIsland().IslandBar);
const IslandWorld = (props: { onStory: () => void }) => React.createElement(labsIsland().IslandWorld, props);

const NIGHT = '#0c1328';
/**
 * Room the game leaves at the bottom for the tab bar. On iOS (and the web) the bar floats over the page: 92 is what
 * the other tabs leave, and the page takes more by itself on a phone whose bar is taller. On Android the tab already
 * ends above the bar, so there is nothing to leave.
 */
const TAB_BAR_SPACE = Platform.OS === 'android' ? 0 : 92;
/**
 * Whether full screen lays the game on its side. Off since 2026-12-07: upright plays best. Full screen is still
 * there, upright: the tab bar and the status bar step aside and the game has the whole screen. (The sideways mode is
 * all still here and in the page, and comes back by setting this to true.)
 */
const SIDEWAYS: boolean = false;
/**
 * Whether the game's tester switch ("Tester: unlock all portals", in its Options sheet) is offered at all. Off since
 * 2026-12-11: nobody gets it, and a save that had it switched on plays in the normal order again. Set to true and it
 * shows again for a dev account (account_unlocks 'dev') and for anyone running the app from a dev server.
 */
const TESTER_TOOLS: boolean = false;
/** Left alone on another tab this long, the game is closed to give its memory back. It reopens from the last save. */
const CLOSE_AFTER_MS = 3 * 60 * 1000;
/** Longer, when it was left through one of the island's own portals for a game: they'll be back on that same spot. */
const CLOSE_AFTER_GAME_MS = 10 * 60 * 1000;
/** A page that the phone threw away while they were off playing may only say so this long after they come back. */
const JUST_BACK_MS = 8 * 1000;
/** One save per account on this phone (a guest keeps theirs when they make an account: the id stays the same). */
const saveKey = (userId: string | undefined) => `longway.save.v1.${userId ?? 'guest'}`;

type WebViewComponent = React.ComponentType<WebViewProps & { ref?: React.Ref<WebViewType> }>;
let webView: WebViewComponent | null | undefined;
/**
 * The phone's web view, which the game plays in. Null when this copy of the app was built before the game was added
 * and so has no web view inside it (the web build never has one: it plays the same page in an iframe).
 *
 * Nothing here runs when the app starts, only when the Story tab is first opened. And the check comes before the
 * import on purpose: importing the web view's code in an app without the native half is a crash, not an error that
 * can be caught.
 */
function loadWebView(): WebViewComponent | null {
  if (webView !== undefined) return webView;
  webView = null;
  if (Platform.OS === 'web') return webView;
  try {
    if (TurboModuleRegistry?.get?.('RNCWebViewModule') != null) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      webView = (require('react-native-webview').WebView as WebViewComponent | undefined) ?? null;
    }
  } catch {
    webView = null;
  }
  return webView;
}

/**
 * JSON that is safe to drop inside a <script> tag, in plain ASCII. (The game page is plain ASCII on purpose: a string
 * with a single character outside it takes twice the memory on the phone, and this goes into that string.)
 */
function scriptJson(value: unknown): string {
  const esc = (code: number) => '\\' + 'u' + code.toString(16).padStart(4, '0');
  const json = JSON.stringify(value) ?? 'null';
  let out = '';
  let from = 0;
  for (let i = 0; i < json.length; i++) {
    const code = json.charCodeAt(i);
    if (code === 0x3c || code > 0x7e) {
      out += json.slice(from, i) + esc(code);
      from = i + 1;
    }
  }
  return from ? out + json.slice(from) : json;
}

/** Every locked nook decoration's product id starts with this. */
const ITEM_PRODUCT = itemProductId('');
/**
 * The locked Prayer Nook decorations this person owns, the way the game's island asks for them: their ids, or ['*']
 * for all of them (Saint Central+). The island offers the same pieces the nook does; the free ones it knows itself.
 */
function ownedNookPieces(owned: ReadonlySet<string>): string[] {
  if (owned.has(PLUS_PRODUCT)) return ['*'];
  const ids: string[] = [];
  owned.forEach(product => {
    if (product.startsWith(ITEM_PRODUCT)) ids.push(product.slice(ITEM_PRODUCT.length));
  });
  return ids.sort();
}

/** The nook decorations that come out on a set day (they're released week by week), by decoration id. */
const DATED_NOOK_PIECES = Object.keys(RELEASE_SCHEDULE)
  .filter(id => id.startsWith(ITEM_PRODUCT))
  .map(id => id.slice(ITEM_PRODUCT.length));

/** The game walks with the companion you have out in the app, until you pick one inside the game. */
function withPal(save: string | null, petId: string, pals: readonly string[]): string | null {
  if (!pals.includes(petId)) return save;
  try {
    const data = save ? JSON.parse(save) : {};
    if (!data || typeof data !== 'object' || Array.isArray(data) || data.pal) return save;
    return JSON.stringify({ ...data, pal: petId });
  } catch {
    return save;
  }
}

/** The game page is big, so it's only read in the first time the tab is opened, not when the app starts. */
function gamePage(): typeof import('@/lib/longWayHomeHtml') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('@/lib/longWayHomeHtml');
}

/** What the island is told about the Prayer Nook: the locked pieces the player owns, and the ones not out yet. */
type NookPieces = { owned: readonly string[]; notOut: readonly string[] };

/** The game's frame colours (see __lwhTheme in the build script). */
type GameColors = Record<'bg' | 'card' | 'line' | 'on' | 'navy' | 'line2' | 'ui' | 'ui2' | 'frame', string>;
const HEX = /^#[0-9a-f]{6}$/i;

/**
 * The app's colours, turned into the game's. The game's panels are always dark with light words on them (its scenes
 * are night paintings), so a light wallpaper gives its dark card colour and its accent, not its pale background.
 */
function gameColors(theme: Theme): GameColors | null {
  // (a room's dark card is written as rgba: its colour is what's wanted, not its see-through)
  const hex = (c: string) => {
    if (HEX.test(c)) return c;
    const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(c);
    return m ? '#' + [1, 2, 3].map(i => Math.min(255, Number(m[i])).toString(16).padStart(2, '0')).join('') : null;
  };
  const pick = (...c: string[]) => c.map(hex).find((x): x is string => !!x);
  let bg = pick(theme.isDark ? theme.bg : theme.cardDark, theme.cardDark, theme.bg);
  let ui = pick(theme.accent, theme.pillInk);
  if (!bg || !ui) return null;
  // dark enough for cream words, and an accent white words can sit on
  for (let i = 0; i < 8 && relativeLuminance(bg) > 0.11; i++) bg = mixColors(bg, '#000000', 0.15);
  for (let i = 0; i < 8 && relativeLuminance(ui) > 0.55; i++) ui = mixColors(ui, bg, 0.15);
  // and an accent that still shows against the page
  if (relativeLuminance(ui) < 0.22) ui = mixColors(ui, '#ffffff', 0.25);
  return {
    bg,
    card: mixColors(bg, '#ffffff', 0.08),
    line: mixColors(bg, '#ffffff', 0.2),
    on: mixColors(bg, ui, 0.5),
    navy: mixColors(bg, ui, 0.12),
    line2: mixColors(bg, ui, 0.55),
    ui,
    ui2: mixColors(ui, '#000000', 0.3),
    frame: mixColors(ui, '#ffffff', 0.82),
  };
}

/**
 * What a new page is told about the games: the daily ones done for today, and whether to skip the title screen and
 * start on the games' side of the island: for somebody coming back from a game (which one), or sent there from
 * somewhere else in the app.
 */
type GamesNews = { done: readonly GameId[]; back: GameId | null; sent: boolean };

function buildPage(save: string | null, dev: boolean, nook: NookPieces, theme: GameColors | null, games: GamesNews): string {
  const { LONG_WAY_HOME_HTML, LONG_WAY_HOME_BOOT_MARK } = gamePage();
  const boot = scriptJson({
    save,
    bottom: TAB_BAR_SPACE,
    dev,
    nook: nook.owned,
    off: nook.notOut,
    // the page shows its full-screen button (a browser window has no tab bar to step aside, so not on the web)
    full: Platform.OS !== 'web',
    theme,
    done: games.done,
    ...(games.back ? { at: 'games', game: games.back } : games.sent ? { at: 'games' } : null),
  });
  // split/join, not replace: a "$" in the save must stay a "$"
  return LONG_WAY_HOME_HTML.split(LONG_WAY_HOME_BOOT_MARK).join(boot);
}

/**
 * What the screen can tell the page (see the build script): stop or carry on, which nook pieces the player owns and
 * which aren't out yet, that it has been turned on its side for full screen (with the room the notch and the home
 * bar take at the ends), the app's colours, which of the daily games are done for today, and to go over to the games'
 * side of the island.
 */
type PageCall = '__lwhPause' | '__lwhNook' | '__lwhFull' | '__lwhTheme' | '__lwhGames' | '__lwhGo';
const callScript = (fn: PageCall, args: unknown[]) => `window.${fn}&&window.${fn}(${args.map(scriptJson).join(',')});true;`;

/** What the tab shows when the game itself can't be shown. */
function Notice({ body, action, onAction }: { body: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.notice}>
      <Text accessibilityRole="header" style={styles.noticeTitle}>The Long Way Home</Text>
      <Text style={styles.noticeBody}>{body}</Text>
      {action && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          style={({ pressed }) => [styles.noticeButton, pressed ? styles.noticeButtonPressed : null]}>
          <Text style={styles.noticeButtonText}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * Every tab is made when the app starts, this one too. If anything in it ever breaks, the break stays inside the tab
 * (with a way to try again) and the rest of the app carries on.
 */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View style={styles.fill}>
      <Notice
        body="Something went wrong opening the story."
        action="Try again"
        onAction={() => {
          retry().catch(() => {});
        }}
      />
    </View>
  );
}

/**
 * The Long Way Home: the story game, on its own tab. The page itself is built by scripts/build-long-way-home.js.
 * It only runs while you're looking at it. With another tab or another screen in front of it (a focus effect says so), or
 * with the app put away (AppState says so), the page is told (__lwhPause) and is asleep: it draws nothing, runs no timer
 * and makes no sound. Nothing is said to it then either, because to show it, it would have to draw: it hears the newest
 * news when it wakes. After a few minutes away (or at once, if the phone runs short of memory) it's closed altogether and
 * reopens from the last save.
 *
 * The games (src/games) are on its island too, each behind a portal of its own. Stepping through one opens the game's
 * screen over this tab. The page is kept longer then, and if it had to be closed it opens again beside that portal, not
 * on its title screen: coming back from a game puts you back where you were. And anything in the app can send people
 * straight to the games' side: router.navigate({ pathname: '/story', params: { side: 'games' } }).
 *
 * Its island is decorated with the Prayer Nook's own pieces, offered as the nook offers them: the page is told which
 * locked ones the player owns, and which ones aren't out yet (those stay hidden there until their day, as in the nook).
 *
 * Full screen: the page has a button that asks for it. The phone is never told to turn (the rest of the app is
 * upright only, and stays that way); instead the game alone is laid out sideways and turned a quarter turn, the tab
 * bar and the status bar step aside, and you hold the phone on its side. Leaving the tab, or Back on Android, ends it.
 * (Not leaving it for a game: then it is still there when you come back.)
 *
 * `bar` is a row shown over the game, under the status bar, whenever the game is not in full screen. Only the Labs
 * island (below) passes one.
 */
function StoryScreen({ bar }: { bar?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const { isDev, isAvailable } = useReleases();
  const { owned } = useOwned();
  const key = saveKey(session?.user?.id);
  const dev = TESTER_TOOLS && (isDev || __DEV__);
  const nook: NookPieces = {
    owned: ownedNookPieces(owned),
    // the same check the nook's own decorator makes before it lists a piece
    notOut: DATED_NOOK_PIECES.filter(id => !isAvailable(itemProductId(id))),
  };
  /** Changes only when the lists do (they are new arrays on every render). */
  const nookKey = `${nook.owned.join(',')}|${nook.notOut.join(',')}`;

  const web = useRef<WebViewType>(null);
  const frame = useRef<HTMLIFrameElement | null>(null);
  /** The newest save the game has handed over, so a reopened page picks up where it stopped. */
  const latest = useRef<string | null>(null);
  /** Which account `latest` belongs to (null until it's been read from the phone). */
  const loadedKey = useRef<string | null>(null);
  /** This tab is the one in front. */
  const focused = useRef(false);
  /** The app is the one in front on the phone. */
  const appInFront = useRef(true);
  /** Both: somebody is looking at the page. */
  const awake = useRef(false);
  /** What there was to tell the page while it was asleep: the newest of each kind. */
  const unsaid = useRef(new Map<PageCall, unknown[]>());
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const run = useRef(0);
  /** The account whose game is open (or being opened); null when it's closed. */
  const openKey = useRef<string | null>(null);
  /** Whether testers' tools show in the game. Read when a page is built, so a late answer doesn't reopen the game. */
  const devNow = useRef(dev);
  useEffect(() => {
    devNow.current = dev;
  }, [dev]);
  /** The nook pieces, read the same way. */
  const nookNow = useRef(nook);
  /** Today's date. Looked at again whenever the tab is opened or the app comes back, because a tick is only for a day. */
  const [today, setToday] = useState(localDay);
  const played = usePlayed();
  /** The daily games that are done for today, for the ticks on their portals. (Joined up, so it only changes when they do.) */
  const doneKey = GAMES.filter(g => g.daily && played[g.id] === today).map(g => g.id).join(',');
  const doneNow = useRef<readonly GameId[]>([]);
  /** The portal for a game that was just stepped through: how leaving for a game is told from leaving for anything else. */
  const stepped = useRef<{ game: GameId; at: number } | null>(null);
  /** The game they are off playing (since then `back`: when they came back from it). */
  const away = useRef<{ game: GameId; back: number } | null>(null);
  /** They were sent to the games' side, and no page has taken them there yet. */
  const sent = useRef(false);
  /** The page that is open has drawn its first screen, so it can be spoken to. */
  const pageReady = useRef(false);
  /** What a page that is opened now is told. (Back from a game counts for a moment only: see JUST_BACK_MS.) */
  const gamesNews = useCallback((): GamesNews => {
    const back = away.current && Date.now() - away.current.back < JUST_BACK_MS ? away.current.game : null;
    const news = { done: doneNow.current, back, sent: sent.current || unsaid.current.has('__lwhGo') };
    sent.current = false;
    unsaid.current.clear(); // (a new page is told everything in its settings)
    pageReady.current = false;
    return news;
  }, []);
  // The game wears the app's colours: the prayer room's wallpaper, or the theme.
  const { theme } = useTheme();
  const colors = useMemo(() => gameColors(theme), [theme]);
  const colorsNow = useRef(colors);
  const night = colors?.bg ?? NIGHT;

  const [page, setPage] = useState<{ html: string; run: number; key: string } | null>(null);
  // The game has music of its own, which starts when you press Begin: the app's music waits while a game is being
  // played on this tab. On the game's title screen, which is silent, the app's music plays on.
  const musicFocus = useRef(false);
  const onTitle = useRef(true);
  useFocusEffect(
    useCallback(() => {
      musicFocus.current = true;
      setMusicBlocked('story', !onTitle.current);
      return () => {
        musicFocus.current = false;
        setMusicBlocked('story', false);
      };
    }, []),
  );
  /** The player asked for full screen. */
  const [full, setFull] = useState(false);
  /** How big the tab is, to turn the game inside it. */
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  /** Goes up each time a page says it's ready, so what it was told before it could listen is told again. */
  const [readyCount, setReadyCount] = useState(0);
  /** The web view the game plays in, once the tab has been opened (see loadWebView). */
  const [WebView, setWebView] = useState<WebViewComponent | null>(null);
  /** The tab is the one on screen (the status bar is only ours to colour while it is). */
  const [shown, setShown] = useState(false);
  /** This copy of the app has no web view to play the game in. */
  const [missing, setMissing] = useState(false);
  /** The page opened but the game in it didn't start. */
  const [failed, setFailed] = useState(false);

  const close = useCallback(() => {
    openKey.current = null;
    pageReady.current = false;
    setPage(null);
    setFull(false);
  }, []);

  const tell = useCallback((fn: PageCall, ...args: unknown[]) => {
    if (!awake.current && fn !== '__lwhPause') {
      unsaid.current.set(fn, args);
      return;
    }
    if (Platform.OS === 'web') {
      const win = frame.current?.contentWindow as
        | (Window & Partial<Record<PageCall, (...a: unknown[]) => void>>)
        | null
        | undefined;
      try {
        win?.[fn]?.(...args);
      } catch {}
    } else {
      web.current?.injectJavaScript(callScript(fn, args));
    }
  }, []);
  /** Wakes the page or sends it to sleep, by whether anybody is looking at it now. What it missed it is told first. */
  const attend = useCallback(() => {
    awake.current = focused.current && appInFront.current;
    if (awake.current) {
      const news = [...unsaid.current];
      unsaid.current.clear();
      news.forEach(([fn, args]) => tell(fn, ...args));
    }
    tell('__lwhPause', !awake.current);
  }, [tell]);

  // Sent to the games' side from somewhere else in the app. A page that is open goes there; one that is still to be
  // opened starts there; and one that is on its way goes as soon as it can be spoken to (readyCount). The asking is then
  // taken away, so that the next visit to the tab is an ordinary one.
  const { side } = useLocalSearchParams<{ side?: string }>();
  useEffect(() => {
    if (side !== 'games') return;
    sent.current = true;
    router.setParams({ side: undefined });
  }, [side]);
  useEffect(() => {
    if (!sent.current || !pageReady.current) return;
    sent.current = false;
    tell('__lwhGo', 'games');
  }, [side, tell, readyCount]);

  /** Opens the game from the save on the phone (or the newest one handed over since). */
  const open = useCallback(async (k: string) => {
    openKey.current = k;
    setFailed(false);
    setPage(null);
    setFull(false);
    if (Platform.OS !== 'web') {
      const view = loadWebView();
      if (!view) {
        setMissing(true);
        return;
      }
      setWebView(() => view);
    }
    if (loadedKey.current !== k) {
      let save: string | null = null;
      try {
        save = await AsyncStorage.getItem(k);
      } catch {
        // The save couldn't be read. Starting a new game now would write over it, so ask to try again instead.
        if (openKey.current === k) openKey.current = null;
        setFailed(true);
        return;
      }
      let petId = '';
      try {
        petId = await loadPetId();
      } catch {}
      latest.current = withPal(save, petId, gamePage().LONG_WAY_HOME_PALS);
      loadedKey.current = k;
    }
    if (!focused.current || openKey.current !== k) {
      // left (or switched account) while the save was being read: open it next time instead
      if (openKey.current === k) openKey.current = null;
      return;
    }
    run.current += 1;
    const html = buildPage(latest.current, devNow.current, nookNow.current, colorsNow.current, gamesNews());
    setPage({ html, run: run.current, key: k });
  }, [gamesNews]);

  // Open on arriving (or wake a game that is asleep); send it to sleep on leaving, and close it if you stay away.
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      setShown(true);
      setToday(localDay());
      if (away.current) away.current.back = Date.now();
      if (closeTimer.current) clearTimeout(closeTimer.current);
      closeTimer.current = null;
      // nothing open, or a different account signed in: start from that account's save
      if (openKey.current !== key) open(key).catch(() => {});
      attend();
      return () => {
        focused.current = false;
        setShown(false);
        attend();
        // Gone through a game's portal? (Only if that was just now: one that came to nothing doesn't count for later.)
        const left = stepped.current;
        stepped.current = null;
        away.current = left && Date.now() - left.at < 3000 ? { game: left.game, back: 0 } : null;
        if (!away.current) setFull(false);
        closeTimer.current = setTimeout(close, away.current ? CLOSE_AFTER_GAME_MS : CLOSE_AFTER_MS);
      };
    }, [key, open, close, attend]),
  );
  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  // The phone says it's short of memory. A sleeping game nobody is looking at is the biggest thing this app can hand
  // back, so it's closed there and then instead of after the wait. (One that's on screen is left alone.)
  const pressure = useMemoryPressure();
  useEffect(() => {
    if (pressure && !focused.current) close();
  }, [pressure, close]);

  // It sleeps when the whole app is put away, too, and wakes when it comes back, if this is still the tab in front.
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      appInFront.current = state === 'active';
      if (appInFront.current) setToday(localDay());
      attend();
    });
    return () => sub.remove();
  }, [attend]);

  const handle = useCallback((raw: unknown, forKey: string) => {
    if (typeof raw !== 'string') return;
    let msg: { t?: string; v?: unknown; ok?: unknown; m?: unknown; on?: unknown; k?: unknown; id?: unknown };
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (!msg || typeof msg !== 'object') return;
    if (msg.t === 'save') {
      const value = typeof msg.v === 'string' ? msg.v : null;
      if (loadedKey.current === forKey) latest.current = value;
      (value === null ? AsyncStorage.removeItem(forKey) : AsyncStorage.setItem(forKey, value)).catch(() => {});
    } else if (msg.t === 'tap') {
      authHaptic('select', false);
    } else if (msg.t === 'title') {
      // the game's title screen came up, or Begin was pressed
      onTitle.current = msg.on === true;
      setMusicBlocked('story', musicFocus.current && !onTitle.current);
    } else if (msg.t === 'hap') {
      // a moment in the game that should be felt: a blow, a hurt, a prayer, a win
      if (typeof msg.k === 'string' && focused.current) gameHaptic(msg.k);
    } else if (msg.t === 'ready') {
      // the page ran to its end, but the game in it never drew its first screen
      if (msg.ok === false) setFailed(true);
      else {
        pageReady.current = true;
        setReadyCount(count => count + 1);
      }
    } else if (msg.t === 'game') {
      // a game's portal on the island was stepped through
      const game = typeof msg.id === 'string' ? gameOf(msg.id) : undefined;
      if (game && focused.current) {
        stepped.current = { game: game.id, at: Date.now() };
        router.push(game.route);
      }
    } else if (msg.t === 'games') {
      // They were sent to the games' side in the middle of a chapter, which is not to be thrown away: the list, then.
      if (focused.current) router.push('/games');
    } else if (msg.t === 'party') {
      // Party mode, on the title screen or beside the options: a room to play in with friends.
      if (focused.current) router.push('/games/party');
    } else if (msg.t === 'full') {
      // the page's full-screen button
      setFull(msg.on === true && focused.current);
    } else if (msg.t === 'error') {
      // Something went wrong inside the game page. Shown in the terminal while developing; players see nothing.
      if (__DEV__) console.log(`[story] error in the game page: ${String(msg.m)}`);
    }
  }, []);

  // The system can throw a web page away to free memory. Start it again from the last save instead of a blank
  // screen, or wait until the tab is opened again if nobody is looking.
  const restart = useCallback(() => {
    if (!focused.current) {
      close();
      return;
    }
    run.current += 1;
    const next = run.current;
    const html = buildPage(latest.current, devNow.current, nookNow.current, colorsNow.current, gamesNews());
    setPage(prev => (prev ? { html, run: next, key: prev.key } : prev));
  }, [close, gamesNews]);

  // Web: the iframe talks through window messages.
  const pageKey = page?.key;
  useEffect(() => {
    if (Platform.OS !== 'web' || !pageKey) return;
    const onMessage = (e: MessageEvent) => {
      if (frame.current && e.source === frame.current.contentWindow) handle(e.data, pageKey);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [handle, pageKey]);

  // The colours: in the page's settings when it opens, and told again when it's ready or the wallpaper changes.
  useEffect(() => {
    colorsNow.current = colors;
    if (colors) tell('__lwhTheme', colors);
  }, [tell, colors, readyCount]);

  // The island offers the nook pieces the player owns and that are out: told when a page opens (in its settings),
  // again when it's ready (in case the lists changed while it loaded), and whenever something is bought, earned or
  // released while it's open.
  useEffect(() => {
    nookNow.current = nook;
    tell('__lwhNook', nook.owned, nook.notOut);
    // (nook is a new object every time; nookKey says when what's in it has changed)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tell, nookKey, readyCount]);

  // The ticks on the daily games' portals: in the page's settings when it opens, told again when it's ready, when one of
  // them is finished, and when it turns out to be another day.
  useEffect(() => {
    const done = doneKey ? (doneKey.split(',') as GameId[]) : [];
    doneNow.current = done;
    tell('__lwhGames', { done });
  }, [tell, doneKey, readyCount]);

  // ---- full screen, on its side ----
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox(prev => (prev && prev.w === width && prev.h === height ? prev : { w: width, h: height }));
  }, []);
  /** Full screen is really on: asked for, with a game there to show. */
  const fullNow = full && !!page && !missing && !failed && Platform.OS !== 'web';
  /** And this tab is the one on screen. (Off at a game, the page stays as it is, but the rest of the app is itself.) */
  const fullShown = fullNow && shown;
  /** An upright phone: the game is turned a quarter turn. (A screen that's already wide is used as it is.) */
  const turned = SIDEWAYS && fullNow && !!box && box.h > box.w;
  // What the notch and the home bar take of the two short ends of the sideways page.
  // (Turned, the game is kept out from under them altogether, see below, so the page has nothing to leave.)
  const endLeft = turned ? 0 : insets.left;
  const endRight = turned ? 0 : insets.right;
  useEffect(() => {
    // (the last one: full screen stays upright, so the page keeps its everyday layout)
    tell('__lwhFull', fullNow, endLeft, endRight, turned, !SIDEWAYS);
  }, [tell, fullNow, endLeft, endRight, turned, readyCount]);
  // the tab bar steps aside
  useEffect(() => {
    setStoryFull(fullShown);
    return () => setStoryFull(false);
  }, [fullShown]);
  // Android's Back leaves full screen first
  useEffect(() => {
    if (!fullShown || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setFull(false);
      return true;
    });
    return () => sub.remove();
  }, [fullShown]);

  let content: React.ReactNode = null;
  if (missing) {
    content = (
      <Notice
        body={
          'This story comes with the next update of Saint Central. Update the app, then come back.' +
          (__DEV__ ? '\n\n(This build was made before the web view was added. Make a new build to play.)' : '')
        }
      />
    );
  } else if (failed) {
    content = (
      <Notice
        body="The story couldn't open just now."
        action="Try again"
        onAction={() => {
          open(key).catch(() => {});
        }}
      />
    );
  } else if (page && Platform.OS === 'web') {
    content = React.createElement('iframe', {
      key: page.run,
      ref: frame,
      srcDoc: page.html,
      title: 'The Long Way Home',
      onLoad: attend, // (one that finishes loading after you've already left starts out asleep)
      style: { flex: 1, width: '100%', height: '100%', border: 0, backgroundColor: night },
    });
  } else if (page && WebView) {
    content = (
      <WebView
        key={page.run}
        ref={web}
        source={{ html: page.html }}
        originWhitelist={['*']}
        onMessage={(e: WebViewMessageEvent) => handle(e.nativeEvent.data, page.key)}
        onLoadEnd={attend}
        onContentProcessDidTerminate={restart}
        onRenderProcessGone={restart}
        style={[styles.web, { backgroundColor: night }]}
        containerStyle={[styles.web, { backgroundColor: night }]}
        javaScriptEnabled
        // the game makes its own sound, started by the first tap
        mediaPlaybackRequiresUserAction={false}
        allowsInlineMediaPlayback
        // the page is laid out for the phone already
        textZoom={100}
        scalesPageToFit={false}
        setBuiltInZoomControls={false}
        setSupportMultipleWindows={false}
        bounces={false}
        overScrollMode="never"
        decelerationRate="normal"
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        automaticallyAdjustContentInsets={false}
        contentInsetAdjustmentBehavior="never"
        allowsLinkPreview={false}
        allowsBackForwardNavigationGestures={false}
        dataDetectorTypes="none"
        webviewDebuggingEnabled={__DEV__}
      />
    );
  }

  // The game always sits in the same inner view, so going in and out of full screen never starts it again.
  //
  // The web view itself is never turned. On an upright phone the page is told to turn itself a quarter turn inside
  // the web view (`turned`, above): hold the phone with its top to the left. Turning the web view was tried first, and
  // on iOS 26 it came out blurred: the system lays its own soft blur along the edges of a scrolling view where the
  // bars are, and for a view lying on its side it works those edges out wrongly and blurs half the game. An upright
  // web view is what the tab has always shown, sharp, so full screen keeps it that way.
  //
  // In full screen the game stops short of the status bar and the home bar (the ends of the sideways page), so
  // nothing of it sits under the notch.
  const frameStyle: ViewStyle = fullNow
    ? { flex: 1, paddingTop: Math.ceil(insets.top), paddingBottom: Math.ceil(insets.bottom) }
    : styles.fill;

  return (
    <View style={[styles.fill, { backgroundColor: night }, fullNow ? null : { paddingTop: insets.top }]} onLayout={onLayout}>
      {shown ? <StatusBar barStyle="light-content" hidden={fullNow} /> : null}
      {/* For VoiceOver and TalkBack only: the game is drawn pictures, so say what this tab is and that nothing else depends
          on it. The games on its island are screens of their own that can be read out, so there is a way straight to them. */}
      <Text accessibilityRole="header" style={styles.spoken}>
        The Long Way Home. An illustrated story game. Its scenes are pictures with motion and are not yet described for
        screen readers. Praying, groups, the Bible, your nook and settings are on the other tabs and do not depend on it.
        The games on its island are also in a list, behind the Games button, and Party mode is for playing them with friends.
      </Text>
      <Pressable
        onPress={() => router.push('/games')}
        accessibilityRole="button"
        accessibilityLabel="Games"
        accessibilityHint="Opens the list of games"
        style={styles.spoken}
      />
      <Pressable
        onPress={() => router.push('/games/party')}
        accessibilityRole="button"
        accessibilityLabel="Party mode"
        accessibilityHint="Play the games with friends, each on your own phone"
        style={styles.spoken}
      />
      {fullNow ? null : bar}
      <View style={frameStyle}>{content}</View>
    </View>
  );
}

/**
 * The Story tab. It is the story and nothing else, as it has always been, unless the Labs switch "Island tab" is on
 * (flag islandTab, src/experiments/world). Then the tab opens on the island, the story is entered from the island's
 * gold button or its ship, and a slim bar over the game leads back to the island. If the island ever fails, the
 * switch turns itself off and this tab is the story again.
 */
export default function StoryTab() {
  const island = useFlag('islandTab');
  const storyOpen = useStoryOpen();
  if (!island) return <StoryScreen />;
  if (storyOpen) {
    return (
      <StoryScreen
        bar={
          <ExperimentBoundary fallback={null}>
            <IslandBar />
          </ExperimentBoundary>
        }
      />
    );
  }
  return (
    <ExperimentBoundary flag="islandTab" fallback={<StoryScreen />}>
      <SentToTheGames />
      <IslandWorld onStory={() => setStoryOpen(true)} />
    </ExperimentBoundary>
  );
}

/** With the Labs island in front of the story: the games are on the story's island, so being sent to them opens it. */
function SentToTheGames() {
  const { side } = useLocalSearchParams<{ side?: string }>();
  useEffect(() => {
    if (side === 'games') setStoryOpen(true);
  }, [side]);
  return null;
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: NIGHT },
  web: { flex: 1, backgroundColor: NIGHT },
  /** There for a screen reader, and too small to see or to touch by accident. */
  spoken: { position: 'absolute', width: 1, height: 1, opacity: 0.01, overflow: 'hidden' },
  notice: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingBottom: TAB_BAR_SPACE,
    backgroundColor: NIGHT,
  },
  noticeTitle: { color: '#f3ead6', fontFamily: FONTS.displaySemi, fontSize: 26, textAlign: 'center' },
  noticeBody: {
    color: 'rgba(243,234,214,0.78)',
    fontFamily: FONTS.body,
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
    marginTop: 12,
  },
  noticeButton: {
    marginTop: 22,
    minHeight: 48,
    paddingHorizontal: 28,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3f6fd8',
  },
  noticeButtonPressed: { opacity: 0.8 },
  noticeButtonText: { color: '#ffffff', fontFamily: FONTS.displaySemi, fontSize: 17 },
});
