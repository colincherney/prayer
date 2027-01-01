// Every game on Prayer Island, in the order its portals stand on the games' side. The island page (built by
// scripts/build-long-way-home.js) reads this same list, so a game added here gets a portal there.
// No imports: the build script and the tests load this file on its own.

export type GameId =
  | 'manna'
  | 'crossword'
  | 'whoami'
  | 'baskets'
  | 'happened'
  | 'emoji'
  | 'pairs'
  | 'mustard'
  | 'ark'
  | 'potluck'
  | 'crossroads';

export type Game = {
  id: GameId;
  name: string;
  /** One plain sentence on what you do. */
  line: string;
  route: `/games/${string}`;
  /** Its portal's colour, and the colour of its buttons. */
  color: string;
  /** Can be played by yourself. */
  alone: boolean;
  /** Can be played in a room with friends. */
  party: boolean;
  /** There is a new one every day, the same for everybody. */
  daily?: boolean;
};

export const GAMES: readonly Game[] = [
  { id: 'manna', name: 'Manna', line: 'A new five-letter word from the Bible every morning. Six tries.', route: '/games/manna', color: '#D9A441', alone: true, party: false, daily: true },
  { id: 'crossword', name: 'Crosswords', line: 'A little crossword every day, and as many more as you like.', route: '/games/crossword', color: '#4F9C7A', alone: true, party: false, daily: true },
  { id: 'whoami', name: 'Who Am I?', line: 'Five clues, hardest first. Name the saint or the Bible figure.', route: '/games/whoami', color: '#7C86D6', alone: true, party: true, daily: true },
  { id: 'happened', name: 'Did That Happen?', line: 'Is it in the Bible, or is it a tall tale?', route: '/games/happened', color: '#D9735F', alone: true, party: true },
  { id: 'emoji', name: 'Emoji Stories', line: 'A Bible story in a few little pictures. Which one is it?', route: '/games/emoji', color: '#4B9BC4', alone: true, party: true },
  { id: 'baskets', name: 'Four Baskets', line: 'Sixteen words, four baskets. Sort them without spilling.', route: '/games/baskets', color: '#A8743A', alone: true, party: false },
  { id: 'pairs', name: 'Two by Two', line: 'Find the pairs and get everyone onto the ark.', route: '/games/pairs', color: '#3F8C8C', alone: true, party: false },
  { id: 'mustard', name: 'Mustard Seed', line: 'Slide and join. A tiny seed becomes a great big tree.', route: '/games/mustard', color: '#7FA03C', alone: true, party: false },
  { id: 'ark', name: 'Ark Stack', line: 'Drop the pals one on top of another. Do not rock the boat.', route: '/games/ark', color: '#5B7EA6', alone: true, party: false },
  { id: 'potluck', name: 'Potluck', line: 'Everyone brings a card to the table. The funniest one wins.', route: '/games/potluck', color: '#C2607E', alone: false, party: true },
  { id: 'crossroads', name: 'Crossroads', line: 'A Bible story where the whole room votes on what happens next.', route: '/games/crossroads', color: '#8A6BB0', alone: true, party: true },
];

export const gameOf = (id: string): Game | undefined => GAMES.find(g => g.id === id);
