
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { VerifyEmailView } from '@/components/auth/VerifyEmailView';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('VerifyEmail');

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

interface VerifyEmailPageProps {
  searchParams: Promise<{
    token?: string | string[];
  }>;
}

export default async function VerifyEmailPage({
  searchParams,
}: VerifyEmailPageProps) {
  const params = await searchParams;

  const token =
    typeof params.token === 'string'
      ? params.token
      : '';

  return <VerifyEmailView token={token} />;
}
