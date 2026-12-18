import { lazy, Suspense } from 'react';

import { PageLoading } from '@/components/PageLoading';

// Loaded on demand: the Markdown renderer and the policy text are only needed here
const PrivacyPage = lazy(() =>
  import('./PrivacyPage').then((module) => ({ default: module.PrivacyPage })),
);

export function PrivacyRoute() {
  return (
    <Suspense fallback={<PageLoading />}>
      <PrivacyPage />
    </Suspense>
  );
}
