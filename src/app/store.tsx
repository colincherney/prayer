import { router } from '@/lib/nav';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Pressable } from '@/components/saint/HapticPressable';
import { authHaptic } from '@/components/saint/authHaptics';
import { SafeAreaView } from '@/components/saint/SafeArea';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CosmeticIcon } from '@/components/pets/CosmeticIcon';
import { NookView } from '@/components/pets/Nook';
import { askToDecorate } from '@/components/pets/room/ask';
import { DEFAULT_NOOK, isRug, ITEM_META, lightingForHour, NookState } from '@/components/pets/nookData';
import { NOOK_H, NOOK_W } from '@/components/pets/NookScene';
import { BackIcon } from '@/components/saint/Icons';
import { LegalLinks } from '@/components/saint/LegalLinks';
import { FONTS, Theme, useTheme, useThemedStyles } from '@/components/saint/theme';
import { useSaintFonts } from '@/components/saint/useFonts';
import { useAuth } from '@/lib/auth';
import { usePetChoice } from '@/lib/pet';
import { usingTestStore } from '@/lib/purchases';
import { formatPrice, owns, PLUS_PRODUCT, Product, useStore } from '@/lib/store';
import { useSay } from '@/lib/say';

const NO_STATS = { offered: 0, shared: 0, sent: 0, received: 0 };

// California's automatic renewal law (Bus. & Prof. Code 17600 ff.) wants the renewal terms next to the button that
// starts the subscription, and AB 2426 (Bus. & Prof. Code 17500.1) wants "buy" for digital goods paired with a plain
// statement that it's a license. Keep both visible wherever a purchase can start.
const RENEWAL_TERMS = (price: string) =>
  `Saint Central+ is ${price}, billed to your Apple ID. It renews automatically each month until you cancel, which you can do anytime in Settings › Apple ID › Subscriptions at least 24 hours before it renews.`;
const LICENSE_NOTE =
  'Buying an item gives you a license to use it in Saint Central, not ownership of it. It stays on your account, but access depends on the app being available. See the Terms of Use.';

/** The price as it is said: "$4.99/mo" would be read as "slash m o". */
const saidPrice = (product: Product) => formatPrice(product).replace('/mo', ' a month').replace('/yr', ' a year');
/** The renewal terms as they are said: the same words, without the signs that are read out by name. */
const saidTerms = (product: Product) => RENEWAL_TERMS(saidPrice(product)).replace(/ › /g, ', ');

/** A nook that shows off a product: scenes get a bare nook, decor goes in its spot, the bundle shows the Sanctuary set. */
function showcaseNook(product: Product): NookState {
  const base: NookState = { scene: DEFAULT_NOOK.scene, items: [...DEFAULT_NOOK.items], offsets: {} };
  if (product.kind === 'bundle') {
    return { scene: 'chapel', items: ['cushion', 'censer', 'plant', 'glass', 'mobile'], offsets: {} };
  }
  const id = product.id.split(':')[1];
  if (product.kind === 'scene') return { ...base, scene: id as NookState['scene'] };
  // Show decor in a calm scene so the piece stands out; stained glass looks best in the chapel. A piece that
  // would sit on the same spot as a default item replaces it.
  const meta = ITEM_META[id];
  const items = base.items.filter(existing => isRug(existing) || ITEM_META[existing]?.slot !== meta?.slot);
  return { scene: id === 'glass' ? 'chapel' : base.scene, items: [...items, id], offsets: {} };
}

type RowProps = { product: Product; owned: boolean; onOpen: () => void };

function ProductRow({ product, owned, onOpen }: RowProps) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`${product.name}, ${owned ? 'unlocked' : product.availableForPurchase ? saidPrice(product) : 'not available yet'}. Opens details.`}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}>
      <View style={styles.swatch}>
        <CosmeticIcon kind={product.kind} id={product.id.split(':')[1] ?? product.id} size={34} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowName}>{product.name}</Text>
        <Text style={styles.rowSub}>
          {product.group ? `${product.group} · ` : ''}
          {product.kind === 'scene' ? 'Scene' : product.kind === 'bundle' ? 'Every cosmetic' : 'Decor'}
        </Text>
      </View>
      {owned ? (
        <Text style={styles.owned}>Unlocked</Text>
      ) : (
        <View style={styles.pricePill}>
          <Text style={styles.priceText}>{product.availableForPurchase ? formatPrice(product) : 'Soon'}</Text>
        </View>
      )}
    </Pressable>
  );
}

type DetailProps = {
  product: Product | null;
  owned: boolean;
  busy: boolean;
  pricesLoading: boolean;
  /** Anonymous sessions can look at the store but need an account before buying. */
  needsAccount: boolean;
  onClose: () => void;
  onBuy: (p: Product) => void;
  onCreateAccount: () => void;
};

/** Full-screen window for one product: a live preview in a nook, what it is, and the buy button. */
function ProductDetail({ product, owned, busy, pricesLoading, needsAccount, onClose, onBuy, onCreateAccount }: DetailProps) {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const { width: sw, height: sh } = useWindowDimensions();
  const { petId } = usePetChoice();
  // Leave room for the header, the text block and the button under the preview.
  const maxH = sh - insets.top - insets.bottom - 350;
  const previewW = Math.max(180, Math.min(sw - 44, maxH * (NOOK_W / NOOK_H)));

  return (
    <Modal
      visible={product !== null}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent
      supportedOrientations={['portrait']}
      onRequestClose={onClose}>
      {/* Tapping the margin around the content (the edges of the screen) closes the window. */}
      <Pressable
        onPress={onClose}
        accessible={false}
        focusable={false}
        style={[styles.detail, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}>
        {/* This view swallows touches so taps on the content itself don't close it. */}
        <View style={styles.detailContent} onStartShouldSetResponder={() => true} onAccessibilityEscape={onClose}>
        <View style={styles.detailTop}>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={styles.backBtn}>
            <Text style={styles.closeX}>{'×'}</Text>
          </Pressable>
        </View>
        {product ? (
          <>
            {/* only a picture here: the things in it are not for pressing, and what it is stands under it */}
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ alignItems: 'center', marginTop: 8 }}>
              <NookView
                nook={showcaseNook(product)}
                stats={NO_STATS}
                lighting={lightingForHour(new Date().getHours())}
                petId={petId}
                stage={2}
                width={previewW}
              />
            </View>
            <View style={styles.detailBody}>
              <Text style={styles.detailKind}>
                {product.kind === 'bundle' ? 'SAINT CENTRAL+' : product.kind === 'scene' ? 'SCENE' : (product.group ?? 'DECOR').toUpperCase()}
              </Text>
              <Text accessibilityRole="header" style={styles.detailName}>{product.name}</Text>
              <Text style={styles.detailBlurb}>
                {product.kind === 'bundle'
                  ? 'Support us, the Saint Central team. Get every scene and decor piece, plus anything we add later. Praying and growing your companion always stay free.'
                  : product.kind === 'scene'
                    ? 'A new backdrop for your nook. Cosmetic only; it never changes how your companion grows.'
                    : 'A piece for your nook. Cosmetic only; it never changes how your companion grows.'}
              </Text>
            </View>
            <View style={{ flex: 1 }} />
            {product.interval && product.availableForPurchase && !owned ? (
              <Text accessibilityLabel={saidTerms(product)} style={styles.accountNote}>
                {RENEWAL_TERMS(formatPrice(product))}
              </Text>
            ) : !product.interval && product.availableForPurchase && !owned && !needsAccount ? (
              <Text style={styles.accountNote}>{LICENSE_NOTE}</Text>
            ) : null}
            {owned ? (
              <>
                <View style={[styles.detailBtn, styles.detailBtnOwned]}>
                  <Text style={styles.detailOwnedText}>{product.kind === 'bundle' ? 'You are subscribed' : 'Unlocked'}</Text>
                </View>
                <Pressable
                  onPress={() => { askToDecorate(); onClose(); router.back(); }}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.detailBtn, pressed && { opacity: 0.75 }]}>
                  <Text style={styles.detailBtnText}>Put it in your nook</Text>
                </Pressable>
              </>
            ) : needsAccount ? (
              <>
                <Text style={styles.accountNote}>
                  Purchases need an account so they stay with you, even if you change phones.
                </Text>
                <Pressable
                  onPress={onCreateAccount}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.detailBtn, pressed && { opacity: 0.75 }]}>
                  <Text style={styles.detailBtnText}>Create an account to buy</Text>
                </Pressable>
              </>
            ) : (
              <Pressable
                onPress={() => onBuy(product)}
                disabled={busy || pricesLoading || !product.availableForPurchase}
                accessibilityRole="button"
                accessibilityLabel={product.availableForPurchase ? `Buy ${product.name} for ${saidPrice(product)}` : 'Not available yet'}
                accessibilityState={{ busy: busy || pricesLoading }}
                style={({ pressed }) => [styles.detailBtn, (pressed || busy || !product.availableForPurchase) && { opacity: 0.6 }]}>
                {busy || pricesLoading ? (
                  <ActivityIndicator color={THEME.accentInk} />
                ) : (
                  <Text style={styles.detailBtnText}>
                    {product.availableForPurchase
                      ? `${product.kind === 'bundle' ? 'Get Saint Central+' : 'Buy'} · ${formatPrice(product)}`
                      : 'Not available yet'}
                  </Text>
                )}
              </Pressable>
            )}
          </>
        ) : null}
        </View>
      </Pressable>
    </Modal>
  );
}

export default function StoreScreen() {
  const fontsLoaded = useSaintFonts();
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { catalog, owned, loaded, buying, restoring, pricesLoading, priceError, retryPrices, buy, restore } = useStore();
  const { isGuest, session } = useAuth();
  const [selected, setSelected] = useState<Product | null>(null);
  useSay(priceError);

  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: THEME.bg }} />;

  const onBuy = async (product: Product) => {
    const result = await buy(product.id);
    if (result.ok) authHaptic('success');
    else if (result.message) authHaptic('error');
    if (!result.ok && result.message) Alert.alert('Saint Central+', result.message);
    if (result.ok) Alert.alert(usingTestStore ? 'Test purchase complete' : 'Purchase complete', usingTestStore
      ? 'Simulated checkout completed. Use the native iOS app to activate Saint Central+.'
      : 'Your purchase is being synced to your account.');
  };

  const onRestore = async () => {
    const result = await restore();
    if (result.ok && result.active === false) Alert.alert('Restore purchases', 'No active subscription was found for this account.');
    else if (result.ok) Alert.alert('Purchases checked', 'Your subscription has been checked and your account is being updated.');
    else if (result.message) Alert.alert('Restore purchases', result.message);
  };

  const bundle = catalog.find(p => p.id === PLUS_PRODUCT);
  const scenes = catalog.filter(p => p.kind === 'scene');
  const items = catalog.filter(p => p.kind === 'item');
  const hasPlus = owned.has(PLUS_PRODUCT);
  const selectedProduct = selected ? catalog.find(product => product.id === selected.id) ?? null : null;

  const renderRow = (p: Product) => (
    <ProductRow key={p.id} product={p} owned={owns(owned, p.id)} onOpen={() => setSelected(p)} />
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={{ paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Back">
            <BackIcon size={15} color={THEME.ink} />
          </Pressable>
        </View>
        <View style={{ paddingHorizontal: 22 }}>
          <Text accessibilityRole="header" style={styles.title}>
            Nook <Text style={styles.titleItalic}>store</Text>
          </Text>
          <Text style={styles.subtitle}>
            Cosmetics for your nook. Praying and growing your companion always stay free.
          </Text>
        </View>

        {usingTestStore ? (
          <View style={styles.accountBanner}>
            <Text style={styles.accountBannerTitle}>Test checkout · no real charges</Text>
            <Text style={styles.accountBannerBody}>Try a successful purchase, a failed payment, or cancel checkout.</Text>
          </View>
        ) : null}

        {isGuest ? (
          <Pressable
            onPress={() => router.push('/createAccount')}
            accessibilityRole="button"
            style={({ pressed }) => [styles.accountBanner, pressed && { opacity: 0.85 }]}>
            <Text style={styles.accountBannerTitle}>Create an account to buy</Text>
            <Text style={styles.accountBannerBody}>
              Purchases are tied to your account, so they stay with you if you change phones. Your prayers and companion come along.
            </Text>
          </Pressable>
        ) : null}

        {bundle ? (
          <Pressable
            onPress={() => {
              if (isGuest || !session) router.push('/createAccount');
              else if (hasPlus) setSelected(bundle);
              else if (!bundle.availableForPurchase) retryPrices();
              else onBuy(bundle);
            }}
            disabled={buying !== null || restoring || (!hasPlus && !isGuest && !!session && pricesLoading)}
            accessibilityRole="button"
            // what it costs and that it renews have to be heard before it is pressed, just as they are seen
            accessibilityLabel={`Saint Central+. Every scene and decor piece. ${
              buying === PLUS_PRODUCT ? 'Opening checkout'
                : hasPlus ? 'You are subscribed. Thank you!'
                  : isGuest ? 'Create an account to subscribe'
                    : bundle.availableForPurchase ? `Subscribe for ${saidPrice(bundle)}. Renews until you cancel. Opens checkout`
                      : pricesLoading ? 'Loading price' : 'Retry checkout'}`}
            style={({ pressed }) => [styles.bundle, pressed && { opacity: 0.9 }]}>
            <Text style={styles.bundleTag}>SAINT CENTRAL+</Text>
            <Text style={styles.bundleTitle}>Every scene and decor piece</Text>
            <Text style={styles.bundleBody}>
              Support us, the Saint Central team. Unlock every scene and decor piece now, and anything we add later.
            </Text>
            <View style={styles.bundleBtn}>
              <Text style={styles.bundleBtnText}>
                {buying === PLUS_PRODUCT ? 'Opening checkout…' : hasPlus ? 'You are subscribed. Thank you!' : isGuest ? 'Create an account to subscribe' : bundle.availableForPurchase ? `Subscribe · ${formatPrice(bundle)}` : pricesLoading ? 'Loading price…' : 'Retry checkout'}
              </Text>
            </View>
          </Pressable>
        ) : null}

        {bundle && !hasPlus && !isGuest && bundle.availableForPurchase ? (
          <Text accessibilityLabel={saidTerms(bundle)} style={[styles.accountNote, styles.renewalNote]}>{RENEWAL_TERMS(formatPrice(bundle))}</Text>
        ) : null}

        {bundle && priceError && !hasPlus && !isGuest ? (
          <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.accountNote, { marginHorizontal: 22, marginTop: 10 }]}>{priceError}</Text>
        ) : null}

        <Text accessibilityRole="header" style={styles.section}>SCENES</Text>
        <View style={styles.list}>{scenes.map(renderRow)}</View>

        <Text accessibilityRole="header" style={styles.section}>DECOR</Text>
        <View style={styles.list}>{items.map(renderRow)}</View>

        <View style={{ alignItems: 'center', marginTop: 24 }}>
          <Pressable onPress={onRestore} disabled={restoring || buying !== null} accessibilityRole="button" style={({ pressed }) => [(pressed || restoring) && { opacity: 0.6 }]}>
            <Text style={styles.restore}>{restoring ? 'Restoring…' : loaded ? 'Restore purchases' : 'Loading…'}</Text>
          </Pressable>
        </View>
        <Text style={[styles.accountNote, styles.renewalNote]}>{LICENSE_NOTE}</Text>
        <LegalLinks />
      </ScrollView>

      <ProductDetail
        product={selectedProduct}
        owned={selectedProduct ? owns(owned, selectedProduct.id) : false}
        busy={buying !== null || restoring}
        pricesLoading={pricesLoading}
        needsAccount={isGuest || !session}
        onClose={() => setSelected(null)}
        onBuy={onBuy}
        onCreateAccount={() => {
          setSelected(null);
          router.push('/createAccount');
        }}
      />
    </SafeAreaView>
  );
}

const makeStyles = (THEME: Theme) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.bg },
  topRow: { paddingHorizontal: 22, paddingTop: 10, paddingBottom: 6 },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: THEME.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: THEME.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeX: { color: THEME.ink, fontSize: 24, lineHeight: 26 },
  title: { fontFamily: FONTS.display, fontSize: 40, lineHeight: 44, color: THEME.ink, marginTop: 14 },
  titleItalic: { fontFamily: FONTS.display, color: THEME.accent },
  subtitle: { fontFamily: FONTS.body, fontSize: 14, lineHeight: 20, color: THEME.muted, marginTop: 8 },
  bundle: {
    marginHorizontal: 22,
    marginTop: 22,
    padding: 18,
    borderRadius: 22,
    backgroundColor: THEME.cardDark,
    gap: 6,
  },
  bundleTag: { fontFamily: FONTS.bodySemi, fontSize: 11, letterSpacing: 1.6, color: THEME.accent },
  bundleTitle: { fontFamily: FONTS.displaySemi, fontSize: 22, color: THEME.cardDarkInk },
  bundleBody: { fontFamily: FONTS.body, fontSize: 13, lineHeight: 19, color: THEME.cardDarkInk, opacity: 0.8 },
  bundleBtn: {
    marginTop: 10,
    height: 46,
    borderRadius: 999,
    backgroundColor: THEME.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bundleBtnText: { fontFamily: FONTS.bodyBold, fontSize: 14, color: THEME.accentInk },
  section: {
    marginTop: 26,
    marginBottom: 10,
    paddingHorizontal: 22,
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    letterSpacing: 1.6,
    color: THEME.accent,
  },
  list: { paddingHorizontal: 22, gap: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: THEME.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: THEME.line,
  },
  swatch: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: THEME.bgSoft,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: THEME.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowName: { fontFamily: FONTS.bodySemi, fontSize: 15, color: THEME.ink },
  rowSub: { fontFamily: FONTS.body, fontSize: 12, color: THEME.muted, marginTop: 2 },
  pricePill: {
    minWidth: 64,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: THEME.pillBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priceText: { fontFamily: FONTS.bodySemi, fontSize: 13, color: THEME.pillInk },
  owned: { fontFamily: FONTS.bodySemi, fontSize: 13, color: THEME.accent, paddingHorizontal: 8 },
  restore: { fontFamily: FONTS.bodySemi, fontSize: 13, letterSpacing: 0.4, color: THEME.accent },

  accountBanner: {
    marginHorizontal: 22,
    marginTop: 18,
    padding: 14,
    borderRadius: 16,
    backgroundColor: THEME.pillBg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: THEME.line,
    gap: 4,
  },
  accountBannerTitle: { fontFamily: FONTS.bodyBold, fontSize: 14, color: THEME.pillInk },
  accountBannerBody: { fontFamily: FONTS.body, fontSize: 12.5, lineHeight: 18, color: THEME.pillInk, opacity: 0.85 },
  renewalNote: { marginHorizontal: 22, marginTop: 10, marginBottom: 0, fontSize: 11.5, lineHeight: 16 },
  accountNote: { fontFamily: FONTS.body, fontSize: 13, lineHeight: 19, color: THEME.muted, textAlign: 'center', marginBottom: 12 },
  detail: { flex: 1, backgroundColor: THEME.bg, paddingHorizontal: 22 },
  detailContent: { flex: 1 },
  detailTop: { flexDirection: 'row', justifyContent: 'flex-start' },
  detailBody: { marginTop: 18, gap: 6 },
  detailKind: { fontFamily: FONTS.bodySemi, fontSize: 11, letterSpacing: 1.6, color: THEME.accent },
  detailName: { fontFamily: FONTS.displaySemi, fontSize: 30, lineHeight: 34, color: THEME.ink },
  detailBlurb: { fontFamily: FONTS.body, fontSize: 14, lineHeight: 20, color: THEME.muted },
  detailBtn: {
    height: 54,
    borderRadius: 999,
    backgroundColor: THEME.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailBtnOwned: { backgroundColor: THEME.pillBg },
  detailBtnText: { fontFamily: FONTS.bodyBold, fontSize: 16, color: THEME.accentInk },
  detailOwnedText: { fontFamily: FONTS.bodySemi, fontSize: 15, color: THEME.pillInk },
});
