// Texts and bead layouts for the Prayer beads experiment. Traditional prayers, public domain.

export const PRAYERS = {
  creed: {
    name: 'The Apostles’ Creed',
    text:
      'I believe in God, the Father almighty, Creator of heaven and earth, and in Jesus Christ, his only Son, our Lord, ' +
      'who was conceived by the Holy Spirit, born of the Virgin Mary, suffered under Pontius Pilate, was crucified, died ' +
      'and was buried; he descended into hell; on the third day he rose again from the dead; he ascended into heaven, and ' +
      'is seated at the right hand of God the Father almighty; from there he will come to judge the living and the dead. ' +
      'I believe in the Holy Spirit, the holy catholic Church, the communion of saints, the forgiveness of sins, the ' +
      'resurrection of the body, and life everlasting. Amen.',
  },
  ourFather: {
    name: 'Our Father',
    text:
      'Our Father, who art in heaven, hallowed be thy name; thy kingdom come, thy will be done on earth as it is in ' +
      'heaven. Give us this day our daily bread, and forgive us our trespasses, as we forgive those who trespass against ' +
      'us; and lead us not into temptation, but deliver us from evil. Amen.',
  },
  hailMary: {
    name: 'Hail Mary',
    text:
      'Hail Mary, full of grace, the Lord is with thee. Blessed art thou among women, and blessed is the fruit of thy ' +
      'womb, Jesus. Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.',
  },
  gloryBe: {
    name: 'Glory Be',
    text:
      'Glory be to the Father, and to the Son, and to the Holy Spirit, as it was in the beginning, is now, and ever ' +
      'shall be, world without end. Amen.',
  },
  holyQueen: {
    name: 'Hail, Holy Queen',
    text:
      'Hail, holy Queen, Mother of mercy, our life, our sweetness and our hope. To thee do we cry, poor banished children ' +
      'of Eve; to thee do we send up our sighs, mourning and weeping in this valley of tears. Turn then, most gracious ' +
      'advocate, thine eyes of mercy toward us, and after this our exile show unto us the blessed fruit of thy womb, ' +
      'Jesus. O clement, O loving, O sweet Virgin Mary. Pray for us, O holy Mother of God, that we may be made worthy of ' +
      'the promises of Christ. Amen.',
  },
  jesus: {
    name: 'The Jesus Prayer',
    text: 'Lord Jesus Christ, Son of God, have mercy on me.',
  },
  trust: {
    name: 'A prayer of trust',
    text: 'Into your hands, Lord, I commend my spirit.',
  },
  thanks: {
    name: 'A prayer of thanks',
    text: 'Thank you, Lord, for this day and all it holds.',
  },
} as const;
export type PrayerKey = keyof typeof PRAYERS;

export const MYSTERIES = {
  Joyful: ['The Annunciation', 'The Visitation', 'The Nativity', 'The Presentation', 'The Finding in the Temple'],
  Sorrowful: ['The Agony in the Garden', 'The Scourging at the Pillar', 'The Crowning with Thorns', 'The Carrying of the Cross', 'The Crucifixion'],
  Glorious: ['The Resurrection', 'The Ascension', 'The Descent of the Holy Spirit', 'The Assumption', 'The Coronation of Mary'],
  Luminous: ['The Baptism in the Jordan', 'The Wedding at Cana', 'The Proclamation of the Kingdom', 'The Transfiguration', 'The Institution of the Eucharist'],
} as const;
export type MysterySet = keyof typeof MYSTERIES;

/** The customary set for each weekday, Sunday first. */
export function mysteriesFor(day: number): MysterySet {
  return (['Glorious', 'Joyful', 'Sorrowful', 'Glorious', 'Luminous', 'Sorrowful', 'Joyful'] as const)[day];
}

export type Bead = {
  kind: 'cross' | 'large' | 'small' | 'medal';
  prayer: PrayerKey;
  /** Where you are, in words: "Third Joyful Mystery: The Nativity". */
  place: string;
  /** "4 of 10" within a decade, if it's in one. */
  count?: string;
};

const ORD = ['First', 'Second', 'Third', 'Fourth', 'Fifth'];

export function rosary(set: MysterySet): Bead[] {
  const beads: Bead[] = [
    { kind: 'cross', prayer: 'creed', place: 'Begin at the cross' },
    { kind: 'large', prayer: 'ourFather', place: 'The opening prayers' },
  ];
  ['faith', 'hope', 'love'].forEach((v, i) =>
    beads.push({ kind: 'small', prayer: 'hailMary', place: `For the gift of ${v}`, count: `${i + 1} of 3` }),
  );
  MYSTERIES[set].forEach((m, d) => {
    const place = `${ORD[d]} ${set} Mystery: ${m}`;
    beads.push({ kind: 'large', prayer: 'ourFather', place: d === 0 ? place : `After the Glory Be. ${place}` });
    for (let i = 0; i < 10; i++) beads.push({ kind: 'small', prayer: 'hailMary', place, count: `${i + 1} of 10` });
  });
  beads.push({ kind: 'medal', prayer: 'holyQueen', place: 'Glory Be, then the closing prayer' });
  return beads;
}

export function simpleBeads(prayer: PrayerKey, n = 33): Bead[] {
  const beads: Bead[] = [{ kind: 'cross', prayer: 'ourFather', place: 'Begin at the cross' }];
  for (let i = 0; i < n; i++) {
    beads.push({ kind: (i + 1) % 11 === 0 ? 'large' : 'small', prayer, place: PRAYERS[prayer].name, count: `${i + 1} of ${n}` });
  }
  beads.push({ kind: 'medal', prayer: 'gloryBe', place: 'Close' });
  return beads;
}
