// A broken experiment must not take the app down (src/experiments/safety.tsx).
// Every Labs screen has an error page of its own, every Labs page that stands in for one of the app's own falls back
// to it, and the experiment's switch goes off with a note of what went wrong.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const { makeWorld } = require('./helpers/labsHarness.cjs');

const root = path.join(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const PHONE = { width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false, questsDone: 1, event: false, tiny: true };
const quietly = async fn => {
  const warn = console.warn;
  const said = [];
  console.warn = (...a) => said.push(a.join(' '));
  try {
    await fn();
  } finally {
    console.warn = warn;
  }
  return said;
};
function Broken() {
  throw new Error('the roof fell in');
}

test('safety: every Labs screen shows its own error page if it fails', () => {
  const dir = path.join(root, 'src/app/labs');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.tsx'));
  assert.ok(files.length >= 24, `found ${files.length} Labs screens`);
  for (const gone of ['advent.tsx', 'morning.tsx', 'night.tsx']) assert.ok(!files.includes(gone), `${gone} was removed and is back`);
  for (const f of files) assert.match(fs.readFileSync(path.join(dir, f), 'utf8'), /export \{ LabsError as ErrorBoundary \} from '@\/experiments\/safety';/, `${f} does not export the Labs error page`);
});

test('safety: wherever one of the app\'s own screens draws a Labs page, the app\'s own page is the fallback', () => {
  const files = [];
  const walk = dir => {
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f);
      if (fs.statSync(p).isDirectory()) {
        if (!/[\\/]src[\\/](experiments|app[\\/]labs)$/.test(p)) walk(p);
      } else if (/\.tsx$/.test(f)) files.push(p);
    }
  };
  walk(path.join(root, 'src'));
  let drawn = 0;
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    if (!text.includes("'@/experiments/")) continue;
    const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    // the Labs components this file imports (capital first letter), other than the boundary itself
    const labs = new Set();
    for (const st of sf.statements) {
      if (!ts.isImportDeclaration(st) || !st.moduleSpecifier.text.startsWith('@/experiments/') || !st.importClause?.namedBindings || !ts.isNamedImports(st.importClause.namedBindings)) continue;
      for (const el of st.importClause.namedBindings.elements) if (/^[A-Z][a-z]/.test(el.name.text) && el.name.text !== 'ExperimentBoundary' && !el.isTypeOnly) labs.add(el.name.text);
    }
    const visit = node => {
      if ((ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) && ts.isIdentifier(node.tagName) && labs.has(node.tagName.text)) {
        drawn++;
        let up = node.parent;
        let safe = false;
        while (up && !safe) {
          if (ts.isJsxElement(up) && up.openingElement.tagName.getText() === 'ExperimentBoundary') safe = true;
          up = up.parent;
        }
        const line = sf.getLineAndCharacterOfPosition(node.getStart()).line + 1;
        assert.ok(safe, `${path.relative(root, file)}:${line} draws <${node.tagName.text}> with no ExperimentBoundary round it`);
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
  }
  assert.ok(drawn >= 5, `found ${drawn} Labs pages drawn by the app's own screens (the two Home pages, the two Pray pages, the dock)`);
});

test('safety: a Labs page that fails gives way to the app\'s own page, and its switch goes off with a note', async () => {
  const storage = {};
  const w = makeWorld({ ...PHONE, storage });
  const h = w.React.createElement;
  const flags = w.load(path.join(root, 'src/experiments/flags.ts'));
  const { ExperimentBoundary } = w.load(path.join(root, 'src/experiments/safety.tsx'));
  flags.setFlag('hoursHome', true);
  // something else on screen that follows the switch, as the tab itself does
  const sample = path.join(fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'labs-safety-')), 'Follows.tsx');
  fs.writeFileSync(sample, "import { useBroken, useFlag } from '@/experiments/flags';\nexport function Follows() { const on = useFlag('hoursHome'); const broken = useBroken(); return on ? ' [switch on]' : ` [switch off: ${broken.hoursHome ?? 'no note'}]`; }\n");
  fs.mkdirSync(path.join(root, 'tests/.tmp'), { recursive: true });
  const inRepo = path.join(root, 'tests/.tmp/Follows.tsx');
  fs.copyFileSync(sample, inRepo);
  let text = '';
  let said = [];
  try {
    const { Follows } = w.load(inRepo);
    said = await quietly(async () => {
      text = await w.mount('a page that fails', h(w.React.Fragment, null, h(ExperimentBoundary, { flag: 'hoursHome', fallback: 'the app’s own page' }, 'the new page', h(Broken)), h(Follows)));
    });
  } finally {
    fs.rmSync(path.join(root, 'tests/.tmp'), { recursive: true, force: true });
    fs.rmSync(path.dirname(sample), { recursive: true, force: true });
  }
  assert.deepEqual(w.problems, []);
  assert.equal(text, 'the app’s own page [switch off: the roof fell in]');
  assert.equal(flags.isFlagOn('hoursHome'), false);
  assert.deepEqual(JSON.parse(storage['saint.labs.broken']), { hoursHome: 'the roof fell in' });
  assert.equal(JSON.parse(storage['saint.labs.flags']).hoursHome, false);
  assert.ok(said.some(s => s.includes('[labs] hoursHome failed')), said.join('\n'));
  // switching it on again is a fresh try
  flags.setFlag('hoursHome', true);
  assert.deepEqual(JSON.parse(storage['saint.labs.broken']), {});
  assert.equal(flags.isFlagOn('hoursHome'), true);
});

test('safety: a page that works is left alone, and a piece with no switch of its own just steps aside', async () => {
  const w = makeWorld({ ...PHONE, storage: {} });
  const h = w.React.createElement;
  const flags = w.load(path.join(root, 'src/experiments/flags.ts'));
  const { ExperimentBoundary } = w.load(path.join(root, 'src/experiments/safety.tsx'));
  flags.setFlag('islandHome', true);
  const fine = await w.mount('a page that works', h(ExperimentBoundary, { flag: 'islandHome', fallback: 'the app’s own page' }, 'the new page'));
  assert.equal(fine, 'the new page');
  assert.equal(flags.isFlagOn('islandHome'), true);
  let text = 'unset';
  await quietly(async () => {
    text = await w.mount('the dock fails', h(w.React.Fragment, null, 'the Pray page', h(ExperimentBoundary, { fallback: null }, h(Broken))));
  });
  assert.equal(text, 'the Pray page');
  assert.equal(flags.isFlagOn('islandHome'), true, 'a piece with no switch turns nothing off');
  assert.deepEqual(w.problems, []);
});

test('safety: the Labs error page says what happened, turns the switch off, and both its buttons work', async () => {
  const storage = {};
  const w = makeWorld({ ...PHONE, storage, path: '/labs/letter' });
  const h = w.React.createElement;
  const flags = w.load(path.join(root, 'src/experiments/flags.ts'));
  const { LabsError } = w.load(path.join(root, 'src/experiments/safety.tsx'));
  flags.setFlag('letterShare', true);
  assert.equal(flags.shareRoute(), '/labs/letter');
  let tries = 0;
  let text = '';
  await quietly(async () => {
    text = await w.mount('the letter failed', h(LabsError, { error: new Error('ink ran out'), retry: async () => void tries++ }), { presses: 6 });
  });
  assert.deepEqual(w.problems, []);
  assert.match(text, /This page hit a problem/);
  assert.match(text, /Its switch has been turned off/);
  assert.match(text, /ink ran out/);
  assert.equal(tries, 3, 'Try again was pressed three times');
  assert.equal(flags.isFlagOn('letterShare'), false);
  assert.equal(flags.shareRoute(), '/prayerRequest', 'the app’s own button leads to the app’s own page again');
  assert.deepEqual(JSON.parse(storage['saint.labs.broken']), { letterShare: 'ink ran out' });

  // opened from Labs with its switch off: nothing to turn off, but the Labs list still gets the note
  const w2 = makeWorld({ ...PHONE, storage: {}, path: '/labs/well' });
  const flags2 = w2.load(path.join(root, 'src/experiments/flags.ts'));
  const safety2 = w2.load(path.join(root, 'src/experiments/safety.tsx'));
  let text2 = '';
  await quietly(async () => {
    text2 = await w2.mount('the well failed', w2.React.createElement(safety2.LabsError, { error: 'a string, not an Error', retry: async () => {} }));
  });
  assert.match(text2, /Nothing else in the app is affected\./);
  assert.doesNotMatch(text2, /switch has been turned off/);
  assert.match(text2, /a string, not an Error/);
  assert.equal(flags2.isFlagOn('theWell'), false);
});

test('safety: what failed last time stays switched off when the app is opened again', async () => {
  const storage = { 'saint.labs.flags': JSON.stringify({ prayDrawer: true, theWell: true }), 'saint.labs.broken': JSON.stringify({ prayDrawer: 'it fell over', junk: 7 }) };
  const w = makeWorld({ ...PHONE, storage });
  const flags = w.load(path.join(root, 'src/experiments/flags.ts'));
  const sample = path.join(root, 'tests/.tmp2');
  fs.mkdirSync(sample, { recursive: true });
  fs.writeFileSync(path.join(sample, 'Shows.tsx'), "import { useBroken, useFlags } from '@/experiments/flags';\nexport function Shows() { const f = useFlags(); const b = useBroken(); return `drawer ${f.prayDrawer ? 'on' : 'off'}, well ${f.theWell ? 'on' : 'off'}, notes ${Object.keys(b).join(',')}`; }\n");
  let text = '';
  try {
    const { Shows } = w.load(path.join(sample, 'Shows.tsx'));
    text = await w.mount('next launch', w.React.createElement(Shows));
  } finally {
    fs.rmSync(sample, { recursive: true, force: true });
  }
  assert.equal(text, 'drawer off, well on, notes prayDrawer');
  assert.equal(flags.isFlagOn('prayDrawer'), false);
});
