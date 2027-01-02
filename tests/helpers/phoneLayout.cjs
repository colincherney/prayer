'use strict';

// The one thing a page can look right with in a browser and fall apart with on a phone. `flex: 1` means "begin at
// nothing, and take a share of what is left over". In a browser, something with that inside a box that is as high as
// what is in it is still as high as its own content. On a phone it is nothing high, and so is the box: the answers of
// every party game lay on top of each other that way, and no browser showed it. `flexGrow: 1` begins at the content and
// grows from there, on both. The same goes for widths, along a row.
//
// Each element says what its children can count on: `set` (a size they can share out), `fit` (the element is as big as
// what is in it) or `open` (the inside of a scroll view, where a phone does go by the content).

const TOP = { dir: 'column', w: 'set', h: 'set', items: 'stretch', layer: true };
const given = v => typeof v === 'number' || (typeof v === 'string' && /^-?[\d.]+%?$/.test(v));
/** A share of nothing is nothing: 50% of a box that has no size of its own. */
const size = (v, of) => (given(v) ? (typeof v === 'string' && v.endsWith('%') && of !== 'set' ? null : 'set') : null);

/** What is wrong with an element with this (flat) style inside `parent`, if anything, and what its own children can count on. */
function onAPhone(parent, s, { scroll, horizontal, content } = {}) {
  const row = parent.dir.startsWith('row');
  const shares = s.flex > 0 || s.flexBasis === 0;
  let w = size(s.width, parent.w);
  let h = size(s.height, parent.h);
  let wrong = null;
  if (s.position === 'absolute') {
    const both = (a, b) => given(a) && given(b);
    w ??= both(s.left ?? s.start ?? s.inset, s.right ?? s.end ?? s.inset) ? 'set' : 'fit';
    h ??= both(s.top ?? s.inset, s.bottom ?? s.inset) ? 'set' : 'fit';
  } else {
    const along = row ? parent.w : parent.h;
    const least = row ? s.minWidth : s.minHeight;
    const own = row ? w : h;
    if (shares && along === 'fit' && !(least > 0)) wrong = `flex: ${s.flex ?? 0} in a ${row ? 'row that is as wide' : 'box that is as high'} as what is in it: on a phone it begins at nothing (flexGrow does not)`;
    // (with `flexGrow` alone, what is in it still says where it begins)
    const main = own && !shares ? own : along === 'set' ? (shares ? 'set' : 'fit') : along;
    const align = s.alignSelf && s.alignSelf !== 'auto' ? s.alignSelf : parent.items;
    const over = row ? parent.h : parent.w;
    const cross = align === 'stretch' ? over : over === 'open' ? 'open' : 'fit';
    w = row ? main : (w ?? cross);
    h = row ? (h ?? cross) : main;
  }
  if (given(s.aspectRatio)) {
    if (w === 'set') h = 'set';
    else if (h === 'set') w = 'set';
  }
  const me = { dir: s.flexDirection ?? 'column', w, h, items: s.alignItems ?? 'stretch' };
  if (!scroll) return { me, wrong };
  const c = content ?? {};
  const inner = { dir: c.flexDirection ?? (horizontal ? 'row' : 'column'), items: c.alignItems ?? 'stretch' };
  // (an inside that grows to fill the page does have a height, and shares that out)
  const free = c.flexGrow > 0 ? 'set' : 'open';
  return { me: horizontal ? { ...inner, w: free, h } : { ...inner, w, h: free }, wrong };
}

/**
 * Whether an element is a layer of its own on an iPhone. One that only holds others is left out there, and what is in it
 * goes straight into the layer above (ViewShadowNode.cpp and the iOS part of it say which).
 */
const ownLayer = (s, p = {}) =>
  p.collapsable === false || !!p.accessible || !!p.nativeID || !!p.accessibilityElementsHidden || ['none', 'box-only'].includes(p.pointerEvents ?? s.pointerEvents) ||
  (p.importantForAccessibility ?? 'auto') !== 'auto' || !!s.transform?.length || (s.opacity ?? 1) !== 1 || (s.zIndex !== undefined && s.position === 'absolute') || (s.overflow ?? 'visible') !== 'visible';

/**
 * Something that turns in depth shares that depth with whatever is next to it in the same layer: the phone then sorts
 * and cuts all of them by how near they are, and boxes flicker over each other while it turns. So it needs a layer that
 * holds nothing else.
 */
const turnsInDepth = s => (s.transform ?? []).some?.(t => 'rotateX' in t || 'rotateY' in t) ?? false;

module.exports = { TOP, onAPhone, ownLayer, turnsInDepth };
