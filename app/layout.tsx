import type { Metadata } from 'next';
import { Fredoka, Nunito, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const fredoka = Fredoka({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const nunito = Nunito({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Neurio — Joyful Python & Machine Learning Studio',
  description:
    'Learn Python and machine learning joyfully through interactive playgrounds, hands-on coding quests, adaptive spaced review, and a friendly AI tutor.',
  openGraph: {
    title: 'Neurio — Joyful Python & Machine Learning Studio',
    description:
      'Learn Python and machine learning joyfully through interactive playgrounds, hands-on coding quests, adaptive spaced review, and a friendly AI tutor.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Neurio — Joyful Python & Machine Learning Studio',
    description:
      'Learn Python and machine learning joyfully through interactive playgrounds, hands-on coding quests, adaptive spaced review, and a friendly AI tutor.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${fredoka.variable} ${nunito.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="font-sans antialiased bg-[var(--surface-canvas)] text-[var(--ink-primary)] selection:bg-[var(--indigo-container)] selection:text-[var(--indigo-ink)]"
      >
        {children}
      </body>
    </html>
  );
}
