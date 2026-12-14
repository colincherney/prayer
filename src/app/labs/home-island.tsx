// Experiment: Island home (flag islandHome), opened from Labs. With the flag on, the same page is the Home tab.
// Here every Labs place stands on the island, whatever is switched on, so the whole of it can be seen.

import React from 'react';

import { IslandHome } from '@/experiments/home/IslandHome';

export default function IslandHomePreview() {
  return <IslandHome preview />;
}

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
