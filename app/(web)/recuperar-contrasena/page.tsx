
import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import {
  ForgotPasswordView,
} from '@/components/auth/ForgotPasswordView';

export const dynamic = 'force-dynamic';

/* ============================================================
   METADATOS
============================================================ */

export async function generateMetadata(): Promise<Metadata> {

  const t = await getTranslations('ForgotPassword');

  return {

    title: t('metadataTitle'),

    description: t('metadataDescription'),

    robots: {
      index: false,
      follow: false,
    },

    referrer: 'no-referrer',

  };
}

/* ============================================================
   PÁGINA
============================================================ */

export default function ForgotPasswordPage() {

  return <ForgotPasswordView />;

}
