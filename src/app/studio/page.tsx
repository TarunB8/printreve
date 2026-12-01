import React, { Suspense } from 'react';
import CustomStudio from '@/components/studio/CustomStudio';

export const metadata = {
  title: 'Customise | PrintReve',
  description: 'Choose your T-shirt, hoodie or cap, add your design and preview it in 3D.',
};

export default function StudioPage() {
  return (
    <div className="w-full min-h-[calc(100vh-72px)] bg-[var(--page-bg)] pt-4 pb-16">
      <Suspense
        fallback={
          <div className="w-full min-h-[60vh] flex flex-col items-center justify-center gap-3">
            <div className="w-9 h-9 border-3 border-[var(--ink-primary)] border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Loading 3D Customization Studio...</p>
          </div>
        }
      >
        <CustomStudio isStandalonePage={true} />
      </Suspense>
    </div>
  );
}
