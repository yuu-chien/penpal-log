import { lazy, Suspense } from 'react';

import { PageLoading } from '@/components/PageLoading';

// Loaded on demand, like the privacy policy, for the Markdown renderer
const AboutPage = lazy(() =>
  import('./AboutPage').then((module) => ({ default: module.AboutPage })),
);

export function AboutRoute() {
  return (
    <Suspense fallback={<PageLoading />}>
      <AboutPage />
    </Suspense>
  );
}
