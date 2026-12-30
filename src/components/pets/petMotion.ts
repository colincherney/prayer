import { createContext } from 'react';

/** Lets a pet turn all of its loops off (thumbnails) without threading a prop through every layer. */
export const PetMotion = createContext(true);
