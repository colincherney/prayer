// Prayer sets in Spanish (src/experiments/beads/spanish.ts): every prayer, strand and line the screen can show has its
// Spanish, the wording is old enough to be free, English is left exactly as it was, and the Spanish voices have
// their own folders in the bucket.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

function load(file, deps = {}) {
  const source = readFileSync(path.join(__dirname, '../src/experiments/beads', file), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, name => deps[name] ?? {});
  return mod.exports;
}
const P = load('prayers.ts');
const V = load('voices.ts');
const S = load('spanish.ts', { './prayers': P, './voices': V });

const WHEN = [];
for (let day = 0; day < 7; day++) for (const hour of [8, 20]) WHEN.push({ day, hour, simple: 'jesus' });

test('beads in Spanish: every prayer has a name, a source and its words', () => {
  assert.deepEqual(Object.keys(S.PRAYERS_ES).sort(), Object.keys(P.PRAYERS).sort());
  for (const [key, prayer] of Object.entries(S.PRAYERS_ES)) {
    assert.ok(prayer.name.length >= 5 && prayer.name.length <= 32, `${key}: name "${prayer.name}"`);
    assert.ok(prayer.text.length >= 10, key);
    assert.match(prayer.text, /[.!]$/, `${key} does not end with a full stop`);
    assert.ok(!/\s{2,}/.test(prayer.text), `${key} has a double space`);
    assert.ok(prayer.from.length >= 8, `${key} does not say where its wording comes from`);
    assert.notEqual(prayer.text, P.PRAYERS[key].text, `${key} is still in English`);
    assert.equal(S.prayerIn('es', key), prayer);
    assert.equal(S.prayerIn('en', key), P.PRAYERS[key], 'English is the prayer prayers.ts holds');
  }
  // the lines offered for the simple strand stay short enough to say on every bead
  for (const key of P.SIMPLE_PRAYERS) assert.ok(S.PRAYERS_ES[key].text.length <= 90, `${key} is too long to say on every bead`);
});

test('beads in Spanish: nothing that someone holds the rights to', () => {
  const everything = Object.values(S.PRAYERS_ES).map(x => x.text).join('\n');
  // the Lord's Prayer agreed for the liturgy in 1988, and the modern Mass creed
  assert.ok(!/perdona nuestras ofensas/i.test(everything));
  assert.ok(!/los que nos ofenden/i.test(everything));
  assert.ok(!/de la misma naturaleza del Padre/i.test(everything));
  // the Chaplet of Divine Mercy
  assert.ok(!/dolorosa Pasión/i.test(everything));
  // Scripture is the Reina-Valera of 1909, never a modern translation
  for (const [key, prayer] of Object.entries(S.PRAYERS_ES)) {
    if (/\b(Salmo|Lucas|Juan|Marcos|Mateo|Apocalipsis|Corintios) \d+:\d+/.test(prayer.from) && key !== 'thyWill') {
      assert.match(prayer.from, /Reina-Valera 1909/, `${key}: which translation is this?`);
    }
    assert.ok(!/\b(NVI|RVR|1960|DHH|NTV|LBLA|BLP)\b/.test(prayer.from), key);
  }
  // the old wording, not a modern one
  assert.match(S.PRAYERS_ES.ourFather.text, /perdónanos nuestras deudas, así como nosotros perdonamos a nuestros deudores/);
  assert.match(S.PRAYERS_ES.creed.text, /la vida perdurable/);
  assert.match(S.PRAYERS_ES.creedLuther.text, /la santa Iglesia cristiana/);
  assert.equal(S.PRAYERS_ES.jesus.text, 'Señor Jesucristo, Hijo de Dios, ten piedad de mí, pecador.');
});

test('beads in Spanish: every strand and tradition is named, and fits where the English fits', () => {
  assert.deepEqual(Object.keys(S.STRANDS_ES).sort(), P.STRANDS.map(s => s.id).sort());
  assert.deepEqual(Object.keys(S.TRADITIONS_ES).sort(), Object.keys(P.TRADITIONS).sort());
  assert.equal(new Set(Object.values(S.STRANDS_ES).map(s => s.name)).size, P.STRANDS.length, 'two strands share a name');
  for (const strand of P.STRANDS) {
    const es = S.strandIn('es', strand);
    assert.equal(es, S.STRANDS_ES[strand.id]);
    assert.ok(es.name.length <= 30, `${strand.id}: "${es.name}" is too long for the button at the top`);
    assert.ok(es.about.length >= 10 && es.about.length <= 44 && !/\.$/.test(es.about), `${strand.id}: "${es.about}"`);
    assert.ok(es.done.length > 5, strand.id);
    assert.equal(S.strandIn('en', strand), strand);
  }
  for (const id of P.TRADITION_ORDER) {
    const es = S.traditionIn('es', id, P.TRADITIONS[id]);
    assert.ok(es.name.length > 3 && es.about.length > 10, id);
    assert.notEqual(es.about, P.TRADITIONS[id].about);
    assert.equal(S.traditionIn('en', id, P.TRADITIONS[id]), P.TRADITIONS[id]);
  }
  for (const set of Object.keys(P.MYSTERIES)) assert.equal(S.MYSTERIES_ES[set].length, P.MYSTERIES[set].length, set);
  assert.equal(S.SORROWS_ES.length, P.SORROWS.length);
});

test('beads in Spanish: every line a strand can write has its Spanish, on every day and at every hour', () => {
  const missing = new Set();
  let lines = 0;
  for (const strand of P.STRANDS) {
    const whens = strand.id === 'simple' ? P.SIMPLE_PRAYERS.map(simple => ({ day: 1, hour: 8, simple })) : WHEN;
    for (const when of whens) {
      const tag = strand.tag(when);
      if (!S.hasSpanish(tag)) missing.add(`${strand.id} tag: ${tag}`);
      for (const bead of strand.beads(when)) {
        lines++;
        if (!S.hasSpanish(bead.place)) missing.add(`${strand.id}: ${bead.place}`);
        assert.ok(S.saidIn('es', bead.place).length > 2);
        assert.equal(S.saidIn('en', bead.place), bead.place);
        if (bead.count) assert.match(S.countIn('es', bead.count), /^\d+ de \d+$/);
      }
    }
  }
  assert.ok(lines > 1000);
  assert.deepEqual([...missing], [], 'these lines would be shown in English');
  assert.equal(S.saidIn('es', 'Third Joyful Mystery: The Nativity'), 'Tercer Misterio Gozoso: El Nacimiento');
  assert.equal(S.saidIn('es', 'After the Glory Be. Second Sorrowful Mystery: The Scourging at the Pillar'), 'Después del Gloria. Segundo Misterio Doloroso: La Flagelación');
  assert.equal(S.saidIn('es', 'Luminous Mysteries, for Thursday'), 'Misterios Luminosos, para el jueves');
  assert.equal(S.saidIn('es', 'Seventh Sorrow: Jesus Is Laid in the Tomb'), 'Séptimo Dolor: Jesús es puesto en el sepulcro');
  assert.equal(S.saidIn('es', 'Fourth week'), 'Cuarta semana');
  assert.equal(S.saidIn('es', 'something nobody translated'), 'something nobody translated', 'an unknown line is shown as it is, not blank');
  assert.equal(S.countIn('es', '4 of 10'), '4 de 10');
  assert.equal(S.countIn('en', '4 of 10'), '4 of 10');
  assert.equal(S.countIn('es', undefined), undefined);
});

test('beads in Spanish: the screen has every one of its own words in both languages', () => {
  assert.deepEqual(Object.keys(S.UI.es), Object.keys(S.UI.en));
  for (const [key, english] of Object.entries(S.UI.en)) {
    const spanish = S.UI.es[key];
    assert.equal(typeof spanish, typeof english, key);
    if (typeof english === 'function') {
      assert.match(spanish('Danielle', 'El Rosario'), /Danielle/, key);
      assert.match(english('Danielle', 'The Rosary'), /Danielle/, key);
    } else if (key !== 'spanishVoices') {
      assert.ok(spanish.length > 1, key);
      assert.notEqual(spanish, english, `${key} is still in English`);
    }
  }
  for (const yes of ['es', 'es-MX', 'es_419', 'ES-ar', 'es-US']) assert.equal(S.isSpanishTag(yes), true, yes);
  for (const no of ['en-US', 'est', 'eu-ES', 'pt-BR', '', null, undefined, 7]) assert.equal(S.isSpanishTag(no), false, String(no));
});

test('beads in Spanish: Danielle and Bjorn read it, from their own folders', () => {
  assert.deepEqual(V.VOICES.filter(v => v.langs.includes('es')).map(v => v.id), ['danielle', 'bjorn']);
  assert.deepEqual(V.VOICES.filter(v => v.langs.includes('en')).map(v => v.id), V.VOICES.map(v => v.id), 'every voice reads English');
  assert.equal(V.voiceFile('danielle', 'hailMary', 'es'), 'beads/danielle-es/hailMary.m4a');
  assert.equal(V.voiceFile('bjorn', 'ourFather', 'es'), 'beads/bjorn-es/ourFather.m4a');
  assert.equal(V.voiceFile('bjorn', 'ourFather', 'en'), 'beads/bjorn/ourFather.m4a');
  // a voice that has no Spanish hands over to the one of the same kind that has
  assert.equal(V.voiceOf('beth', 'es').id, 'danielle');
  assert.equal(V.voiceOf('rowan', 'es').id, 'bjorn');
  assert.equal(V.voiceOf('bjorn', 'es').id, 'bjorn');
  assert.equal(V.voiceOf('beth', 'en').id, 'beth');
  assert.equal(V.voiceOf(null, 'es').id, 'danielle');
  for (const v of V.VOICES) assert.ok(v.aboutEs.length > 5, v.id);
  assert.equal(V.isLang('es'), true);
  assert.equal(V.isLang('en'), true);
  for (const junk of [null, undefined, '', 'fr', 'ES', 3]) assert.equal(V.isLang(junk), false, String(junk));
});
