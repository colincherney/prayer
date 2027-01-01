// Crossroads: which sign at each crossroads is the way it really went, for the stories that come with the app. Only Easy
// and Hard need to know it (rules.ts); while somebody is walking, the game never says it.
// It is the words on the sign that are written down here, and not their number: if somebody changes a story one day, it is
// left out of Hard until its line here is changed as well, and nobody is told something that is not so.
// Taken from the "true way" over each story in src/games/packs/road.ts (tests/games-crossroads.test.cjs compares them).

import type { RoadItem } from '../types';

const TRUE_SIGNS: Readonly<Record<string, readonly [string, string, string]>> = {
  'Peter on the water': ['Ask to come too', 'Step over the side', 'At the wind and the waves'],
  'Jonah buys a ticket': ['Buy a ticket for the ship', 'Fast asleep below', 'Tell them to throw him in'],
  'Zacchaeus up a tree': ['Climb a tree', 'Climb down and take him home', 'Give half of it all to the poor'],
  'David and his very big problem': ['Tell the king that he will fight', 'Take it off and go to the brook', 'Run straight at him'],
  'Martha’s kitchen': ['Ask Jesus in', 'On the floor, listening to Jesus', 'Go in and tell Jesus'],
  'Balaam’s donkey': ['Turn off into a field', 'Lie down in the road', 'I have done nothing wrong'],
  'The hole in the roof': ['Go up on the roof', 'Dig a hole', 'Get up'],
  'Ruth at the fork in the road': ['Cry, and say that they are coming', 'Hold on to Naomi', 'That she is coming, wherever it is'],
  'Rhoda at the gate': ['Run in and tell everyone', 'You are out of your mind', 'Go on knocking'],
  'Gideon’s shrinking army': ['Send home anyone who is scared', 'Take them down for a drink', 'A trumpet, and a jar with a lamp in it'],
  'One sheep short': ['Go and look for it', 'When he finds it', 'Put it on his shoulders'],
  'Samuel hears his name': ['Run to Eli', 'Tell God that you are listening', 'Answer'],
  'Breakfast on the beach': ['No', 'Throw it in one more time', 'Put on his coat and jump in'],
  'Esther goes to see the king': ['Fast for three days, and then go in', 'Hold out the golden scepter', 'That he come to dinner'],
  'The road to Jericho': ['Walk by on the other side', 'Kneel down beside him', 'Put the man on the donkey, and walk'],
  'Noah waits for the dove': ['Send out a raven', 'Reach out and bring her in', 'An olive leaf'],
  'Night shift at Bethlehem': ['Be terrified', 'Go to Bethlehem this minute', 'Tell everyone you meet'],
  'Moses and the burning bush': ['Go and take a closer look', 'Say that he is here', 'That he is nobody special'],
  'The boy with five loaves': ['Do the math', 'Tell Jesus about it', 'Eat as much as you want'],
  'Naaman and the muddy river': ['Go off in a rage', 'Ask him, kindly, to try it', 'Seven'],
  'Following the star': ['Ask everyone in Jerusalem', 'Be very happy, and go in', 'Kneel, and open their treasures'],
  'Elijah and the still small voice': ['Eat, and go back to sleep', 'That he is the only one left', 'In a still small voice'],
  'The son who came home': ['Think of his father’s house', 'Make me as one of thy hired servants', 'Run'],
  'Nehemiah’s wall': ['Ride around the broken wall', 'Priests, goldsmiths, a man and his daughters', 'Say that he is busy'],
};

/** What a story says of itself (`way`: the ones the AI adds), if it is a sign at every crossroads. */
function ownWay(item: RoadItem): readonly number[] | null {
  const { way, steps } = item;
  const sound = Array.isArray(way) && way.length === steps.length && way.every((n, i) => Number.isInteger(n) && n >= 0 && n < steps[i].options.length);
  return sound ? way : null;
}

/** The true way through a story, as the number of the sign at each crossroads, or null when it is not known. */
export function trueWay(item: RoadItem): readonly number[] | null {
  // (a story with the title of one of the app's own is held to the words written down here)
  if (!Object.hasOwn(TRUE_SIGNS, item.title)) return ownWay(item);
  const way = TRUE_SIGNS[item.title].map((sign, i) => item.steps[i]?.options.findIndex(o => o.say === sign) ?? -1);
  return !way.includes(-1) ? way : null;
}
