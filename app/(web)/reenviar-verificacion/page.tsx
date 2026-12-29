
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { ResendVerificationView } from '@/components/auth/ResendVerificationView';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('ResendVerification');

  return {
    title: t('metadataTitle'),
    description: t('metadataDescription'),
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default function ResendVerificationPage() {
  return <ResendVerificationView />;
}
