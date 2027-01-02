// The rule every drawn page is held to (helpers/phoneLayout.cjs), on nestings whose layout on a phone is known: the
// answers of a party game once lay on top of each other, and every picture of them in a browser looked right.
const assert = require('node:assert/strict');
const { test } = require('node:test');

const { TOP, onAPhone, ownLayer, turnsInDepth } = require('./helpers/phoneLayout.cjs');

const SCREEN = [{ flex: 1 }];
const SCROLL = [{ flex: 1 }, { scroll: true }];
const FILLED = [{ flex: 1 }, { scroll: true, content: { flexGrow: 1 } }];
const ROW = [{ flexDirection: 'row', gap: 10 }];
/** What is wrong with each of these, one inside the other. */
function wrong(...nest) {
  let at = TOP;
  return nest.map(([style, more]) => {
    const { me, wrong: what } = onAPhone(at, style, more);
    at = me;
    return !!what;
  });
}
const fine = (...nest) => assert.ok(!wrong(...nest).includes(true), 'fine on a phone');
const falls = (...nest) => assert.equal(wrong(...nest).at(-1), true, 'nothing high on a phone');

test('a share of what is left needs something to share', () => {
  falls(SCREEN, [{}], ROW, [{ width: 170 }], [{ flex: 1 }]); // the answers, as they were
  falls(SCREEN, FILLED, [{ flexGrow: 1, flexDirection: 'row', minHeight: 74 }], [{ width: 160 }], [{ flex: 1 }]); // the cards in the vote
  falls(SCREEN, [{}], [{ flex: 1 }]);
  falls(SCREEN, [{ alignItems: 'flex-start' }], [{ flexDirection: 'row' }], [{ flex: 1 }]); // the same, sideways
});

test('growing from what is in it is right everywhere', () => {
  fine(SCREEN, [{}], ROW, [{ width: 170 }], [{ flexGrow: 1 }], [{ flexGrow: 1, minHeight: 60 }]);
  fine(SCREEN, FILLED, [{ flexGrow: 1, flexDirection: 'row', minHeight: 74 }], [{ width: 160 }], [{ flexGrow: 1 }]);
});

test('and a share is right where there is something to share', () => {
  fine(SCREEN, [{ flex: 1 }], [{ flex: 1 }]);
  fine(SCREEN, ROW, [{ flex: 1 }]); // across the page
  fine(SCREEN, [{ height: 60 }], [{ flex: 1 }]);
  fine(SCREEN, ROW, [{ width: 170, height: 60 }], [{ flex: 1 }]);
  fine(SCREEN, [{ aspectRatio: 1 }], [{ flex: 1 }]);
  fine(SCREEN, [{}], [{ flex: 1, minHeight: 60 }]); // never nothing
  fine(SCREEN, [{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }], [{ flex: 1 }]);
  fine(SCREEN, SCROLL, ROW, [{ width: 170 }], [{ flex: 1 }]); // the inside of a scroll view goes by what is in it
  fine(SCREEN, FILLED, [{ flex: 1 }]);
});

test('an element that only holds others is not a layer, and what turns in depth needs one', () => {
  for (const [style, props] of [[{ transform: [{ rotate: '3deg' }] }], [{ opacity: 0.5 }], [{ overflow: 'hidden' }], [{ position: 'absolute', zIndex: 1 }], [{}, { collapsable: false }], [{}, { accessible: true }], [{}, { pointerEvents: 'none' }]]) assert.ok(ownLayer(style, props));
  for (const [style, props] of [[{}], [{ flex: 1, padding: 16 }], [{ backgroundColor: 'red' }], [{ zIndex: 1 }], [{ opacity: 1 }], [{}, { pointerEvents: 'auto' }]]) assert.ok(!ownLayer(style, props));
  assert.ok(turnsInDepth({ transform: [{ perspective: 900 }, { rotateY: '20deg' }] }));
  assert.ok(!turnsInDepth({ transform: [{ rotate: '20deg' }, { scale: 2 }] }) && !turnsInDepth({}));
});
