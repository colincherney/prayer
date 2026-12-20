// Labs: the day home, opened as a page so it can be looked at without replacing the Home tab.
// The page itself: src/experiments/home/HoursHome.tsx.

import React from 'react';

import { HoursHome } from '@/experiments/home/HoursHome';

export default function HoursHomePreview() {
  return <HoursHome preview />;
}

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
