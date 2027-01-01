// A line with a card in it, to show what the game is before anybody has sat down. The game's page shows one, and the
// next one the next time. They are written for this page and are not part of the pack.
// Plain TypeScript with no React, so that the tests can read it.

export const EXAMPLES: readonly { line: string; card: string }[] = [
  { line: 'The one thing Noah forgot to pack was ____.', card: 'the quiet kind of trumpet' },
  { line: 'Balaam\u2019s donkey opened her mouth and said, \u201C____.\u201D', card: 'we need to talk about your driving' },
  { line: 'On day thirty of the ark, the giraffes began to complain about ____.', card: 'the low ceilings' },
  { line: '____ is the reason we count the sheep twice.', card: 'a goat in a wool sweater' },
  { line: 'Three days in the fish, and all Jonah could talk about was ____.', card: 'somebody else\u2019s lunch' },
  { line: 'Goliath looked down and saw ____.', card: 'a small problem with very good aim' },
  { line: 'After forty years in the desert, everyone agreed on one thing: ____.', card: 'no more camping' },
  { line: 'Nobody would admit to bringing ____.', card: 'yesterday\u2019s manna' },
  { line: 'The shepherds left in such a hurry that they forgot ____.', card: 'one very confused sheep' },
  { line: 'Moses came down the mountain with two stone tablets and ____.', card: 'very tired arms' },
  { line: 'To pass the time in the lions\u2019 den, Daniel tried ____.', card: 'counting whiskers' },
  { line: 'The feast had everything: bread, figs, and ____.', card: 'an uncle who would not stop dancing' },
  { line: 'Zacchaeus got to the top of the tree and found ____.', card: 'a squirrel with a better view' },
  { line: 'Martha had one more thing on her list: ____.', card: 'ask Mary again, nicely' },
  { line: 'The walls of Jericho never saw it coming: ____.', card: 'one trumpet player who really went for it' },
];
