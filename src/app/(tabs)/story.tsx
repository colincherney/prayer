import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, type ErrorBoundaryProps } from 'expo-router';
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
import { IslandBar, IslandWorld } from '@/experiments/world/IslandWorld';
import { useAuth } from '@/lib/auth';
import { useMemoryPressure } from '@/lib/memoryPressure';
import { loadPetId } from '@/lib/pet';
import { RELEASE_SCHEDULE, useReleases } from '@/lib/releases';
import { PLUS_PRODUCT, itemProductId, useOwned } from '@/lib/store';
import { setMusicBlocked } from '@/lib/sounds';
import { setStoryFull } from '@/lib/storyFull';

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

function buildPage(save: string | null, dev: boolean, nook: NookPieces, theme: GameColors | null): string {
  const { LONG_WAY_HOME_HTML, LONG_WAY_HOME_BOOT_MARK } = gamePage();
  // full: the page shows its full-screen button (a browser window has no tab bar to step aside, so not on the web)
  const boot = scriptJson({ save, bottom: TAB_BAR_SPACE, dev, nook: nook.owned, off: nook.notOut, full: Platform.OS !== 'web', theme });
  // split/join, not replace: a "$" in the save must stay a "$"
  return LONG_WAY_HOME_HTML.split(LONG_WAY_HOME_BOOT_MARK).join(boot);
}

/**
 * What the screen can tell the page (see the build script): stop or carry on, which nook pieces the player owns and
 * which aren't out yet, and that it has been turned on its side for full screen (with the room the notch and the home
 * bar take at the ends).
 */
type PageCall = '__lwhPause' | '__lwhNook' | '__lwhFull' | '__lwhTheme';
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
 * It only runs while you're looking at it: on another tab or with the app put away it's paused (no animation, no
 * timers, no sound), and after a few minutes away (or at once, if the phone runs short of memory) it's closed
 * altogether and reopens from the last save.
 *
 * Its island is decorated with the Prayer Nook's own pieces, offered as the nook offers them: the page is told which
 * locked ones the player owns, and which ones aren't out yet (those stay hidden there until their day, as in the nook).
 *
 * Full screen: the page has a button that asks for it. The phone is never told to turn (the rest of the app is
 * upright only, and stays that way); instead the game alone is laid out sideways and turned a quarter turn, the tab
 * bar and the status bar step aside, and you hold the phone on its side. Leaving the tab, or Back on Android, ends it.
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
  const focused = useRef(false);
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
    setPage(null);
    setFull(false);
  }, []);

  const tell = useCallback((fn: PageCall, ...args: unknown[]) => {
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
  const setPaused = useCallback((paused: boolean) => tell('__lwhPause', paused), [tell]);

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
    setPage({ html: buildPage(latest.current, devNow.current, nookNow.current, colorsNow.current), run: run.current, key: k });
  }, []);

  // Open on arriving (or wake a paused game); pause on leaving, and close it if you stay away.
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      setShown(true);
      if (closeTimer.current) clearTimeout(closeTimer.current);
      closeTimer.current = null;
      // nothing open, or a different account signed in: start from that account's save
      if (openKey.current !== key) open(key).catch(() => {});
      setPaused(false);
      return () => {
        focused.current = false;
        setShown(false);
        setFull(false);
        setPaused(true);
        closeTimer.current = setTimeout(close, CLOSE_AFTER_MS);
      };
    }, [key, open, close, setPaused]),
  );
  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  // The phone says it's short of memory. A paused game nobody is looking at is the biggest thing this app can hand
  // back, so it's closed there and then instead of after the wait. (One that's on screen is left alone.)
  const pressure = useMemoryPressure();
  useEffect(() => {
    if (pressure && !focused.current) close();
  }, [pressure, close]);

  // The same when the whole app is put away.
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      setPaused(!(state === 'active' && focused.current));
    });
    return () => sub.remove();
  }, [setPaused]);

  const handle = useCallback((raw: unknown, forKey: string) => {
    if (typeof raw !== 'string') return;
    let msg: { t?: string; v?: unknown; ok?: unknown; m?: unknown; on?: unknown; k?: unknown };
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
      else setReadyCount(count => count + 1);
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
    setPage(prev =>
      prev ? { html: buildPage(latest.current, devNow.current, nookNow.current, colorsNow.current), run: next, key: prev.key } : prev,
    );
  }, [close]);

  // A page that finishes loading after you've already left starts out paused.
  const loaded = useCallback(() => {
    if (!focused.current || AppState.currentState !== 'active') setPaused(true);
  }, [setPaused]);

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

  // ---- full screen, on its side ----
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox(prev => (prev && prev.w === width && prev.h === height ? prev : { w: width, h: height }));
  }, []);
  /** Full screen is really on: asked for, with a game on screen to show. */
  const fullNow = full && shown && !!page && !missing && !failed && Platform.OS !== 'web';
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
    setStoryFull(fullNow);
    return () => setStoryFull(false);
  }, [fullNow]);
  // Android's Back leaves full screen first
  useEffect(() => {
    if (!fullNow || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setFull(false);
      return true;
    });
    return () => sub.remove();
  }, [fullNow]);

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
      onLoad: loaded,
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
        onLoadEnd={loaded}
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
      {/* For VoiceOver and TalkBack only: the game is drawn pictures, so say what this tab is and that nothing else depends on it. */}
      <Text
        accessibilityRole="header"
        style={{ position: 'absolute', width: 1, height: 1, opacity: 0.01, overflow: 'hidden' }}>
        The Long Way Home. An illustrated story game. Its scenes are pictures with motion and are not yet described for
        screen readers. Praying, groups, the Bible, your nook and settings are on the other tabs and do not depend on it.
      </Text>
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
      <IslandWorld onStory={() => setStoryOpen(true)} />
    </ExperimentBoundary>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: NIGHT },
  web: { flex: 1, backgroundColor: NIGHT },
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
