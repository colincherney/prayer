// Nothing in the Labs screens may call an ordinary function on the UI thread.
// Animated styles and props, derived values, gesture callbacks and "when it finishes" callbacks all run there, and a
// plain JS function called from one of them throws on that thread, which closes the app (this is what crashed the
// Pilgrim's map). A function is allowed there if it is one of Reanimated's own, a Math/string/array built-in, or is
// marked 'worklet' where it is written. Anything else must be worked out outside the animation, or sent back with
// scheduleOnRN.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const HOOKS = new Set(['useAnimatedStyle', 'useAnimatedProps', 'useDerivedValue', 'useAnimatedReaction', 'useAnimatedScrollHandler', 'useFrameCallback']);
const GESTURE = new Set(['onBegin', 'onStart', 'onUpdate', 'onChange', 'onEnd', 'onFinalize', 'onTouchesDown', 'onTouchesMove', 'onTouchesUp', 'onTouchesCancelled']);
const SAFE_FN = new Set(['interpolate', 'interpolateColor', 'withTiming', 'withSpring', 'withDelay', 'withSequence', 'withRepeat', 'withDecay', 'cancelAnimation', 'scheduleOnRN', 'runOnJS', 'clamp', 'String', 'Number', 'Boolean', 'parseFloat', 'parseInt', 'isNaN', 'measure', 'scrollTo']);
const SAFE_OBJ = new Set(['Math', 'Easing', 'Number', 'JSON', 'Object', 'Array', 'Extrapolation']);
const SAFE_METHOD = new Set(['get', 'set', 'modify', 'toFixed', 'map', 'filter', 'slice', 'join', 'includes', 'indexOf', 'push', 'forEach', 'reduce', 'concat', 'toString', 'padStart', 'some', 'every', 'find']);

const isFn = x => !!x && (ts.isArrowFunction(x) || ts.isFunctionExpression(x));
const parse = file => ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.ES2022, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);

/** The names of the functions in a file that begin with the 'worklet' directive. */
const workletCache = new Map();
function workletsIn(file) {
  if (workletCache.has(file)) return workletCache.get(file);
  const found = new Set();
  const visit = node => {
    let name = null;
    let body = null;
    if (ts.isFunctionDeclaration(node) && node.name) [name, body] = [node.name.text, node.body];
    else if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && isFn(node.initializer)) [name, body] = [node.name.text, node.initializer.body];
    const first = body && ts.isBlock(body) ? body.statements[0] : null;
    if (name && first && ts.isExpressionStatement(first) && ts.isStringLiteral(first.expression) && first.expression.text === 'worklet') found.add(name);
    ts.forEachChild(node, visit);
  };
  visit(parse(file));
  workletCache.set(file, found);
  return found;
}

function resolve(from, spec) {
  const base = spec.startsWith('@/') ? path.join(root, 'src', spec.slice(2)) : spec.startsWith('.') ? path.join(path.dirname(from), spec) : null;
  if (!base) return null;
  for (const ext of ['', '.ts', '.tsx', '/index.ts', '/index.tsx']) if (fs.existsSync(base + ext) && fs.statSync(base + ext).isFile()) return base + ext;
  return null;
}

/** Every call to a function that is not safe on the UI thread, made from code that runs there. */
function unsafeCalls(file) {
  const sf = parse(file);
  const local = workletsIn(file);
  // imported name -> the file it comes from
  const imported = new Map();
  for (const st of sf.statements) {
    if (!ts.isImportDeclaration(st) || !st.importClause || !st.importClause.namedBindings || !ts.isNamedImports(st.importClause.namedBindings)) continue;
    const target = resolve(file, st.moduleSpecifier.text);
    if (target) for (const el of st.importClause.namedBindings.elements) imported.set(el.name.text, { file: target, name: (el.propertyName ?? el.name).text });
  }
  const safe = name => SAFE_FN.has(name) || local.has(name) || (imported.has(name) && workletsIn(imported.get(name).file).has(imported.get(name).name));
  const out = [];
  const line = node => sf.getLineAndCharacterOfPosition(node.getStart()).line + 1;
  const check = (fn, where) => {
    const inner = node => {
      if (ts.isCallExpression(node)) {
        const c = node.expression;
        let ok = false;
        if (ts.isIdentifier(c)) ok = safe(c.text);
        else if (ts.isPropertyAccessExpression(c)) ok = SAFE_METHOD.has(c.name.text) || (ts.isIdentifier(c.expression) && SAFE_OBJ.has(c.expression.text));
        if (!ok) out.push(`${path.relative(root, file).replace(/\\/g, '/')}:${line(node)} calls ${c.getText().slice(0, 50)} inside ${where}`);
        // What is handed to scheduleOnRN / runOnJS runs on the JS thread again, so it is not looked into. But it has
        // to be a function that was made on the JS thread (a name), not one written inline here: that one would be
        // made on the UI thread and cannot be sent back. The other arguments are worked out here, so they are checked.
        if (ts.isIdentifier(c) && (c.text === 'scheduleOnRN' || c.text === 'runOnJS')) {
          const [first, ...rest] = node.arguments;
          if (!first || !ts.isIdentifier(first)) out.push(`${path.relative(root, file).replace(/\\/g, '/')}:${line(node)} hands ${c.text} a function written inline inside ${where}`);
          rest.forEach(inner);
          return;
        }
      }
      ts.forEachChild(node, inner);
    };
    inner(fn.body);
  };
  const visit = node => {
    if (ts.isCallExpression(node)) {
      const c = node.expression;
      const [a, b] = node.arguments;
      if (ts.isIdentifier(c) && HOOKS.has(c.text) && isFn(a)) check(a, c.text);
      if (ts.isIdentifier(c) && c.text === 'useAnimatedReaction' && isFn(b)) check(b, 'useAnimatedReaction');
      if (ts.isPropertyAccessExpression(c) && GESTURE.has(c.name.text) && /Gesture\./.test(c.getText()) && isFn(a)) check(a, `a gesture's ${c.name.text}`);
      if (ts.isIdentifier(c) && /^with(Timing|Spring|Decay|Repeat|Delay|Sequence)$/.test(c.text)) node.arguments.filter(isFn).forEach(f => check(f, `a ${c.text} callback`));
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

const files = [];
const walk = dir => {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (/\.tsx?$/.test(f)) files.push(p);
  }
};
walk(path.join(root, 'src/experiments'));
walk(path.join(root, 'src/app/labs'));

test('labs: no ordinary function is called on the UI thread', () => {
  assert.ok(files.length > 40, `found ${files.length} Labs files`);
  const bad = files.flatMap(unsafeCalls);
  assert.deepEqual(bad, [], `\n${bad.join('\n')}\nWork the value out before the animation, mark the function 'worklet', or send the call back with scheduleOnRN.`);
});

test('labs: the check itself catches the mistake that crashed the Pilgrim\'s map', () => {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'worklet-check-'));
  const file = path.join(dir, 'sample.tsx');
  fs.writeFileSync(
    file,
    [
      "import { useAnimatedStyle, withTiming } from 'react-native-reanimated';",
      "import { scheduleOnRN } from 'react-native-worklets';",
      'const plain = (n: number) => n * 2;',
      "function fine(n: number) { 'worklet'; return n * 2; }",
      'export function Sample({ v, done }: { v: { get(): number; set(n: number): void }; done: () => void }) {',
      '  const bad = useAnimatedStyle(() => ({ transform: [{ translateY: v.get() - plain(4) }] }));',
      '  const good = useAnimatedStyle(() => ({ transform: [{ translateY: Math.round(v.get()) - fine(4) }] }));',
      '  v.set(withTiming(1, { duration: 200 }, () => { done(); }));',
      '  v.set(withTiming(2, { duration: 200 }, () => { scheduleOnRN(() => done()); }));',
      '  v.set(withTiming(3, { duration: 200 }, () => { scheduleOnRN(done, plain(1)); }));',
      '  v.set(withTiming(4, { duration: 200 }, () => { scheduleOnRN(done, fine(1), v.get()); }));',
      '  return [bad, good];',
      '}',
    ].join('\n'),
  );
  const found = unsafeCalls(file);
  fs.rmSync(dir, { recursive: true, force: true });
  assert.equal(found.length, 4, found.join('\n'));
  assert.match(found[0], /calls plain inside useAnimatedStyle/);
  assert.match(found[1], /calls done inside a withTiming callback/);
  assert.match(found[2], /hands scheduleOnRN a function written inline inside a withTiming callback/);
  assert.match(found[3], /calls plain inside a withTiming callback/);
});
