// Keeps two things true that a new color or a new button could quietly break: the words in every theme and wallpaper
// can be read (WCAG 1.4.3, 4.5 to 1), and everything that can be tapped or typed in says what it is to VoiceOver and
// TalkBack (4.1.2). It reads the source, so it can't tell whether a name is a good one: docs/accessibility-2026-12-30.md
// has the test to do by hand on a phone.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const SAINT = path.join(SRC, 'components', 'saint');

const cache = new Map();
const nothing = new Proxy({}, { get: (_t, k) => (k === '__esModule' ? true : () => new Proxy({}, { get: () => () => null })) });
function load(name) {
  if (cache.has(name)) return cache.get(name).exports;
  const mod = { exports: {} };
  cache.set(name, mod);
  const file = ['.ts', '.tsx'].map(e => path.join(SAINT, name + e)).find(f => fs.existsSync(f));
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React },
  }).outputText;
  new Function('require', 'module', 'exports', js)(id => {
    if (id === 'react') return require('react');
    return ['./contrast', './theme', './prayerRoom', './monthlyRooms'].includes(id) ? load(id.slice(2)) : nothing;
  }, mod, mod.exports);
  return mod.exports;
}
const { contrast } = load('contrast');
const { THEMES, legible, relativeLuminance } = load('theme');
const { PRAYER_ROOMS } = load('prayerRoom');

test('contrast measures what WCAG measures', () => {
  assert.equal(contrast('#000000', '#ffffff').toFixed(1), '21.0');
  assert.equal(contrast('#777777', '#ffffff').toFixed(2), '4.48');
});

for (const [name, t] of Object.entries(THEMES)) {
  test(`the words can be read in the ${name} theme`, () => {
    for (const ground of ['bg', 'bgSoft', 'surface']) {
      for (const words of ['ink', 'inkSoft', 'muted', 'accent']) {
        const got = contrast(t[words], t[ground], t.bg);
        assert.ok(got >= 4.5, `${words} on ${ground} is ${got.toFixed(2)}`);
      }
    }
    assert.ok(contrast(t.accentInk, t.accent) >= 4.5, 'words on an accent button');
    assert.ok(contrast(t.pillInk, t.pillBg, t.bg) >= 4.5, 'words on a pill');
  });
}

for (const [name, p] of Object.entries(PRAYER_ROOMS)) {
  test(`the words can be read on the ${name} wallpaper`, () => {
    for (const words of ['ink', 'inkSoft', 'muted', 'accent']) {
      const got = contrast(p[words], p.bg);
      assert.ok(got >= 4.5, `${words} is ${got.toFixed(2)}`);
    }
    // The same step the app takes when a wallpaper colors every screen (roomToTheme in theme.ts).
    const t = legible({ ...p, accentInk: relativeLuminance(p.accent) > 0.6 ? p.cardLightInk : p.cardDarkInk });
    for (const words of ['inkSoft', 'muted', 'accent']) {
      const got = contrast(t[words], t.surface, t.bg);
      assert.ok(got >= 4.5, `${words} on a card is ${got.toFixed(2)}`);
    }
    assert.ok(contrast(t.accentInk, t.accent) >= 4.5, 'words on an accent button');
    assert.ok(contrast(t.pillInk, t.pillBg, t.bg) >= 4.5, 'words on a pill');
  });
}

/** Web-only files, and the Labs chips in EventScreen that only a development build shows. */
const SKIP = /\.web\.tsx$|components\/ui\/collapsible|components\/winter\/EventScreen/;
const PRESSES = /^(Pressable|PressScale|TouchableOpacity|AnimatedPressable|HapticPressable)$/;
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(f => {
  const p = path.join(dir, f.name);
  return f.isDirectory() ? walk(p) : p.endsWith('.tsx') && !SKIP.test(p) ? [p] : [];
});

test('everything that can be tapped has a role and a name, and every field has a label', () => {
  const missing = [];
  for (const file of walk(SRC)) {
    const src = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const visit = n => {
      if (ts.isJsxElement(n) || ts.isJsxSelfClosingElement(n)) {
        const open = ts.isJsxElement(n) ? n.openingElement : n;
        const tag = open.tagName.getText();
        const has = new Map();
        let spread = false;
        for (const a of open.attributes.properties) {
          if (ts.isJsxSpreadAttribute(a)) spread = true;
          else has.set(a.name.getText(), a.initializer ? a.initializer.getText() : 'true');
        }
        const hidden = has.get('accessible') === '{false}' || has.has('accessibilityElementsHidden') || has.has('aria-hidden');
        const at = `${path.relative(ROOT, file)}:${src.getLineAndCharacterOfPosition(n.getStart()).line + 1}`;
        const words = /<(Animated\.)?(Text|Label|Pill|Title)\b/.test(n.getText().slice(open.getText().length));
        if (PRESSES.test(tag) && !spread && !hidden) {
          if (!has.has('accessibilityRole') && !has.has('role')) missing.push(`${at} ${tag} has no role`);
          if (!has.has('accessibilityLabel') && !has.has('aria-label') && !words) missing.push(`${at} ${tag} has no name`);
        }
        if (/TextInput$/.test(tag) && !spread && !has.has('accessibilityLabel')) missing.push(`${at} ${tag} has no label`);
      }
      ts.forEachChild(n, visit);
    };
    visit(src);
  }
  assert.deepEqual(missing, []);
});
