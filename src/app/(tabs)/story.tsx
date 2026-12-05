import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { WebView as WebViewType, WebViewMessageEvent, WebViewProps } from 'react-native-webview';

import { authHaptic } from '@/components/saint/authHaptics';
import { useAuth } from '@/lib/auth';
import { loadPetId } from '@/lib/pet';
import { useReleases } from '@/lib/releases';

type WebViewComponent = React.ComponentType<WebViewProps & { ref?: React.Ref<WebViewType> }>;
// The web build has no native web view; it plays the same page in an iframe.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const WebView: WebViewComponent | null = Platform.OS === 'web' ? null : require('react-native-webview').WebView;

const NIGHT = '#0c1328';
/** Room for the tab bar, which floats over the bottom of the page (the same space the other tabs leave). */
const TAB_BAR_SPACE = 92;
/** Left alone on another tab this long, the game is closed to give its memory back. It reopens from the last save. */
const CLOSE_AFTER_MS = 3 * 60 * 1000;
/** One save per account on this phone (a guest keeps theirs when they make an account: the id stays the same). */
const saveKey = (userId: string | undefined) => `longway.save.v1.${userId ?? 'guest'}`;

/** JSON that is safe to drop inside a <script> tag. */
function scriptJson(value: unknown): string {
  const esc = (code: number) => '\\' + 'u' + code.toString(16).padStart(4, '0');
  return JSON.stringify(value)
    .split('<').join(esc(0x3c))
    .split(String.fromCharCode(0x2028)).join(esc(0x2028))
    .split(String.fromCharCode(0x2029)).join(esc(0x2029));
}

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

function buildPage(save: string | null, dev: boolean): string {
  const { LONG_WAY_HOME_HTML, LONG_WAY_HOME_BOOT_MARK } = gamePage();
  const boot = scriptJson({ save, bottom: TAB_BAR_SPACE, dev, close: false });
  // split/join, not replace: a "$" in the save must stay a "$"
  return LONG_WAY_HOME_HTML.split(LONG_WAY_HOME_BOOT_MARK).join(boot);
}

const pauseScript = (paused: boolean) => `window.__lwhPause&&window.__lwhPause(${paused ? 'true' : 'false'});true;`;

/**
 * The Long Way Home: the story game, on its own tab. The page itself is built by scripts/build-long-way-home.js.
 * It only runs while you're looking at it: on another tab or with the app put away it's paused (no animation, no
 * timers, no sound), and after a few minutes away it's closed altogether and reopens from the last save.
 */
export default function StoryScreen() {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const { isDev } = useReleases();
  const key = saveKey(session?.user?.id);
  const dev = isDev || __DEV__;

  const web = useRef<WebViewType>(null);
  const frame = useRef<HTMLIFrameElement | null>(null);
  /** The newest save the game has handed over, so a reopened page picks up where it stopped. */
  const latest = useRef<string | null>(null);
  /** Which account `latest` belongs to (null until it's been read from the phone). */
  const loadedKey = useRef<string | null>(null);
  const focused = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [page, setPage] = useState<{ html: string; run: number; key: string } | null>(null);
  const run = useRef(0);
  /** The account whose game is open (or being opened); null when it's closed. */
  const openKey = useRef<string | null>(null);
  const close = useCallback(() => {
    openKey.current = null;
    setPage(null);
  }, []);

  const setPaused = useCallback((paused: boolean) => {
    if (Platform.OS === 'web') {
      const win = frame.current?.contentWindow as (Window & { __lwhPause?: (p: boolean) => void }) | null | undefined;
      try {
        win?.__lwhPause?.(paused);
      } catch {}
    } else {
      web.current?.injectJavaScript(pauseScript(paused));
    }
  }, []);

  /** Opens the game from the save on the phone (or the newest one handed over since). */
  const open = useCallback(async (k: string, d: boolean) => {
    if (loadedKey.current !== k) {
      let save: string | null = null;
      try {
        save = await AsyncStorage.getItem(k);
      } catch {}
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
    setPage({ html: buildPage(latest.current, d), run: run.current, key: k });
  }, []);

  // Open on arriving (or wake a paused game); pause on leaving, and close it if you stay away.
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      if (closeTimer.current) clearTimeout(closeTimer.current);
      closeTimer.current = null;
      if (openKey.current !== key) {
        // nothing open, or a different account signed in: start from that account's save
        openKey.current = key;
        setPage(null);
        open(key, dev).catch(() => {});
      }
      setPaused(false);
      return () => {
        focused.current = false;
        setPaused(true);
        closeTimer.current = setTimeout(close, CLOSE_AFTER_MS);
      };
    }, [key, dev, open, close, setPaused]),
  );
  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  // The same when the whole app is put away.
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      setPaused(!(state === 'active' && focused.current));
    });
    return () => sub.remove();
  }, [setPaused]);

  const handle = useCallback((raw: unknown, forKey: string) => {
    if (typeof raw !== 'string') return;
    let msg: { t?: string; v?: unknown };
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
      authHaptic('select');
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
    setPage(prev => (prev ? { html: buildPage(latest.current, dev), run: next, key: prev.key } : prev));
  }, [dev, close]);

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

  return (
    <View style={[styles.fill, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />
      {!page ? null : WebView ? (
        <WebView
          key={page.run}
          ref={web}
          source={{ html: page.html }}
          originWhitelist={['*']}
          onMessage={(e: WebViewMessageEvent) => handle(e.nativeEvent.data, page.key)}
          onLoadEnd={loaded}
          onContentProcessDidTerminate={restart}
          onRenderProcessGone={restart}
          style={styles.web}
          containerStyle={styles.web}
          javaScriptEnabled
          domStorageEnabled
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
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          automaticallyAdjustContentInsets={false}
          contentInsetAdjustmentBehavior="never"
          allowsLinkPreview={false}
          allowsBackForwardNavigationGestures={false}
          dataDetectorTypes="none"
          webviewDebuggingEnabled={__DEV__}
        />
      ) : (
        React.createElement('iframe', {
          key: page.run,
          ref: frame,
          srcDoc: page.html,
          title: 'The Long Way Home',
          onLoad: loaded,
          style: { flex: 1, width: '100%', height: '100%', border: 0, backgroundColor: NIGHT },
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: NIGHT },
  web: { flex: 1, backgroundColor: NIGHT },
});
