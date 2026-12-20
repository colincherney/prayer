// Experiment: Pray shelves (flag prayShelves), opened from Labs. With the flag on, the same page is the Pray tab.
// Here every Labs feature is on its shelf, whatever is switched on, so the whole page can be seen.

import React from 'react';

import { PrayShelves } from '@/experiments/pray/PrayShelves';

export default function PrayShelvesPreview() {
  return <PrayShelves preview />;
}

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
