
import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import {
  ResetPasswordView,
} from '@/components/auth/ResetPasswordView';

export const dynamic = 'force-dynamic';

interface ResetPasswordPageProps {

  searchParams: Promise<{
    token?: string | string[];
  }>;

}

/* ============================================================
   METADATOS
============================================================ */

export async function generateMetadata(): Promise<Metadata> {

  const t = await getTranslations('ResetPassword');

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

export default async function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {

  const params = await searchParams;

  const token =
    typeof params.token === 'string' &&
    /^[a-f0-9]{64}$/.test(params.token)
      ? params.token
      : '';

  return (
    <ResetPasswordView token={token} />
  );

}
