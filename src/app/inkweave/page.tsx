import type { Metadata } from 'next';
import InkweaveExperience from '@/components/inkweave/InkweaveExperience';

export const metadata: Metadata = {
  title: 'INKWEAVE — Printed to Pop | DTF Transfers & Gang Sheet Builder',
  description:
    'Premium DTF Transfers. No Minimums. Ships in 24H. Build your custom 22x36 Gang Sheet, try prints on garments, and order sample packs.',
};

export default function InkweavePage() {
  return <InkweaveExperience />;
}
