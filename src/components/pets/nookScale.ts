import { createContext } from 'react';

/**
 * Screen dp per nook unit. Every layer draws its SVG at the size it's actually shown (the viewBox stays in nook
 * units), instead of drawing at 342x440 and being stretched, which blurred pets and art and made each frame scale.
 */
export const NookScale = createContext(1);
