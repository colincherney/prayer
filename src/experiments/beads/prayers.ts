// Texts and bead layouts for the Prayer sets experiment (called Prayer beads until 19 Dec 2026).
//
// Every text is free of copyright: Scripture from the King James Version, the 1662 and 1928 Books of Common Prayer,
// the Baltimore Catechism (1885), Luther's Small Catechism in the 1921 Triglotta translation, and prayers whose
// English wording has been in common use for more than a century. Left out on purpose because someone holds the
// rights: the Chaplet of Divine Mercy (the English is the Marian Fathers', 1987), the Pearls of Life (Martin
// Lönnebo, 1995), and the modern Mass translation of the creed.
//
// No imports: the tests load this file on its own.

/* ------------------------------ whose prayer it is ------------------------------ */

export const TRADITIONS = {
  catholic: { name: 'Catholic', about: 'The rosary and the prayers Catholics learn by heart.' },
  orthodox: { name: 'Orthodox', about: 'The prayer rope and the prayers that open every Orthodox service.' },
  anglican: { name: 'Anglican', about: 'Anglican prayer beads, also used by Methodists and other Protestants.' },
  lutheran: { name: 'Lutheran', about: 'The order Luther gives for morning and evening in the Small Catechism.' },
  coptic: { name: 'Coptic Orthodox', about: 'Lord, have mercy, forty-one times, as in the Coptic hours.' },
  shared: { name: 'Any tradition', about: 'One short line on every bead. Choose the line.' },
} as const;
export type TraditionId = keyof typeof TRADITIONS;
export const TRADITION_ORDER: TraditionId[] = ['catholic', 'orthodox', 'anglican', 'lutheran', 'coptic', 'shared'];

/* ------------------------------ the prayers ------------------------------ */

// `from` is where the wording comes from, shown under the prayer.
export const PRAYERS = {
  // Said across the traditions.
  signCross: {
    name: 'The Sign of the Cross',
    from: 'Traditional',
    text: 'In the name of the Father, and of the Son, and of the Holy Spirit. Amen.',
  },
  ourFather: {
    name: 'Our Father',
    from: 'Matthew 6, traditional wording',
    text:
      'Our Father, who art in heaven, hallowed be thy name; thy kingdom come, thy will be done on earth as it is in ' +
      'heaven. Give us this day our daily bread, and forgive us our trespasses, as we forgive those who trespass against ' +
      'us; and lead us not into temptation, but deliver us from evil. Amen.',
  },
  lordsPrayer: {
    name: 'The Lord’s Prayer',
    from: 'Book of Common Prayer, 1928',
    text:
      'Our Father, who art in heaven, hallowed be thy Name, thy kingdom come, thy will be done, on earth as it is in ' +
      'heaven. Give us this day our daily bread. And forgive us our trespasses, as we forgive those who trespass against ' +
      'us. And lead us not into temptation, but deliver us from evil. For thine is the kingdom, and the power, and the ' +
      'glory, for ever and ever. Amen.',
  },
  gloryBe: {
    name: 'Glory Be',
    from: 'Traditional',
    text:
      'Glory be to the Father, and to the Son, and to the Holy Spirit, as it was in the beginning, is now, and ever ' +
      'shall be, world without end. Amen.',
  },
  jesus: {
    name: 'The Jesus Prayer',
    from: 'Traditional, from Luke 18',
    text: 'Lord Jesus Christ, Son of God, have mercy on me, a sinner.',
  },

  // Catholic.
  creed: {
    name: 'The Apostles’ Creed',
    from: 'Baltimore Catechism, 1885',
    text:
      'I believe in God, the Father Almighty, Creator of heaven and earth; and in Jesus Christ, His only Son, our Lord; ' +
      'who was conceived by the Holy Ghost, born of the Virgin Mary, suffered under Pontius Pilate, was crucified, died, ' +
      'and was buried. He descended into hell; the third day He arose again from the dead; He ascended into heaven, ' +
      'sitteth at the right hand of God, the Father Almighty; from thence He shall come to judge the living and the ' +
      'dead. I believe in the Holy Ghost, the Holy Catholic Church, the communion of Saints, the forgiveness of sins, ' +
      'the resurrection of the body, and life everlasting. Amen.',
  },
  hailMary: {
    name: 'Hail Mary',
    from: 'Traditional',
    text:
      'Hail Mary, full of grace, the Lord is with thee. Blessed art thou among women, and blessed is the fruit of thy ' +
      'womb, Jesus. Holy Mary, Mother of God, pray for us sinners, now and at the hour of our death. Amen.',
  },
  holyQueen: {
    name: 'Hail, Holy Queen',
    from: 'Traditional',
    text:
      'Hail, holy Queen, Mother of mercy, our life, our sweetness and our hope. To thee do we cry, poor banished children ' +
      'of Eve; to thee do we send up our sighs, mourning and weeping in this valley of tears. Turn then, most gracious ' +
      'advocate, thine eyes of mercy toward us, and after this our exile show unto us the blessed fruit of thy womb, ' +
      'Jesus. O clement, O loving, O sweet Virgin Mary. Pray for us, O holy Mother of God, that we may be made worthy of ' +
      'the promises of Christ. Amen.',
  },
  angelOfGod: {
    name: 'Angel of God',
    from: 'Traditional',
    text:
      'Angel of God, my guardian dear, to whom God’s love commits me here, ever this day be at my side, to light and ' +
      'guard, to rule and guide. Amen.',
  },
  memorare: {
    name: 'The Memorare',
    from: 'Traditional',
    text:
      'Remember, O most gracious Virgin Mary, that never was it known that anyone who fled to thy protection, implored ' +
      'thy help, or sought thy intercession was left unaided. Inspired by this confidence, I fly unto thee, O Virgin of ' +
      'virgins, my Mother; to thee do I come, before thee I stand, sinful and sorrowful. O Mother of the Word Incarnate, ' +
      'despise not my petitions, but in thy mercy hear and answer me. Amen.',
  },
  animaChristi: {
    name: 'Soul of Christ',
    from: 'Traditional (the Anima Christi)',
    text:
      'Soul of Christ, sanctify me. Body of Christ, save me. Blood of Christ, inebriate me. Water from the side of ' +
      'Christ, wash me. Passion of Christ, strengthen me. O good Jesus, hear me. Within thy wounds hide me. Suffer me ' +
      'not to be separated from thee. From the malicious enemy defend me. In the hour of my death call me, and bid me ' +
      'come unto thee, that with thy saints I may praise thee for ever and ever. Amen.',
  },
  comeHolySpirit: {
    name: 'Come, Holy Spirit',
    from: 'Traditional',
    text:
      'Come, Holy Spirit, fill the hearts of thy faithful, and kindle in them the fire of thy love. Send forth thy ' +
      'Spirit, and they shall be created, and thou shalt renew the face of the earth.',
  },
  contrition: {
    name: 'Act of Contrition',
    from: 'Baltimore Catechism, 1885',
    text:
      'O my God, I am heartily sorry for having offended Thee, and I detest all my sins, because I dread the loss of ' +
      'heaven and the pains of hell, but most of all because they offend Thee, my God, who art all good and deserving of ' +
      'all my love. I firmly resolve, with the help of Thy grace, to confess my sins, to do penance, and to amend my ' +
      'life. Amen.',
  },
  stMichael: {
    name: 'Prayer to Saint Michael',
    from: 'Traditional (Pope Leo XIII, 1886)',
    text:
      'Saint Michael the Archangel, defend us in battle; be our protection against the wickedness and snares of the ' +
      'devil. May God rebuke him, we humbly pray; and do thou, O Prince of the heavenly host, by the power of God, ' +
      'thrust into hell Satan and all the evil spirits who prowl about the world seeking the ruin of souls. Amen.',
  },

  // Orthodox: the prayers that open every service, and the rope.
  gloryToThee: {
    name: 'Glory to Thee',
    from: 'Traditional',
    text: 'Glory to thee, our God, glory to thee.',
  },
  heavenlyKing: {
    name: 'O Heavenly King',
    from: 'Traditional',
    text:
      'O heavenly King, the Comforter, the Spirit of Truth, who art in all places and fillest all things; Treasury of ' +
      'good things and Giver of life: come and take up thine abode in us, and cleanse us from every stain, and save our ' +
      'souls, O Good One.',
  },
  trisagion: {
    name: 'The Trisagion',
    from: 'Traditional. Said three times',
    text: 'Holy God, Holy Mighty, Holy Immortal, have mercy on us.',
  },
  gloryNowAndEver: {
    name: 'Glory, now and ever',
    from: 'Traditional',
    text: 'Glory to the Father, and to the Son, and to the Holy Spirit, both now and ever, and unto ages of ages. Amen.',
  },
  holyTrinity: {
    name: 'O Most Holy Trinity',
    from: 'Traditional',
    text:
      'O most holy Trinity, have mercy on us. O Lord, cleanse us from our sins. O Master, pardon our transgressions. O ' +
      'Holy One, visit and heal our infirmities, for thy Name’s sake.',
  },
  mercyThrice: {
    name: 'Lord, have mercy',
    from: 'Traditional',
    text: 'Lord, have mercy. Lord, have mercy. Lord, have mercy.',
  },

  // Anglican.
  inTheName: {
    name: 'In the Name of God',
    from: 'Traditional',
    text: 'In the Name of God, Father, Son, and Holy Spirit. Amen.',
  },
  makeSpeed: {
    name: 'O God, make speed to save us',
    from: 'Book of Common Prayer, 1662',
    text:
      'O God, make speed to save us. O Lord, make haste to help us. Glory be to the Father, and to the Son, and to the ' +
      'Holy Ghost; as it was in the beginning, is now, and ever shall be, world without end. Amen.',
  },
  trisagionWest: {
    name: 'The Trisagion',
    from: 'Traditional',
    text: 'Holy God, Holy and Mighty, Holy Immortal One, have mercy upon us.',
  },
  blessTheLord: {
    name: 'Let us bless the Lord',
    from: 'Book of Common Prayer',
    text: 'Let us bless the Lord. Thanks be to God.',
  },
  purity: {
    name: 'The Collect for Purity',
    from: 'Book of Common Prayer, 1662',
    text:
      'Almighty God, unto whom all hearts be open, all desires known, and from whom no secrets are hid: cleanse the ' +
      'thoughts of our hearts by the inspiration of thy Holy Spirit, that we may perfectly love thee, and worthily ' +
      'magnify thy holy Name; through Christ our Lord. Amen.',
  },
  lightenDarkness: {
    name: 'Lighten our darkness',
    from: 'Book of Common Prayer, 1662',
    text:
      'Lighten our darkness, we beseech thee, O Lord; and by thy great mercy defend us from all perils and dangers of ' +
      'this night; for the love of thy only Son, our Saviour, Jesus Christ. Amen.',
  },
  chrysostom: {
    name: 'A Prayer of Saint Chrysostom',
    from: 'Book of Common Prayer, 1662',
    text:
      'Almighty God, who hast given us grace at this time with one accord to make our common supplications unto thee; ' +
      'and dost promise that when two or three are gathered together in thy Name thou wilt grant their requests: fulfil ' +
      'now, O Lord, the desires and petitions of thy servants, as may be most expedient for them; granting us in this ' +
      'world knowledge of thy truth, and in the world to come life everlasting. Amen.',
  },
  grace: {
    name: 'The Grace',
    from: '2 Corinthians 13, Book of Common Prayer, 1662',
    text:
      'The grace of our Lord Jesus Christ, and the love of God, and the fellowship of the Holy Ghost, be with us all ' +
      'evermore. Amen.',
  },

  // Lutheran: the Small Catechism (1529), in the 1921 Triglotta translation.
  lutherCross: {
    name: 'In the name of God',
    from: 'Luther’s Small Catechism, 1529',
    text: 'In the name of God the Father, Son, and Holy Ghost. Amen.',
  },
  creedLuther: {
    name: 'The Apostles’ Creed',
    from: 'Luther’s Small Catechism, 1529',
    text:
      'I believe in God the Father Almighty, Maker of heaven and earth. And in Jesus Christ, His only Son, our Lord; who ' +
      'was conceived by the Holy Ghost, born of the Virgin Mary; suffered under Pontius Pilate, was crucified, dead, and ' +
      'buried; He descended into hell; the third day He rose again from the dead; He ascended into heaven, and sitteth ' +
      'on the right hand of God the Father Almighty; from thence He shall come to judge the quick and the dead. I ' +
      'believe in the Holy Ghost; the holy Christian Church, the communion of saints; the forgiveness of sins; the ' +
      'resurrection of the body; and the life everlasting. Amen.',
  },
  lutherMorning: {
    name: 'Luther’s Morning Prayer',
    from: 'Luther’s Small Catechism, 1529',
    text:
      'I thank Thee, my Heavenly Father, through Jesus Christ, Thy dear Son, that Thou hast kept me this night from all ' +
      'harm and danger; and I pray Thee to keep me this day also from sin and all evil, that all my doings and life may ' +
      'please Thee. For into Thy hands I commend myself, my body and soul, and all things. Let Thy holy angel be with ' +
      'me, that the Wicked Foe may have no power over me. Amen.',
  },
  lutherEvening: {
    name: 'Luther’s Evening Prayer',
    from: 'Luther’s Small Catechism, 1529',
    text:
      'I thank Thee, my Heavenly Father, through Jesus Christ, Thy dear Son, that Thou hast graciously kept me this day, ' +
      'and I pray Thee to forgive me all my sins, where I have done wrong, and graciously keep me this night. For into ' +
      'Thy hands I commend myself, my body and soul, and all things. Let Thy holy angel be with me, that the Wicked Foe ' +
      'may have no power over me. Amen.',
  },

  // Coptic Orthodox.
  copticCross: {
    name: 'In the name of the Father',
    from: 'Traditional',
    text: 'In the name of the Father, and the Son, and the Holy Spirit, one God. Amen.',
  },
  kyrie: {
    name: 'Kyrie eleison',
    from: 'Traditional',
    text: 'Lord, have mercy.',
  },

  // Short lines for the simple strand, any tradition.
  publican: {
    name: 'The tax collector’s prayer',
    from: 'Luke 18:13, King James Version',
    text: 'God be merciful to me a sinner.',
  },
  kyrieChriste: {
    name: 'Lord, have mercy',
    from: 'Traditional (the Kyrie)',
    text: 'Lord, have mercy. Christ, have mercy. Lord, have mercy.',
  },
  comeSpirit: {
    name: 'Come, Holy Spirit',
    from: 'Traditional',
    text: 'Come, Holy Spirit.',
  },
  comeLordJesus: {
    name: 'Come, Lord Jesus',
    from: 'Revelation 22:20, King James Version',
    text: 'Even so, come, Lord Jesus.',
  },
  myLord: {
    name: 'My Lord and my God',
    from: 'John 20:28, King James Version',
    text: 'My Lord and my God.',
  },
  shepherd: {
    name: 'The Lord is my shepherd',
    from: 'Psalm 23:1, King James Version',
    text: 'The Lord is my shepherd; I shall not want.',
  },
  beStill: {
    name: 'Be still',
    from: 'Psalm 46:10, King James Version',
    text: 'Be still, and know that I am God.',
  },
  cleanHeart: {
    name: 'A clean heart',
    from: 'Psalm 51:10, King James Version',
    text: 'Create in me a clean heart, O God; and renew a right spirit within me.',
  },
  unbelief: {
    name: 'Help my unbelief',
    from: 'Mark 9:24, King James Version',
    text: 'Lord, I believe; help thou mine unbelief.',
  },
  thyWill: {
    name: 'Thy will be done',
    from: 'Matthew 6:10, King James Version',
    text: 'Thy will be done.',
  },
  trust: {
    name: 'A prayer of trust',
    from: 'From Psalm 31 and Luke 23',
    text: 'Into your hands, Lord, I commend my spirit.',
  },
  thanks: {
    name: 'A prayer of thanks',
    from: 'Written for Saint Central',
    text: 'Thank you, Lord, for this day and all it holds.',
  },
} as const;
export type PrayerKey = keyof typeof PRAYERS;

/** The short lines the simple strand can carry, in the order they are offered. */
export const SIMPLE_PRAYERS: PrayerKey[] = [
  'jesus', 'publican', 'kyrieChriste', 'comeSpirit', 'comeLordJesus', 'myLord', 'thyWill',
  'shepherd', 'beStill', 'cleanHeart', 'unbelief', 'trust', 'thanks',
];
export const isSimplePrayer = (v: unknown): v is PrayerKey => typeof v === 'string' && (SIMPLE_PRAYERS as string[]).includes(v);

/* ------------------------------ the rosary's mysteries, and the seven sorrows ------------------------------ */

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

export const SORROWS = [
  'The Prophecy of Simeon',
  'The Flight into Egypt',
  'The Loss of the Child Jesus in the Temple',
  'Mary Meets Jesus on the Way to Calvary',
  'Jesus Dies on the Cross',
  'Mary Receives the Body of Jesus',
  'Jesus Is Laid in the Tomb',
] as const;

/* ------------------------------ beads ------------------------------ */

export type Bead = {
  kind: 'cross' | 'large' | 'small' | 'medal';
  prayer: PrayerKey;
  /** Where you are, in words: "Third Joyful Mystery: The Nativity". */
  place: string;
  /** "4 of 10" within a group, if it's in one. */
  count?: string;
};

const ORD = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh'];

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

/** The Servite chaplet: an Our Father and seven Hail Marys for each of Mary's seven sorrows, then three for her tears. */
export function sevenSorrows(): Bead[] {
  const beads: Bead[] = [{ kind: 'medal', prayer: 'signCross', place: 'Begin at the medal' }];
  SORROWS.forEach((sorrow, d) => {
    const place = `${ORD[d]} Sorrow: ${sorrow}`;
    beads.push({ kind: 'large', prayer: 'ourFather', place });
    for (let i = 0; i < 7; i++) beads.push({ kind: 'small', prayer: 'hailMary', place, count: `${i + 1} of 7` });
  });
  for (let i = 0; i < 3; i++) beads.push({ kind: 'small', prayer: 'hailMary', place: 'In honor of Mary’s tears', count: `${i + 1} of 3` });
  beads.push({ kind: 'cross', prayer: 'gloryBe', place: 'Close at the cross' });
  return beads;
}

/** One prayer on each bead of a short strand: a tradition's prayers, to learn by heart. */
function byHeart(first: Bead['kind'], prayers: PrayerKey[], place: (i: number) => string): Bead[] {
  return prayers.map((prayer, i) => ({
    kind: i === 0 ? first : i === prayers.length - 1 ? 'medal' : 'large',
    prayer,
    place: place(i),
    count: `${i + 1} of ${prayers.length}`,
  }));
}

/** The Orthodox prayer rope: the Jesus Prayer on every knot, with a bead after each quarter on the long rope. */
export function prayerRope(knots: 33 | 100): Bead[] {
  const beads: Bead[] = [{ kind: 'cross', prayer: 'signCross', place: 'Begin at the cross' }];
  const every = knots === 100 ? 25 : 11;
  for (let i = 0; i < knots; i++) {
    beads.push({ kind: (i + 1) % every === 0 ? 'large' : 'small', prayer: 'jesus', place: 'One knot, one prayer', count: `${i + 1} of ${knots}` });
  }
  beads.push({ kind: 'medal', prayer: 'gloryNowAndEver', place: 'Close' });
  return beads;
}

/** Anglican prayer beads: the cross, the invitatory bead, then four cruciform beads each followed by a week of seven. */
export function anglicanBeads(): Bead[] {
  const beads: Bead[] = [
    { kind: 'cross', prayer: 'inTheName', place: 'Begin at the cross' },
    { kind: 'large', prayer: 'makeSpeed', place: 'The invitatory bead' },
  ];
  for (let w = 0; w < 4; w++) {
    beads.push({ kind: 'large', prayer: 'trisagionWest', place: `${ORD[w]} cruciform bead` });
    for (let i = 0; i < 7; i++) beads.push({ kind: 'small', prayer: 'jesus', place: `${ORD[w]} week`, count: `${i + 1} of 7` });
  }
  beads.push({ kind: 'large', prayer: 'lordsPrayer', place: 'Back at the invitatory bead' });
  beads.push({ kind: 'cross', prayer: 'blessTheLord', place: 'Close at the cross' });
  return beads;
}

/** Luther's order for the start and the end of the day. Before three in the afternoon it is the morning's. */
export function lutherDaily(hour: number): Bead[] {
  const morning = hour < 15;
  return [
    { kind: 'cross', prayer: 'lutherCross', place: morning ? 'When you rise, bless yourself with the holy cross' : 'When you go to bed, bless yourself with the holy cross' },
    { kind: 'large', prayer: 'creedLuther', place: 'Kneeling or standing, the Creed' },
    { kind: 'large', prayer: 'lordsPrayer', place: 'Then the Lord’s Prayer' },
    { kind: 'medal', prayer: morning ? 'lutherMorning' : 'lutherEvening', place: morning ? 'Then this little prayer, and go to your work with joy' : 'Then this little prayer, and go to sleep in peace' },
  ];
}

/** Forty-one times "Lord, have mercy", the count kept in the Coptic hours. */
export function copticKyrie(): Bead[] {
  const beads: Bead[] = [{ kind: 'cross', prayer: 'copticCross', place: 'Begin at the cross' }];
  for (let i = 0; i < 41; i++) beads.push({ kind: 'small', prayer: 'kyrie', place: 'Lord, have mercy', count: `${i + 1} of 41` });
  beads.push({ kind: 'medal', prayer: 'ourFather', place: 'Close' });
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

/* ------------------------------ strands ------------------------------ */

/** What a strand needs to know to lay out its beads. */
export type StrandDay = { day: number; hour: number; simple: PrayerKey };
export type Strand = {
  id: string;
  tradition: TraditionId;
  name: string;
  /** A few words under the name in the list. */
  about: string;
  beads: (when: StrandDay) => Bead[];
  /** The line over the beads. */
  tag: (when: StrandDay) => string;
  /** What the card says when the last bead is prayed. */
  done: string;
};

const SWIPE = 'Swipe up, one bead at a time';
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// 'rosary' and 'simple' keep the ids they have always been saved under.
export const STRANDS: Strand[] = [
  {
    id: 'rosary',
    tradition: 'catholic',
    name: 'The Rosary',
    about: 'Five decades, with the mysteries for today',
    beads: w => rosary(mysteriesFor(w.day)),
    tag: w => `${mysteriesFor(w.day)} Mysteries, for ${DAYS[w.day]}`,
    done: 'The whole rosary, prayed.',
  },
  {
    id: 'sorrows',
    tradition: 'catholic',
    name: 'The Seven Sorrows',
    about: 'Seven Hail Marys for each sorrow of Mary',
    beads: sevenSorrows,
    tag: () => 'The Seven Sorrows of Mary',
    done: 'The seven sorrows, prayed.',
  },
  {
    id: 'catholicPrayers',
    tradition: 'catholic',
    name: 'Catholic prayers by heart',
    about: 'Eleven prayers, one on each bead',
    beads: () =>
      byHeart(
        'cross',
        ['signCross', 'ourFather', 'hailMary', 'gloryBe', 'angelOfGod', 'comeHolySpirit', 'contrition', 'animaChristi', 'memorare', 'stMichael', 'holyQueen'],
        () => 'A prayer to know by heart',
      ),
    tag: () => 'One prayer on each bead',
    done: 'Eleven prayers, prayed.',
  },
  {
    id: 'rope',
    tradition: 'orthodox',
    name: 'Prayer rope, 33 knots',
    about: 'The Jesus Prayer on every knot',
    beads: () => prayerRope(33),
    tag: () => 'One knot, one prayer',
    done: 'Thirty-three times, prayed.',
  },
  {
    id: 'rope100',
    tradition: 'orthodox',
    name: 'Prayer rope, 100 knots',
    about: 'The Jesus Prayer, a bead after every 25',
    beads: () => prayerRope(100),
    tag: () => 'One knot, one prayer',
    done: 'A hundred times, prayed.',
  },
  {
    id: 'trisagionPrayers',
    tradition: 'orthodox',
    name: 'The Trisagion Prayers',
    about: 'The prayers that open every service',
    beads: () =>
      byHeart('cross', ['signCross', 'gloryToThee', 'heavenlyKing', 'trisagion', 'gloryNowAndEver', 'holyTrinity', 'mercyThrice', 'ourFather'], () => 'The opening prayers'),
    tag: () => 'One prayer on each bead',
    done: 'The opening prayers, prayed.',
  },
  {
    id: 'anglican',
    tradition: 'anglican',
    name: 'Anglican prayer beads',
    about: 'Four weeks of seven, thirty-three beads',
    beads: anglicanBeads,
    tag: () => 'Four weeks of seven',
    done: 'Once round the beads, prayed.',
  },
  {
    id: 'commonPrayer',
    tradition: 'anglican',
    name: 'From the Book of Common Prayer',
    about: 'Six prayers from 1662, one on each bead',
    beads: () => byHeart('cross', ['makeSpeed', 'purity', 'lordsPrayer', 'lightenDarkness', 'chrysostom', 'grace'], () => 'From the Book of Common Prayer'),
    tag: () => 'One prayer on each bead',
    done: 'Six prayers, prayed.',
  },
  {
    id: 'luther',
    tradition: 'lutheran',
    name: 'Luther’s morning and evening',
    about: 'Cross, Creed, Lord’s Prayer and his prayer',
    beads: w => lutherDaily(w.hour),
    tag: w => (w.hour < 15 ? 'For the morning' : 'For the evening'),
    done: 'Go in peace.',
  },
  {
    id: 'coptic',
    tradition: 'coptic',
    name: 'Kyrie eleison, 41 times',
    about: 'Lord, have mercy, on every bead',
    beads: copticKyrie,
    tag: () => 'Lord, have mercy',
    done: 'Forty-one times, prayed.',
  },
  {
    id: 'simple',
    tradition: 'shared',
    name: 'Simple beads',
    about: 'Thirty-three beads and one short line',
    beads: w => simpleBeads(w.simple),
    tag: () => SWIPE,
    done: 'Thirty-three times, prayed.',
  },
];
export const strandFor = (id: unknown): Strand => STRANDS.find(s => s.id === id) ?? STRANDS[0];
