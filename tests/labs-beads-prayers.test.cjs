// Prayer beads (src/experiments/beads/prayers.ts): the strands of each tradition, the bead counts each tradition
// keeps, and the texts. Texts must be free of copyright, so the ones known not to be are checked for by name.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const source = readFileSync(path.join(__dirname, '../src/experiments/beads/prayers.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const mod = { exports: {} };
new Function('module', 'exports', compiled)(mod, mod.exports);
const p = mod.exports;

const MONDAY_MORNING = { day: 1, hour: 8, simple: 'jesus' };
const count = (beads, prayer) => beads.filter(b => b.prayer === prayer).length;
const strand = id => p.STRANDS.find(s => s.id === id);

test('beads: every tradition is named, in order, and has at least one strand', () => {
  assert.deepEqual([...p.TRADITION_ORDER].sort(), Object.keys(p.TRADITIONS).sort());
  assert.deepEqual(p.TRADITION_ORDER, ['catholic', 'orthodox', 'anglican', 'lutheran', 'coptic', 'shared']);
  for (const id of p.TRADITION_ORDER) {
    assert.ok(p.TRADITIONS[id].name.length > 3 && p.TRADITIONS[id].about.length > 10, id);
    assert.ok(p.STRANDS.some(s => s.tradition === id), `${id} has no strand`);
  }
});

test('beads: every strand says whose it is, and every bead on it has a prayer', () => {
  assert.equal(new Set(p.STRANDS.map(s => s.id)).size, p.STRANDS.length, 'a strand id is used twice');
  assert.equal(new Set(p.STRANDS.map(s => s.name)).size, p.STRANDS.length, 'two strands share a name');
  for (const s of p.STRANDS) {
    assert.ok(p.TRADITIONS[s.tradition], `${s.id}: unknown tradition ${s.tradition}`);
    assert.ok(s.name.length <= 30, `${s.id}: "${s.name}" is too long for the button at the top`);
    assert.ok(s.about.length >= 10 && s.about.length <= 44 && !/\.$/.test(s.about), `${s.id}: "${s.about}"`);
    assert.ok(s.done.length > 5, s.id);
    for (const when of [MONDAY_MORNING, { day: 0, hour: 22, simple: 'thanks' }, { day: 6, hour: 15, simple: 'beStill' }]) {
      const beads = s.beads(when);
      assert.ok(beads.length >= 4, `${s.id} has ${beads.length} beads`);
      assert.ok(s.tag(when).length > 3, s.id);
      assert.ok(['cross', 'medal'].includes(beads[0].kind), `${s.id} does not begin at a cross or a medal`);
      for (const b of beads) {
        assert.ok(p.PRAYERS[b.prayer], `${s.id}: no prayer called ${b.prayer}`);
        assert.ok(['cross', 'large', 'small', 'medal'].includes(b.kind), `${s.id}: ${b.kind}`);
        assert.ok(b.place.length > 2, `${s.id}: a bead with no place`);
        if (b.count) assert.match(b.count, /^\d+ of \d+$/);
      }
    }
  }
  // Places are saved under these two ids from before there were traditions.
  assert.equal(strand('rosary').tradition, 'catholic');
  assert.equal(strand('simple').tradition, 'shared');
  assert.equal(p.strandFor('no such strand').id, 'rosary');
  assert.equal(p.strandFor(null).id, 'rosary');
  assert.equal(p.strandFor('coptic').id, 'coptic');
});

test('beads: each strand keeps the count its tradition keeps', () => {
  // Catholic rosary: creed, six Our Fathers, three and then five tens of Hail Marys, the Hail Holy Queen.
  const rosary = strand('rosary').beads(MONDAY_MORNING);
  assert.equal(rosary.length, 61);
  assert.equal(count(rosary, 'hailMary'), 53);
  assert.equal(count(rosary, 'ourFather'), 6);
  assert.equal(rosary[0].prayer, 'creed');
  assert.equal(rosary.at(-1).prayer, 'holyQueen');
  assert.match(rosary[5].place, /^First Joyful Mystery: The Annunciation$/);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(p.mysteriesFor), ['Glorious', 'Joyful', 'Sorrowful', 'Glorious', 'Luminous', 'Sorrowful', 'Joyful']);

  // Seven Sorrows: an Our Father and seven Hail Marys for each, then three more.
  const sorrows = strand('sorrows').beads(MONDAY_MORNING);
  assert.equal(count(sorrows, 'ourFather'), 7);
  assert.equal(count(sorrows, 'hailMary'), 7 * 7 + 3);
  assert.equal(p.SORROWS.length, 7);
  for (const s of p.SORROWS) assert.ok(sorrows.some(b => b.place.includes(s)), s);

  // Orthodox prayer rope: the Jesus Prayer on every knot.
  assert.equal(count(strand('rope').beads(MONDAY_MORNING), 'jesus'), 33);
  assert.equal(count(strand('rope100').beads(MONDAY_MORNING), 'jesus'), 100);
  assert.equal(strand('rope100').beads(MONDAY_MORNING).filter(b => b.prayer === 'jesus' && b.kind === 'large').length, 4, 'a bead after each 25');
  assert.equal(p.PRAYERS.jesus.text, 'Lord Jesus Christ, Son of God, have mercy on me, a sinner.');

  // Anglican beads: a cross and thirty-three beads (invitatory, four cruciforms, four weeks of seven).
  const anglican = strand('anglican').beads(MONDAY_MORNING);
  assert.equal(count(anglican, 'jesus'), 28);
  assert.equal(count(anglican, 'trisagionWest'), 4);
  assert.equal(anglican.slice(0, 34).filter(b => b.kind !== 'cross').length, 33, 'thirty-three beads after the cross');
  assert.equal(anglican[0].kind, 'cross');
  assert.equal(anglican.at(-2).prayer, 'lordsPrayer', "the Lord's Prayer, back at the invitatory bead");
  assert.equal(anglican.at(-1).kind, 'cross');

  // Coptic: Lord, have mercy, forty-one times.
  assert.equal(count(strand('coptic').beads(MONDAY_MORNING), 'kyrie'), 41);

  // Luther: the cross, the Creed, the Lord's Prayer, then his morning prayer or, later in the day, his evening one.
  const order = hour => strand('luther').beads({ ...MONDAY_MORNING, hour }).map(b => b.prayer);
  assert.deepEqual(order(6), ['lutherCross', 'creedLuther', 'lordsPrayer', 'lutherMorning']);
  assert.deepEqual(order(14), ['lutherCross', 'creedLuther', 'lordsPrayer', 'lutherMorning']);
  assert.deepEqual(order(15), ['lutherCross', 'creedLuther', 'lordsPrayer', 'lutherEvening']);
  assert.deepEqual(order(23), ['lutherCross', 'creedLuther', 'lordsPrayer', 'lutherEvening']);
  assert.equal(strand('luther').tag({ ...MONDAY_MORNING, hour: 6 }), 'For the morning');
  assert.equal(strand('luther').tag({ ...MONDAY_MORNING, hour: 21 }), 'For the evening');

  // Simple beads: thirty-three of the line you chose.
  for (const key of p.SIMPLE_PRAYERS) {
    const beads = strand('simple').beads({ ...MONDAY_MORNING, simple: key });
    assert.equal(count(beads, key), 33, key);
  }
});

test('beads: the lines offered for the simple strand are short, real, and checked when read back', () => {
  assert.equal(new Set(p.SIMPLE_PRAYERS).size, p.SIMPLE_PRAYERS.length);
  assert.ok(p.SIMPLE_PRAYERS.length >= 10);
  assert.equal(p.SIMPLE_PRAYERS[0], 'jesus', 'the Jesus Prayer comes first');
  for (const key of p.SIMPLE_PRAYERS) {
    assert.ok(p.PRAYERS[key], key);
    assert.ok(p.PRAYERS[key].text.length <= 80, `${key} is too long to say on every bead`);
    assert.ok(p.isSimplePrayer(key));
  }
  for (const bad of [null, undefined, 7, '', 'creed', 'hailMary', 'no such prayer', {}]) assert.equal(p.isSimplePrayer(bad), false, String(bad));
});

test('beads: every prayer has a name, a text and where its wording comes from, and every one is used', () => {
  const used = new Set(p.SIMPLE_PRAYERS);
  for (const s of p.STRANDS) {
    for (const hour of [8, 20]) for (const b of s.beads({ ...MONDAY_MORNING, hour })) used.add(b.prayer);
  }
  for (const [key, prayer] of Object.entries(p.PRAYERS)) {
    assert.ok(prayer.name.length >= 5 && prayer.name.length <= 32, `${key}: name "${prayer.name}"`);
    assert.ok(prayer.text.length >= 10, key);
    assert.match(prayer.text, /[.!]$/, `${key} does not end with a full stop`);
    assert.ok(!/\s{2,}/.test(prayer.text), `${key} has a double space`);
    assert.ok(prayer.from.length >= 8, `${key} does not say where its wording comes from`);
    // a text nobody prays would still be recorded for the voice-overs
    assert.ok(used.has(key), `${key} is not on any strand`);
  }
});

test('beads: nothing that someone holds the rights to', () => {
  const everything = Object.values(p.PRAYERS).map(x => x.text).join('\n');
  // the modern Mass translation of the creed (ICEL, 2010)
  assert.ok(!/is seated at the right hand/.test(everything));
  assert.ok(!/from there he will come/.test(everything));
  // the Chaplet of Divine Mercy (the English is the Marian Fathers', 1987)
  assert.ok(!/sorrowful Passion/i.test(everything));
  assert.ok(!/Eternal Father, I offer/i.test(everything));
  // modern Bible translations: Scripture here is the King James Version only
  for (const [key, prayer] of Object.entries(p.PRAYERS)) {
    if (/\b(Psalm|Luke|John|Mark|Matthew|Revelation|Corinthians) \d+:\d+/.test(prayer.from)) {
      assert.match(prayer.from, /King James Version/, `${key}: which translation is this?`);
    }
    assert.ok(!/\b(NIV|ESV|NRSV|NABRE|NLT|ICEL)\b/.test(prayer.from), key);
  }
  // the old wording, not a modern one
  assert.match(p.PRAYERS.creed.text, /sitteth at the right hand of God/);
  assert.match(p.PRAYERS.creedLuther.text, /the holy Christian Church/);
  assert.match(p.PRAYERS.lutherMorning.text, /^I thank Thee, my Heavenly Father, through Jesus Christ, Thy dear Son, that Thou hast kept me this night from all harm and danger;/);
  assert.match(p.PRAYERS.lutherEvening.text, /^I thank Thee, my Heavenly Father, through Jesus Christ, Thy dear Son, that Thou hast graciously kept me this day,/);
});
