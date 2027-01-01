// How much bigger somebody has set the letters of their phone, as far as Potluck's pages let them grow: the same 1.3
// that is on each piece of writing. What is measured in letters (a gap, the height of a card) grows with them.

import { useWindowDimensions } from 'react-native';

export const useGrown = (): number => Math.min(1.3, Math.max(1, useWindowDimensions().fontScale || 1));
