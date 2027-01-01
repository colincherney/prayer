// Who can come aboard: the pals that are out. The others stay a secret until their day.

// Not '@/components/pets/registry': the screen tests have a stand-in for that name, and it does not know who is out.
import { useAvailablePets } from '../../components/pets/registry';
import { stream } from '../day';
import { type Crew, lineUp, passengers } from './bodies';

/** Makes the crew for a new game, mixed up afresh from `seed`. Your own companion (`first`) is the first aboard. */
export function useCrew(first: string): (seed: number) => Crew {
  const pets = useAvailablePets();
  return seed => {
    const all = passengers(pets.map(p => p.id));
    return { all, order: lineUp(all, stream(seed), first) };
  };
}
