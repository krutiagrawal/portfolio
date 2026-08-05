import type { Metadata } from 'next';
import { SimplePortfolio } from '@/simple/SimplePortfolio';

export const metadata: Metadata = {
  title: 'Kruti Agrawal — Portfolio',
  description: 'AI developer — projects, experience, and skills.',
};

export default function SimplePage() {
  return <SimplePortfolio />;
}
