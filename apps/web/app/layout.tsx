import type { Metadata } from 'next';
import { IBM_Plex_Mono, Inter, Source_Serif_4 } from 'next/font/google';
import { StoreProvider } from '@/components/store-provider';
import { ThemeProvider } from '@/components/theme-provider';
import { accentScript, DEFAULT_ACCENT } from '@/lib/accent';
import './globals.css';

const sourceSerif = Source_Serif_4({
  variable: '--font-source-serif',
  subsets: ['latin'],
});

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

const plexMono = IBM_Plex_Mono({
  variable: '--font-plex-mono',
  subsets: ['latin'],
  weight: '400',
});

export const metadata: Metadata = {
  title: 'Cove',
  description: 'AI-assisted customer support chat',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      data-accent={DEFAULT_ACCENT}
      className={`${sourceSerif.variable} ${inter.variable} ${plexMono.variable} h-full antialiased`}
      // Scripts set the saved theme and accent before React hydrates.
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <script dangerouslySetInnerHTML={{ __html: accentScript }} />
        <StoreProvider>
          <ThemeProvider>{children}</ThemeProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
