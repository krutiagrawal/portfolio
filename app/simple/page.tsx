import type { Metadata } from 'next';
import { SimplePortfolio } from '@/simple/SimplePortfolio';

export const metadata: Metadata = {
  title: 'Kruti Agrawal | Portfolio',
  description: 'AI developer: projects, experience, and skills.',
  // A page's openGraph replaces the layout's wholesale rather than merging, so repeat the image.
  openGraph: {
    type: 'website',
    siteName: 'Kruti Agrawal',
    title: 'Kruti Agrawal | Portfolio',
    description: 'AI developer in Pune: projects, experience and skills.',
    url: '/simple',
    locale: 'en_IN',
    images: [{ url: 'https://krutiagrawal.dev/og.jpg', width: 1200, height: 630, alt: 'Kruti Agrawal, AI developer' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kruti Agrawal | Portfolio',
    description: 'AI developer in Pune: projects, experience and skills.',
    images: ['https://krutiagrawal.dev/og.jpg'],
  },
};

export default function SimplePage() {
  return <SimplePortfolio />;
}
