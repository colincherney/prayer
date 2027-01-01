// What Noah says under the board: one line for each pair as they come aboard, some for when nobody has come for a
// while, and some for when everyone is in. All of it is made up and only for fun, except for the few plain facts in it,
// which were checked against Genesis 6 and 7: three hundred cubits long, pitch inside and out, one door, sons called
// Shem, Ham and Japheth, Noah six hundred years old, and seven days' notice. (Noah holds the door, but he never says
// that he shuts it: "the Lord shut him in", Genesis 7:16.)
// Each line fits on two short lines of a small phone (LONGEST). Nobody is ever left behind in them.
// The verses at the end are the King James text, each compared with the whole verse by a script, letter for letter
// ("LORD" is written "Lord", as everywhere in the app).

import { ANIMALS, early, isDone, TWO_OF, type AnimalId, type Round } from './rules';

export const LONGEST = 62;

/** As each pair comes aboard. */
export const ABOARD: Record<AnimalId, string> = {
  elephant: 'The elephants are in. We sit a little lower now.',
  giraffe: 'The giraffes asked about the ceiling. I opened a hatch.',
  zebra: 'The zebras came in their pajamas. I respect that.',
  hippo: 'The hippos asked for the pool. I said, give it a week.',
  turtle: 'The turtles set off last spring. Right on time.',
  penguin: 'The penguins dressed up. I am still in my work robe.',
  owl: 'The owls will take the night watch. I did not ask twice.',
  fox: 'The foxes promised to behave. Paws crossed, I noticed.',
  bear: 'The bears want waking in spring. I wrote it down.',
  frog: 'The frogs say they do not mind a little rain.',
  camel: 'I offered the camels a drink. They had one in March.',
  hedgehog: 'The hedgehogs wanted a hug. We shook paws.',
  otter: 'The otters are holding paws. Everybody went quiet.',
  flamingo: 'The flamingos stand on one leg. It does save room.',
  snail: 'The snails were early. Nobody knows how.',
  sheep: 'I counted the sheep. Twice. I woke up at noon.',
};

/** At the start, and when it has been quiet for a few turns. */
export const WAITING: readonly string[] = [
  'No hurry. I am still looking for my other sandal.',
  'Two by two, please. There is room for everybody.',
  'I counted the doors again. Still one.',
  'Three hundred cubits long, and still no closet.',
  'Shem has the hay. Ham has the buckets. Japheth has a nap.',
  'Six hundred years old, and still carrying the bags.',
  'It smells of fresh pitch in here. Soon it will smell of goat.',
  'The woodpeckers promised. I have it in writing.',
  'I said to bring nothing. Everybody brought snacks.',
  'Somebody is humming. I hope they know a second song.',
  'I had a neat list. There is a hoof print on it now.',
  'My wife put labels on everything. She is a wise woman.',
  'Take your time. I am only holding the door.',
  'Somebody asked if we are nearly there. We have not left.',
];

/** When everyone is aboard. */
export const ALL_IN: readonly string[] = [
  'I counted twice. Then I sat down.',
  'That is everybody. Somebody is already asking for dinner.',
  'All in. Mind the tails, the door is about to close.',
  'Everyone found a friend and a dry place to sit.',
  'A full boat. I have never heard so much chewing.',
  'Well done. You may have my good chair.',
  'They are all in, and only one of them is standing on me.',
  'Now for the hard part: getting everybody to sleep.',
];

/** Under the rainbow: the rainbow's own verse, going in two by two, and a few about everything that lives. */
export const VERSES: readonly { text: string; ref: string }[] = [
  { text: 'I do set my bow in the cloud, and it shall be for a token of a covenant between me and the earth.', ref: 'Genesis 9:13' },
  { text: 'There went in two and two unto Noah into the ark, the male and the female, as God had commanded Noah.', ref: 'Genesis 7:9' },
  { text: 'And they went in unto Noah into the ark, two and two of all flesh, wherein is the breath of life.', ref: 'Genesis 7:15' },
  { text: 'O Lord, how manifold are thy works! in wisdom hast thou made them all: the earth is full of thy riches.', ref: 'Psalm 104:24' },
  { text: 'The Lord is good to all: and his tender mercies are over all his works.', ref: 'Psalm 145:9' },
  { text: 'For every beast of the forest is mine, and the cattle upon a thousand hills.', ref: 'Psalm 50:10' },
  { text: 'Let every thing that hath breath praise the Lord. Praise ye the Lord.', ref: 'Psalm 150:6' },
];

/** On the biggest board, about the pair who are aboard before you start. */
export const earlyLine = (who: AnimalId): string => (who === 'snail' ? ABOARD.snail : `The ${TWO_OF[who]} came early. They took the window seats.`);

/** How many turns without a pair before Noah says something else. */
const PATIENCE = 4;

/** A number that is the same for the same deal, and different for the next one. */
export const moodOf = (round: Round): number => round.cards.reduce((n, a) => (n * 31 + ANIMALS.indexOf(a)) % 1000003, 7);

/** What Noah is saying now. It follows from the round alone, so it stays put between turns and when you come back. */
export function noahSays(round: Round): string {
  const mood = moodOf(round);
  if (isDone(round)) return ALL_IN[mood % ALL_IN.length];
  const last = round.aboard[round.aboard.length - 1];
  const waits = Math.floor(round.quiet / PATIENCE);
  const first = early(round);
  if (last && waits === 0) return ABOARD[last];
  if (first && waits === 0) return earlyLine(first);
  return WAITING[(mood + round.aboard.length * 3 + waits) % WAITING.length];
}

/** The verse for the end of this round. */
export const verseFor = (round: Round): (typeof VERSES)[number] => VERSES[(moodOf(round) + round.turns) % VERSES.length];
