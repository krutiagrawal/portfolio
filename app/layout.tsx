import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Inter } from 'next/font/google';
import './globals.css';

const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

const sans = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://krutiagrawal.dev'),
  title: 'Kruti Agrawal',
  description:
    'Kruti Agrawal, AI developer in Pune. Step into an interactive 3D room, or read the portfolio: projects, experience and skills.',
  openGraph: {
    type: 'website',
    siteName: 'Kruti Agrawal',
    title: 'Kruti Agrawal | AI Developer',
    description: 'Step into an interactive 3D room, or just read the work.',
    url: '/',
    locale: 'en_IN',
    images: [{ url: 'https://krutiagrawal.dev/og.jpg', width: 1200, height: 630, alt: 'An isometric 3D bedroom: the portfolio of Kruti Agrawal' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Kruti Agrawal | AI Developer',
    description: 'Step into an interactive 3D room, or just read the work.',
    images: ['https://krutiagrawal.dev/og.jpg'],
  },
};

export const viewport: Viewport = {
  themeColor: '#050506',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${mono.variable} ${sans.variable}`}>
      <body className="font-sans">
        <main>{children}</main>
      </body>
    </html>
  );
}
