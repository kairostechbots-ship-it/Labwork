import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { Outfit, Plus_Jakarta_Sans } from 'next/font/google';
import { getLocale, getTranslations } from 'next-intl/server';

import { SITE_CONFIG } from '@/lib/seo/config';

import 'leaflet/dist/leaflet.css';
import './globals.css';

const displayFont = Outfit({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

const bodyFont = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});

/* ============================================================
   METADATOS DINÁMICOS
============================================================ */

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Metadata');
  const locale = await getLocale();

  const isEnglish = locale.startsWith('en');

  return {
    metadataBase: new URL(SITE_CONFIG.url),

    title: {
      default: t('title'),
      template: '%s | LabWork',
    },

    description: t('description'),

    applicationName: SITE_CONFIG.name,

    authors: [
      {
        name: SITE_CONFIG.name,
      },
    ],

    creator: SITE_CONFIG.name,
    publisher: SITE_CONFIG.name,

    openGraph: {
      type: 'website',
      siteName: SITE_CONFIG.name,
      title: t('title'),
      description: t('description'),

      locale: isEnglish
        ? SITE_CONFIG.alternateLocale
        : SITE_CONFIG.defaultLocale,

      alternateLocale: [
        isEnglish
          ? SITE_CONFIG.defaultLocale
          : SITE_CONFIG.alternateLocale,
      ],
    },

    twitter: {
      card: 'summary_large_image',
      title: t('title'),
      description: t('description'),
    },

    robots: {
      index: true,
      follow: true,

      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
  };
}

/* ============================================================
   ROOT LAYOUT
============================================================ */

export default async function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      className="scroll-smooth"
    >
      <body
        className={`
          ${bodyFont.variable}
          ${displayFont.variable}
          font-body
          text-slate-800
          antialiased
          bg-white
        `}
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}