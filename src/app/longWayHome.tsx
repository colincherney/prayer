import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { WebView as WebViewType, WebViewMessageEvent, WebViewProps } from 'react-native-webview';

import { authHaptic } from '@/components/saint/authHaptics';
import { useAuth } from '@/lib/auth';
import { LONG_WAY_HOME_BOOT_MARK, LONG_WAY_HOME_HTML, LONG_WAY_HOME_PALS } from '@/lib/longWayHomeHtml';
import { router } from '@/lib/nav';
import { loadPetId } from '@/lib/pet';
import { useReleases } from '@/lib/releases';

// The web build has no native web view; it plays the same page in an iframe.
type WebViewComponent = React.ComponentType<WebViewProps & { ref?: React.Ref<WebViewType> }>;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const WebView: WebViewComponent | null = Platform.OS === 'web' ? null : require('react-native-webview').WebView;

const NIGHT = '#0c1328';
/** One save per account on this phone (a guest keeps theirs when they make an account: the id stays the same). */
const saveKey = (userId: string | undefined) => `longway.save.v1.${userId ?? 'guest'}`;

/** JSON that is safe to drop inside a <script> tag. */
function scriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(new RegExp(String.fromCharCode(0x2028), 'g'), '\\u2028')
    .replace(new RegExp(String.fromCharCode(0x2029), 'g'), '\\u2029');
}

/** The game walks with the companion you have out in the app, until you pick one inside the game. */
function withPal(save: string | null, petId: string): string | null {
  if (!LONG_WAY_HOME_PALS.includes(petId)) return save;
  try {
    const data = save ? JSON.parse(save) : {};
    if (!data || typeof data !== 'object' || Array.isArray(data) || data.pal) return save;
    return JSON.stringify({ ...data, pal: petId });
  } catch {
    return save;
  }
}

function buildPage(save: string | null, bottom: number, dev: boolean): string {
  const boot = scriptJson({ save, bottom, dev, host: true });
  // split/join, not replace: a "$" in the save must stay a "$"
  return LONG_WAY_HOME_HTML.split(LONG_WAY_HOME_BOOT_MARK).join(boot);
}

function leave() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/** The Long Way Home: the story game, played full screen. The page itself is built by scripts/build-long-way-home.js. */
export default function LongWayHomeScreen() {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const { isDev } = useReleases();
  const key = saveKey(session?.user?.id);
  const dev = isDev || __DEV__;

  const web = useRef<WebViewType>(null);
  /** The newest save the game has handed over, so a restarted page picks up where it stopped. */
  const latest = useRef<string | null>(null);
  const [page, setPage] = useState<{ html: string; run: number } | null>(null);

  // What the first page was built with. The page is built once: rebuilding it would restart the game.
  const first = useRef({ key, bottom: insets.bottom, dev });

  useEffect(() => {
    let cancelled = false;
    const { key: k, bottom, dev: d } = first.current;
    (async () => {
      let save: string | null = null;
      try {
        save = await AsyncStorage.getItem(k);
      } catch {}
      let petId = '';
      try {
        petId = await loadPetId();
      } catch {}
      if (cancelled) return;
      latest.current = withPal(save, petId);
      setPage({ html: buildPage(latest.current, bottom, d), run: 0 });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handle = useCallback((raw: unknown) => {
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
      latest.current = value;
      const k = first.current.key;
      (value === null ? AsyncStorage.removeItem(k) : AsyncStorage.setItem(k, value)).catch(() => {});
    } else if (msg.t === 'close') {
      leave();
    } else if (msg.t === 'tap') {
      authHaptic('select');
    }
  }, []);

  // The system can throw a web page away to free memory. Start it again from the last save instead of a blank screen.
  const restart = useCallback(() => {
    const { bottom, dev: d } = first.current;
    setPage(prev => ({ html: buildPage(latest.current, bottom, d), run: (prev?.run ?? 0) + 1 }));
  }, []);

  // The music stops when the app is put away, and comes back with it.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = AppState.addEventListener('change', state => {
      web.current?.injectJavaScript(`window.__lwhPause&&window.__lwhPause(${state === 'active' ? 'false' : 'true'});true;`);
    });
    return () => sub.remove();
  }, []);

  // Web: the iframe talks through window messages.
  const frame = useRef<HTMLIFrameElement | null>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onMessage = (e: MessageEvent) => {
      if (frame.current && e.source === frame.current.contentWindow) handle(e.data);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [handle]);

  return (
    <View style={[styles.fill, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />
      {!page ? null : WebView ? (
        <WebView
          key={page.run}
          ref={web}
          source={{ html: page.html }}
          originWhitelist={['*']}
          onMessage={(e: WebViewMessageEvent) => handle(e.nativeEvent.data)}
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
          ref: frame,
          srcDoc: page.html,
          title: 'The Long Way Home',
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
