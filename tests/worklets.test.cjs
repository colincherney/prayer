/* global __dirname */
// What runs on the phone's drawing thread (a "worklet") can only call functions that were made for it. The React Compiler
// takes a small function that needs nothing around it, such as the `l => l.id` of a `.map(l => l.id)`, out of the place where
// it stands and puts it at the top of the file, and from there the drawing thread can not call it: the app closes. A browser
// has one thread and shows nothing of it, so here the files are built as for an iPhone and looked at.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const babel = require('@babel/core');

const root = path.join(__dirname, '..');
const preset = require.resolve('babel-preset-expo', { paths: [root] });
const caller = { name: 'metro', bundler: 'metro', platform: 'ios', engine: 'hermes', isServer: false, isReactServer: false, isNodeModule: false, isDev: false, projectRoot: root, supportsReactCompiler: true, supportsStaticESM: true, routerRoot: 'src/app' };

/** The file as the iPhone gets it. */
const build = (source, filename) => babel.transformSync(source, { filename, cwd: root, root, babelrc: false, configFile: false, compact: false, caller, presets: [[preset, {}]] }).code;

/** The code of each worklet in a built file, as the drawing thread gets it. */
function worklets(code) {
  const found = [];
  babel.traverse(babel.parseSync(code, { babelrc: false, configFile: false }), {
    VariableDeclarator({ node }) {
      if (!/^_worklet_\d+_init_data$/.test(node.id.name ?? '')) return;
      const text = node.init.properties.find(p => p.key.name === 'code').value;
      found.push(text.value ?? text.quasis[0].value.cooked);
    },
  });
  return found;
}
const movedOut = code => worklets(code).filter(w => /\b_temp\d*\b/.test(w));

const STARTS = /^(useAnimated(Style|Props|Reaction|ScrollHandler)|useDerivedValue|useFrameCallback|runOnUI|scheduleOnUI|on(Begin|Start|Update|Change|End|Finalize|TouchesDown|TouchesMove|TouchesUp|TouchesCancelled))$/;

/** Whether a file has a function inside something that runs on the drawing thread: only there can one be taken out. */
function functionInside(source, filename) {
  const ast = babel.parseSync(source, { filename, babelrc: false, configFile: false, parserOpts: { plugins: ['typescript', 'jsx'] } });
  let inside = false;
  babel.traverse(ast, {
    Function(at) {
      if (inside) return;
      for (let up = at.getFunctionParent(); up; up = up.getFunctionParent()) {
        const callee = up.parent.type === 'CallExpression' && up.key !== 'callee' ? up.parent.callee : null;
        const name = callee?.type === 'MemberExpression' ? callee.property.name : callee?.name;
        if (STARTS.test(name ?? '') || up.node.body.directives?.some(d => d.value.value === 'worklet')) { inside = true; return; }
      }
    },
  });
  return inside;
}

function sources(dir = path.join(root, 'src'), out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) sources(full, out);
    else if (/\.tsx?$/.test(entry.name) && !/Html\.ts$/.test(entry.name)) out.push(full);
  }
  return out;
}

/** (A file that is there, because the plugin opens it. What is built is the text below.) */
const HERE = path.join(root, 'src/components/pets/quests/Road.tsx');

test('the check sees a function that was taken out, and one that is made for the drawing thread is fine', () => {
  const page = list => `
    import { useAnimatedReaction } from 'react-native-reanimated';
    export function Page({ scroll, lines }) {
      useAnimatedReaction(() => ${list}, () => {});
      return null;
    }`;
  const bad = page('lines.filter(l => l.y > scroll.get()).map(l => l.id).join()');
  assert.ok(functionInside(bad, HERE));
  assert.equal(movedOut(build(bad, HERE)).length, 1);
  const good = build(page('lines.filter(l => l.y > scroll.get()).join()'), HERE);
  assert.equal(worklets(good).length, 2);
  assert.equal(movedOut(good).length, 0);
});

test('nothing that runs on the drawing thread calls a function that the React Compiler took out of it', () => {
  const files = sources()
    .map(file => ({ file, source: fs.readFileSync(file, 'utf8') }))
    .filter(({ source }) => /react-native-(reanimated|worklets|gesture-handler)|'worklet'/.test(source))
    .filter(({ file, source }) => functionInside(source, file));
  assert.ok(files.length > 5, `only ${files.length} files to look at: is the search still right?`);
  const wrong = files.flatMap(({ file, source }) => movedOut(build(source, file)).map(w => `${path.relative(root, file)}: ${w.slice(0, 300)}`));
  assert.deepEqual(wrong, []);
});
