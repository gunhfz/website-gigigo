import type { Metadata, Viewport } from 'next';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/manrope';
import '@fontsource-variable/archivo';
import './globals.css';
import './styles/header.css';
import './styles/chapters.css';
import './styles/overlays.css';
import './styles/responsive.css';

export const metadata: Metadata = {
  title: 'GIGIGO — Beyond the Art of Smiling',
  description:
    'GIGIGO is a fictional dental atelier where clinical precision is composed as couture. Step inside a cinematic exploration of the architecture of a smile.',
  applicationName: 'GIGIGO',
  keywords: ['GIGIGO', 'dental atelier', 'cinematic 3D', 'porcelain', 'smile architecture'],
  openGraph: {
    title: 'GIGIGO — Beyond the Art of Smiling',
    description: 'A cinematic exploration of the architecture of a smile.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#040608',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
