'use strict';

// A very small React, enough to run a screen past its first frame in a test: state, effects, memo, refs, context
// and external stores. It exists because the real one needs a DOM (or a phone) to run effects, and effects are where
// screens load what they saved and start their timers. It draws the whole tree again whenever state changes, runs
// effects after each pass, and gives up (and says so) if a screen never stops re-drawing itself, which on a phone is
// the "Maximum update depth exceeded" error.
//
// Class components are run only as far as error boundaries need: render, setState, getDerivedStateFromError,
// componentDidCatch and componentWillUnmount.
//
// Elements are made by the real React.createElement, so JSX, keys, Children and cloneElement behave as usual.
const React = require('react');

const MAX_PASSES = 40;
const MAX_SELF_RENDERS = 25;

function createRuntime(report, onPass = () => {}) {
  /** path -> { hooks, seen } for every component now on screen */
  const instances = new Map();
  let current = null;
  let dirty = false;
  let pendingEffects = [];
  let pass = 0;

  const changed = (a, b) => !a || !b || a.length !== b.length || a.some((x, i) => !Object.is(x, b[i]));
  function hook(make) {
    const inst = current;
    if (!inst) throw new Error('A hook was called outside a component');
    const i = inst.cursor++;
    if (i >= inst.hooks.length) {
      if (inst.mounted) throw new Error(`${inst.name} called more hooks than on its last draw (hooks must not be conditional)`);
      inst.hooks.push(make());
    }
    return inst.hooks[i];
  }

  class Component {
    constructor(props) {
      this.props = props;
    }
    setState(next) {
      const patch = typeof next === 'function' ? next(this.state, this.props) : next;
      if (patch == null) return;
      this.state = { ...this.state, ...patch };
      dirty = true;
    }
    forceUpdate() {
      dirty = true;
    }
  }
  Component.prototype.isReactComponent = {};

  const api = {
    Component,
    PureComponent: Component,
    useState(init) {
      const inst = current;
      const h = hook(() => ({ v: typeof init === 'function' ? init() : init }));
      if (!h.set) {
        h.set = next => {
          const v = typeof next === 'function' ? next(h.v) : next;
          if (Object.is(v, h.v)) return;
          h.v = v;
          dirty = true;
          if (current === inst) inst.again = true;
        };
      }
      return [h.v, h.set];
    },
    useReducer(reducer, initArg, init) {
      const [state, setState] = api.useState(() => (init ? init(initArg) : initArg));
      const h = hook(() => ({}));
      h.dispatch = h.dispatch || (action => setState(s => reducer(s, action)));
      return [state, h.dispatch];
    },
    useRef: init => hook(() => ({ current: init })),
    useMemo(make, deps) {
      const h = hook(() => ({ deps: null, v: undefined }));
      if (changed(h.deps, deps)) {
        h.v = make();
        h.deps = deps;
      }
      return h.v;
    },
    useCallback: (f, deps) => api.useMemo(() => f, deps),
    useEffect(effect, deps) {
      const h = hook(() => ({ deps: null, cleanup: null, isEffect: true }));
      if (!deps || changed(h.deps, deps)) {
        h.deps = deps || null;
        pendingEffects.push({ h, effect, name: current.name });
      }
    },
    useContext: ctx => ctx._stack[ctx._stack.length - 1],
    useSyncExternalStore(subscribe, getSnapshot) {
      const h = hook(() => ({ isEffect: true, cleanup: null, subscribed: false }));
      const value = getSnapshot();
      if (!Object.is(value, getSnapshot())) throw new Error(`${current.name}: getSnapshot returns a new value on every call, which re-draws for ever`);
      if (!h.subscribed) {
        h.subscribed = true;
        h.cleanup = subscribe(() => {
          dirty = true;
        });
      }
      return value;
    },
    useId: () => hook(() => ({ id: `:r${instances.size}:` })).id,
    useTransition: () => [false, f => f()],
    useDeferredValue: v => v,
    useImperativeHandle() {},
    useDebugValue() {},
    memo: c => c,
    forwardRef: c => {
      const F = props => c(props, props.ref ?? null);
      Object.defineProperty(F, 'name', { value: c.name || 'ForwardRef' });
      return F;
    },
    createContext(def) {
      const ctx = { _stack: [def] };
      ctx.Provider = function Provider(props) {
        return React.createElement(React.Fragment, null, props.children);
      };
      ctx.Provider._ctx = ctx;
      ctx.Consumer = props => props.children(api.useContext(ctx));
      return ctx;
    },
    createElement: React.createElement,
    cloneElement: React.cloneElement,
    isValidElement: React.isValidElement,
    Children: React.Children,
    Fragment: React.Fragment,
    Suspense: React.Suspense,
    StrictMode: React.StrictMode,
    startTransition: f => f(),
    __esModule: true,
  };
  api.useLayoutEffect = api.useEffect;
  api.useInsertionEffect = api.useEffect;
  api.default = api;

  function drawComponent(type, props, path, seen, text) {
    const name = type.displayName || type.name || 'Anonymous';
    let inst = instances.get(path);
    if (!inst || inst.type !== type) {
      if (inst) drop(inst);
      inst = { type, name, hooks: [], cursor: 0, mounted: false, again: false };
      instances.set(path, inst);
    }
    seen.add(path);
    let out;
    for (let n = 0; ; n++) {
      if (n > MAX_SELF_RENDERS) throw new Error(`${name} sets state every time it draws (too many re-renders)`);
      const before = current;
      current = inst;
      inst.cursor = 0;
      inst.again = false;
      try {
        out = type(props);
      } finally {
        current = before;
      }
      if (inst.mounted && inst.cursor !== inst.hooks.length) throw new Error(`${name} called fewer hooks than on its last draw (hooks must not be conditional)`);
      inst.mounted = true;
      if (!inst.again) break;
    }
    if (type._ctx) {
      type._ctx._stack.push(props.value);
      try {
        draw(out, path, seen, text);
      } finally {
        type._ctx._stack.pop();
      }
    } else draw(out, path, seen, text);
  }

  /** A class component. If something under it throws while drawing and it is an error boundary, it draws its fallback. */
  function drawClass(type, props, path, seen, text) {
    const name = type.displayName || type.name || 'Anonymous';
    let inst = instances.get(path);
    if (!inst || inst.type !== type) {
      if (inst) drop(inst);
      const made = new type(props);
      if (made.state === undefined) made.state = {};
      inst = { type, name, hooks: [], made, mounted: true };
      instances.set(path, inst);
    }
    seen.add(path);
    inst.made.props = props;
    const seenBefore = new Set(seen);
    const effectsBefore = pendingEffects.length;
    const textBefore = text.length;
    try {
      draw(inst.made.render(), path, seen, text);
    } catch (error) {
      if (typeof type.getDerivedStateFromError !== 'function') throw error;
      // forget whatever was half drawn under it
      for (const p of [...seen]) if (!seenBefore.has(p)) seen.delete(p);
      pendingEffects.length = effectsBefore;
      text.length = textBefore;
      inst.made.state = { ...inst.made.state, ...type.getDerivedStateFromError(error) };
      draw(inst.made.render(), path, seen, text);
      if (typeof inst.made.componentDidCatch === 'function') {
        const made = inst.made;
        pendingEffects.push({ h: { cleanup: null }, effect: () => void made.componentDidCatch(error, { componentStack: '' }), name });
      }
    }
  }

  function draw(node, path, seen, text) {
    if (node == null || typeof node === 'boolean') return;
    if (typeof node === 'string' || typeof node === 'number') {
      text.push(String(node));
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((child, i) => draw(child, `${path}/${child && child.key != null ? `k${child.key}` : i}`, seen, text));
      return;
    }
    if (typeof node === 'function') return; // a stand-in used as a child: draws nothing
    if (!React.isValidElement(node)) throw new Error(`Something that is not an element was drawn: ${Object.prototype.toString.call(node)} with keys ${Object.keys(node).slice(0, 5).join(', ')}`);
    const { type, props } = node;
    // An element that comes back with another key is another one, also where it is the only child: the old one is closed
    // and a new one begins, with nothing remembered.
    const own = node.key != null ? `#${node.key}` : '';
    if (typeof type === 'function') {
      const at = `${path}>${type.displayName || type.name || 'Anonymous'}${own}`;
      if (type.prototype && type.prototype.isReactComponent) drawClass(type, props, at, seen, text);
      else drawComponent(type, props, at, seen, text);
    } else if (typeof type === 'symbol' || typeof type === 'string') draw(props.children, `${path}>${own}`, seen, text);
    else if (type == null) throw new Error('An element has no type: a component was imported under a name that does not exist');
    else throw new Error(`An element has a type this small React does not know: ${String(type.$$typeof || type)}`);
  }

  function drop(inst) {
    if (inst.made && typeof inst.made.componentWillUnmount === 'function') inst.made.componentWillUnmount();
    for (const h of inst.hooks) {
      if (h && h.isEffect && typeof h.cleanup === 'function') {
        const c = h.cleanup;
        h.cleanup = null;
        c();
      }
    }
  }

  /** Draw the tree until nothing more changes. Returns the text on screen. */
  function settle(element) {
    let text = [];
    for (let n = 0; ; n++) {
      if (n >= MAX_PASSES) throw new Error(`the screen never stopped re-drawing itself (${MAX_PASSES} passes): on a phone this is "Maximum update depth exceeded"`);
      pass++;
      onPass();
      dirty = false;
      pendingEffects = [];
      const seen = new Set();
      text = [];
      draw(element, 'root', seen, text);
      for (const [path, inst] of [...instances]) {
        if (!seen.has(path)) {
          instances.delete(path);
          drop(inst);
        }
      }
      const effects = pendingEffects;
      pendingEffects = [];
      for (const e of effects) {
        if (typeof e.h.cleanup === 'function') {
          const c = e.h.cleanup;
          e.h.cleanup = null;
          c();
        }
      }
      for (const e of effects) {
        const result = e.effect();
        e.h.cleanup = typeof result === 'function' ? result : null;
        if (result && typeof result.then === 'function' && typeof result !== 'function') report(`${e.name}: an effect returned a promise (an async function was passed to useEffect)`);
      }
      if (!dirty) break;
    }
    return text.join('');
  }

  function unmount() {
    for (const inst of instances.values()) drop(inst);
    instances.clear();
  }

  // `here` is the one being drawn at this moment: the same one for as long as it stays on the screen
  return { api, settle, unmount, isDirty: () => dirty, passes: () => pass, here: () => current };
}

module.exports = { createRuntime };
