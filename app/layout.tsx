import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Neurio — Interactive Python & Machine Learning Atelier',
  description:
    'Learn Python and machine learning through tactile visual playgrounds, hands-on coding workbenches, spaced-recall decks, and a live studio tutor.',
  openGraph: {
    title: 'Neurio — Interactive Python & Machine Learning Atelier',
    description:
      'Learn Python and machine learning through tactile visual playgrounds, hands-on coding workbenches, spaced-recall decks, and a live studio tutor.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Neurio — Interactive Python & Machine Learning Atelier',
    description:
      'Learn Python and machine learning through tactile visual playgrounds, hands-on coding workbenches, spaced-recall decks, and a live studio tutor.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body
        suppressHydrationWarning
        className="font-sans antialiased bg-[var(--surface-canvas)] text-[var(--ink-primary)] selection:bg-[var(--sand-container)] selection:text-[var(--ink-primary)]"
      >
        {children}
      </body>
    </html>
  );
}
