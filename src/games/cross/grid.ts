// Lays a little crossword out of a list of answers and clues, and checks a finished one.
//
// The same list and the same number (the day, say) always give the same puzzle, on every phone and on the server. So
// nothing here looks at the clock or at Math.random, nothing is sorted, and every sum is in whole numbers: where two
// things are as good as each other, the one that was found first wins.
//
// The server makes the day's puzzle with its own copy of everything between the two marks below, word for word. That
// is why there are no imports, and why the shapes (the same as ClueItem and CrossItem in ../types.ts) are written out.

// <grid>
type GridClue = { answer: string; clue: string; ref?: string };
type GridWord = { n: number; r: number; c: number; answer: string; clue: string; ref?: string };
type GridPuzzle = { rows: string[]; across: GridWord[]; down: GridWord[] };
/** A word on the board: which one of the list, where its first letter is, and which way it runs. */
type GridSpot = { w: number; r: number; c: number; down: boolean };
/** Words laid on the board: how many others each of them crosses, and how good it is (below 0: too few words). */
type GridLayout = { spots: GridSpot[]; crossings: number[]; score: number; cell: number[]; top: number; left: number; bottom: number; right: number };

const GRID = {
  /** Rows, and columns, at most. */
  side: 9,
  /** Answers in a puzzle. */
  fewest: 7,
  most: 11,
  /** Letters in an answer, and at most in a clue and in the place of a verse. */
  short: 3,
  long: 9,
  clue: 70,
  ref: 40,
  /** How many words are looked at for one puzzle, so that a long list takes no longer than a short one. */
  words: 240,
  /** How many make a good puzzle, and for how many days an answer has a rest when there are enough others. */
  enough: 100,
  rest: 4,
  /** Layouts begun, and how often the best of them has a few words lifted out and others tried in their place. */
  tries: 24,
  mends: 130,
  /** The board it is laid on: room for the biggest puzzle on every side of the first word, and an empty edge. */
  board: 19,
} as const;

/** Whole numbers in a mixed-up order, the same ones every time for the same seed. */
function gridNumbers(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
}

/** A clue as bare words, to compare it with another. */
function gridBare(clue: string): string {
  return clue.toUpperCase().replace(/[^A-Z]+/g, ' ').trim();
}

/** The words that stand in some rows, in reading order and with their numbers, as a printed crossword numbers them. */
function gridWords(rows: readonly string[]): { across: GridWord[]; down: GridWord[] } {
  const across: GridWord[] = [];
  const down: GridWord[] = [];
  const has = (r: number, c: number) => r >= 0 && r < rows.length && c >= 0 && c < rows[r].length && rows[r][c] !== '.';
  let n = 0;
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      if (!has(r, c)) continue;
      const startsAcross = !has(r, c - 1) && has(r, c + 1);
      const startsDown = !has(r - 1, c) && has(r + 1, c);
      if (startsAcross || startsDown) n++;
      if (startsAcross) {
        let answer = '';
        for (let k = c; has(r, k); k++) answer += rows[r][k];
        across.push({ n, r, c, answer, clue: '' });
      }
      if (startsDown) {
        let answer = '';
        for (let k = r; has(k, c); k++) answer += rows[k][c];
        down.push({ n, r, c, answer, clue: '' });
      }
    }
  }
  return { across, down };
}

/** Whether the filled squares of a board all hang together. It has `wide` squares to a row, and the last one is empty. */
function gridInOnePiece(filled: readonly unknown[], wide: number): boolean {
  const left = new Set<number>();
  filled.forEach((is, i) => {
    if (is) left.add(i);
  });
  const next: number[] = [];
  const reach = (i: number) => {
    if (left.delete(i)) next.push(i);
  };
  for (let i = 0; i < filled.length && !next.length; i++) reach(i);
  while (next.length) {
    const i = next.pop()!;
    reach(i - 1);
    reach(i + 1);
    reach(i - wide);
    reach(i + wide);
  }
  return left.size === 0;
}

/**
 * The clues one puzzle may be made of, in an order of its own. Left out: answers and clues of the wrong length, an
 * answer that is already there, and a clue that two answers share. Then those that have a rest: the ones in `avoid`
 * (as long as enough are left), or, with no such list, all that are not for this seed. The list is shared out over four
 * seeds in a row, so that with a seed for each day no answer comes back within four days. (Over fewer when it is short:
 * there are at least a hundred for each.)
 */
function gridPick(clues: readonly GridClue[], seed: number, avoid: readonly string[] | undefined, next: () => number): GridClue[] {
  const answers = new Set<string>();
  let list = clues.filter(({ answer, clue }) => {
    if (typeof answer !== 'string' || typeof clue !== 'string' || answers.has(answer)) return false;
    if (answer.length < GRID.short || answer.length > GRID.long || !/^[A-Z]+$/.test(answer)) return false;
    if (!clue.trim() || clue.length > GRID.clue) return false;
    answers.add(answer);
    return true;
  });
  if (avoid) {
    const spare = Math.max(0, list.length - GRID.enough);
    const resting = new Set(avoid.slice(Math.max(0, avoid.length - spare)));
    list = list.filter(c => !resting.has(c.answer));
  } else {
    const days = Math.max(1, Math.min(GRID.rest, Math.floor(list.length / GRID.enough)));
    const turn = (seed >>> 0) % days;
    list = list.filter((_, i) => i % days === turn);
  }
  const out: GridClue[] = [];
  const said = new Set<string>();
  for (let i = 0; i < list.length && out.length < GRID.words; i++) {
    const j = i + (next() % (list.length - i));
    const one = list[j];
    list[j] = list[i];
    const words = gridBare(one.clue);
    if (said.has(words)) continue;
    said.add(words);
    out.push(one);
  }
  return out;
}

/**
 * A little crossword from a list of answers and clues: 7 to 11 answers on at most 9 rows and 9 columns, all joined
 * up, with as many crossings as can be found in a moment. Null when the list is too short to make one.
 * `avoid`: answers that should have a rest, such as those of the last few puzzles, the newest last.
 */
export function makeCross(clues: readonly GridClue[], seed: number, opts: { avoid?: readonly string[] } = {}): GridPuzzle | null {
  const next = gridNumbers(seed);
  const list = gridPick(clues, seed, opts.avoid, next);
  if (list.length < GRID.fewest) return null;

  // Each word as numbers, 1 to 26, and where to find one: by a letter of it, and by two letters and how far apart
  // they are. The second is how a word that crosses two others at once is found without trying them all.
  const words = list.map(({ answer }) => Array.from({ length: answer.length }, (_, k) => answer.charCodeAt(k) - 64));
  const byLetter: number[][] = Array.from({ length: 27 }, () => []);
  const byPair = new Map<number, number[]>();
  const pairOf = (a: number, b: number, apart: number) => (a * 27 + b) * 9 + apart;
  words.forEach((word, w) => {
    for (let k = 0; k < word.length; k++) {
      byLetter[word[k]].push(w, k);
      for (let m = k + 2; m < word.length; m++) {
        const key = pairOf(word[k], word[m], m - k);
        const found = byPair.get(key);
        if (found) found.push(w, k);
        else byPair.set(key, [w, k]);
      }
    }
  });
  // Some words are liked a little more in this puzzle than in the next, or the same handy ones would always win.
  const liked = words.map(() => next() % 50);
  const clueWords = list.map(({ clue }) => ` ${gridBare(clue)} `);
  /** Two that should not meet in one puzzle: the clue of one gives the other away, or they begin alike (KING, KINGDOM). */
  const clash = (a: number, b: number) =>
    clueWords[a].includes(` ${list[b].answer} `) ||
    clueWords[b].includes(` ${list[a].answer} `) ||
    list[a].answer.startsWith(list[b].answer) ||
    list[b].answer.startsWith(list[a].answer);

  const wide = GRID.board;
  /**
   * Puts the words of `start` on an empty board, then the best one that fits, again and again, until none does.
   * Null when the words of `start` cannot stand like that on their own.
   */
  const lay = (start: readonly GridSpot[]): GridLayout | null => {
    /** 0 for an empty square, or its letter. And which words hold it: 1 one across, 2 one down, 3 both. */
    const cell: number[] = new Array(wide * wide).fill(0);
    const held: number[] = new Array(wide * wide).fill(0);
    const used: boolean[] = new Array(words.length).fill(false);
    const spots: GridSpot[] = [];
    let top: number = wide;
    let left: number = wide;
    let bottom = -1;
    let right = -1;
    const put = (w: number, r: number, c: number, down: boolean) => {
      const word = words[w];
      const step = down ? wide : 1;
      for (let k = 0, i = r * wide + c; k < word.length; k++, i += step) {
        cell[i] = word[k];
        held[i] |= down ? 2 : 1;
      }
      used[w] = true;
      spots.push({ w, r, c, down });
      top = Math.min(top, r);
      left = Math.min(left, c);
      bottom = Math.max(bottom, down ? r + word.length - 1 : r);
      right = Math.max(right, down ? c : c + word.length - 1);
    };

    // in the middle of the board, so that there is room on every side
    let r0: number = wide;
    let c0: number = wide;
    let r1 = -1;
    let c1 = -1;
    for (const s of start) {
      const more = words[s.w].length - 1;
      r0 = Math.min(r0, s.r);
      c0 = Math.min(c0, s.c);
      r1 = Math.max(r1, s.down ? s.r + more : s.r);
      c1 = Math.max(c1, s.down ? s.c : s.c + more);
    }
    const shiftR = GRID.side - ((r1 - r0 + 1) >> 1) - r0;
    const shiftC = GRID.side - ((c1 - c0 + 1) >> 1) - c0;
    for (const s of start) put(s.w, s.r + shiftR, s.c + shiftC, s.down);
    // Two words may lie side by side where a third runs across them both. With that third one gone, they may not.
    for (const { w, r, c, down } of spots) {
      const beside = down ? 1 : wide;
      for (let k = 0, i = r * wide + c; k < words[w].length; k++, i += down ? wide : 1) if (held[i] !== 3 && (cell[i - beside] || cell[i + beside])) return null;
    }

    const best = { w: -1, r: 0, c: 0, down: false, worth: 0 };
    /** Looks at one word in one place, and keeps it if it fits there and is worth more than the best so far. */
    const look = (w: number, r: number, c: number, down: boolean) => {
      if (used[w]) return;
      const word = words[w];
      const last = word.length - 1;
      if (Math.max(bottom, down ? r + last : r) - Math.min(top, r) >= GRID.side) return;
      if (Math.max(right, down ? c : c + last) - Math.min(left, c) >= GRID.side) return;
      const step = down ? wide : 1;
      const beside = down ? 1 : wide;
      const mine = down ? 2 : 1;
      let i = r * wide + c;
      // it may not run on from another word, or into one
      if (cell[i - step] || cell[i + word.length * step]) return;
      let crossed = 0;
      for (let k = 0; k <= last; k++, i += step) {
        if (cell[i]) {
          if (cell[i] !== word[k] || held[i] & mine) return;
          crossed++;
        } else if (cell[i - beside] || cell[i + beside]) {
          return; // side by side with another word, the two would spell something by accident
        }
      }
      // (not a word about its length: long words cross more as it is, and there are only a few very long ones to go round)
      const worth = crossed * 100 + liked[w] + (next() % 20);
      if (worth <= best.worth || spots.some(s => clash(s.w, w))) return;
      best.w = w;
      best.r = r;
      best.c = c;
      best.down = down;
      best.worth = worth;
    };

    while (spots.length < GRID.most) {
      best.w = -1;
      best.worth = 0;
      // first the words that would cross two others or more: along each row and column, every two letters that
      // belong only to words going the other way
      for (const down of [false, true]) {
        const other = down ? 1 : 2;
        for (let line = down ? left : top; line <= (down ? right : bottom); line++) {
          const from = down ? top : left;
          const to = down ? bottom : right;
          for (let a = from; a < to - 1; a++) {
            const ia = down ? a * wide + line : line * wide + a;
            if (held[ia] !== other) continue;
            for (let b = a + 2; b <= to; b++) {
              const ib = down ? b * wide + line : line * wide + b;
              if (held[ib] !== other) continue;
              const found = byPair.get(pairOf(cell[ia], cell[ib], b - a));
              if (!found) continue;
              for (let f = 0; f < found.length; f += 2) {
                if (down) look(found[f], a - found[f + 1], line, true);
                else look(found[f], line, a - found[f + 1], false);
              }
            }
          }
        }
      }
      // if there are none, a word that crosses one: a few looked at for each letter
      if (best.w < 0) {
        for (let r = top; r <= bottom; r++) {
          for (let c = left; c <= right; c++) {
            const i = r * wide + c;
            if (!cell[i] || held[i] === 3) continue;
            const found = byLetter[cell[i]];
            const many = found.length / 2;
            const from = next() % many;
            for (let f = 0; f < many && f < 7; f++) {
              const at = ((from + f) % many) * 2;
              if (held[i] === 1) look(found[at], r - found[at + 1], c, true);
              else look(found[at], r, c - found[at + 1], false);
            }
          }
        }
      }
      if (best.w < 0) break;
      put(best.w, best.r, best.c, best.down);
    }

    const crossings = spots.map(s => {
      let n = 0;
      for (let k = 0, i = s.r * wide + s.c; k < words[s.w].length; k++, i += s.down ? wide : 1) if (held[i] === 3) n++;
      return n;
    });
    // Good: many crossings, many words. Less good: words that hang by one letter, a big shape or a lopsided one, hardly
    // any short words or hardly any long ones, nearly all of them going the same way.
    const count = (ok: (s: GridSpot) => boolean) => spots.filter(ok).length;
    let score = crossings.reduce((sum, n) => sum + n, 0) * 5 + spots.length * 5;
    score -= crossings.filter(n => n < 2).length * 6;
    score -= (bottom - top + right - left) * 4 + Math.abs(bottom - top - (right - left)) * 6;
    score -= Math.max(0, 2 - count(s => words[s.w].length <= 4)) * 8;
    score -= Math.max(0, 2 - count(s => words[s.w].length >= 7)) * 8;
    score -= Math.max(0, Math.abs(spots.length - count(s => s.down) * 2) - 3) * 8;
    if (spots.length < GRID.fewest) score -= 1000;
    return { spots, crossings, score, cell, top, left, bottom, right };
  };

  // Begin with a long word, a few times over, and keep the best.
  const all = words.map((_, w) => w);
  const longer = all.filter(w => words[w].length >= 7);
  const first = longer.length ? longer : all;
  let best = lay([{ w: first[next() % first.length], r: 0, c: 0, down: false }])!;
  for (let i = 1; i < GRID.tries; i++) {
    const other = lay([{ w: first[next() % first.length], r: 0, c: 0, down: false }])!;
    if (other.score > best.score) best = other;
  }
  // Then mend it: lift out one to five words, mostly those with the fewest crossings, and see what fits instead.
  for (let i = 0; i < GRID.mends; i++) {
    const { spots, crossings, score } = best;
    const lifted = new Set<number>();
    for (let k = next() % 5; k >= 0; k--) {
      const a = next() % spots.length;
      const b = next() % spots.length;
      lifted.add(crossings[b] < crossings[a] ? b : a);
    }
    const other = lay(spots.filter((_, k) => !lifted.has(k)));
    if (other && other.score >= score && gridInOnePiece(other.cell, wide)) best = other;
  }
  if (best.score < 0) return null;

  // Half the puzzles are turned over along the diagonal, or the long first word would nearly always lie across.
  const { cell, top, left } = best;
  const turned = next() % 2 === 1;
  const tall = (turned ? best.right - left : best.bottom - top) + 1;
  const broad = (turned ? best.bottom - top : best.right - left) + 1;
  const rows = Array.from({ length: tall }, (_, r) =>
    Array.from({ length: broad }, (_2, c) => {
      const letter = turned ? cell[(top + c) * wide + left + r] : cell[(top + r) * wide + left + c];
      return letter ? String.fromCharCode(64 + letter) : '.';
    }).join(''),
  );
  const clueOf = new Map(list.map(item => [item.answer, item]));
  const named = (word: GridWord): GridWord => {
    const item = clueOf.get(word.answer);
    const ref = item && typeof item.ref === 'string' && item.ref.length <= GRID.ref ? item.ref : '';
    return { ...word, clue: item ? item.clue : '', ...(ref ? { ref } : null) };
  };
  const { across, down } = gridWords(rows);
  const made = { rows, across: across.map(named), down: down.map(named) };
  return problem(made) ? null : made;
}

/**
 * What is wrong with a finished puzzle, in a few words, or null when it is right. Strict, and safe with anything at
 * all: it is used on what the server sends and on what was saved on the phone.
 */
export function problem(cross: unknown): string | null {
  if (!cross || typeof cross !== 'object') return 'not a puzzle';
  const { rows, across, down } = cross as { rows?: unknown; across?: unknown; down?: unknown };
  if (!Array.isArray(rows) || rows.length < GRID.short || rows.length > GRID.side) return 'the number of rows';
  const wide = typeof rows[0] === 'string' ? rows[0].length : 0;
  if (wide < GRID.short || wide > GRID.side) return 'the number of columns';
  for (const row of rows) {
    if (typeof row !== 'string' || row.length !== wide) return 'rows of different lengths';
    if (!/^[A-Z.]+$/.test(row)) return 'something that is not a letter';
  }
  const grid = rows as string[];
  const edges = [grid[0], grid[grid.length - 1], grid.map(row => row[0]).join(''), grid.map(row => row[wide - 1]).join('')];
  if (edges.some(edge => /^\.+$/.test(edge))) return 'an empty edge';

  if (!Array.isArray(across) || !Array.isArray(down)) return 'no lists of answers';
  const many = across.length + down.length;
  if (many < GRID.fewest || many > GRID.most) return 'the number of answers';
  const stands = gridWords(grid);
  const answers = new Set<string>();
  const clues = new Set<string>();
  for (const [given, there] of [[across, stands.across], [down, stands.down]] as [unknown[], GridWord[]][]) {
    // every word in the squares is in the list, in the same order, and nothing else is
    if (given.length !== there.length) return 'the squares and the answers do not agree';
    for (let i = 0; i < given.length; i++) {
      const word = given[i] as GridWord | null;
      const want = there[i];
      if (!word || typeof word !== 'object') return 'an answer that is not one';
      if (word.answer !== want.answer || word.r !== want.r || word.c !== want.c) return `${want.answer} is not where it says`;
      if (word.n !== want.n) return `${want.answer} has the wrong number`;
      if (want.answer.length < GRID.short) return `${want.answer} is too short`;
      if (typeof word.clue !== 'string' || !word.clue.trim() || word.clue.length > GRID.clue) return `the clue for ${want.answer}`;
      if (word.ref !== undefined && (typeof word.ref !== 'string' || !word.ref || word.ref.length > GRID.ref)) return `the verse for ${want.answer}`;
      const clue = gridBare(word.clue);
      if (answers.has(want.answer)) return `${want.answer} comes twice`;
      if (clues.has(clue)) return `${want.answer} shares its clue`;
      answers.add(want.answer);
      clues.add(clue);
    }
  }
  // a letter in two words is a crossing; every word needs one, and every letter needs a word
  const holds = grid.map(row => Array.from({ length: row.length }, () => 0));
  const squares = (word: GridWord, isDown: boolean) => Array.from({ length: word.answer.length }, (_, k) => (isDown ? [word.r + k, word.c] : [word.r, word.c + k]));
  for (const word of stands.across) for (const [r, c] of squares(word, false)) holds[r][c]++;
  for (const word of stands.down) for (const [r, c] of squares(word, true)) holds[r][c]++;
  for (let r = 0; r < grid.length; r++) for (let c = 0; c < wide; c++) if (grid[r][c] !== '.' && !holds[r][c]) return 'a letter on its own';
  const crosses = (word: GridWord, isDown: boolean) => squares(word, isDown).some(([r, c]) => holds[r][c] === 2);
  for (const word of stands.across) if (!crosses(word, false)) return `${word.answer} crosses nothing`;
  for (const word of stands.down) if (!crosses(word, true)) return `${word.answer} crosses nothing`;
  if (!gridInOnePiece(Array.from(grid.join('.') + '.', letter => letter !== '.'), wide + 1)) return 'two puzzles in one';
  return null;
}
// </grid>
