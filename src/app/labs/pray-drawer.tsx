// Experiment: Pray drawer (flag prayDrawer), opened from Labs. With the flag on, the same page is the Pray tab.
// Here every Labs feature is in the drawer, whatever is switched on, so the whole of it can be seen.

import React from 'react';

import { PrayDrawer } from '@/experiments/pray/PrayDrawer';

export default function PrayDrawerPreview() {
  return <PrayDrawer preview />;
}

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
