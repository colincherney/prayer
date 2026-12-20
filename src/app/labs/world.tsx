// Labs: the island tab, opened as a page so it can be looked at without replacing the Story tab.
// The page itself: src/experiments/world/IslandWorld.tsx.

import React from 'react';

import { IslandWorld } from '@/experiments/world/IslandWorld';

export default function IslandWorldPreview() {
  return <IslandWorld preview />;
}

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
