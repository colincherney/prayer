import { createContext } from 'react';

/** Lets a pet turn all of its loops off (thumbnails) without threading a prop through every layer. */
export const PetMotion = createContext(true);

/** True where the page paints the ground under the pal itself (Home): the art leaves out its own shadow and grass. */
export const OnItsGround = createContext(false);
