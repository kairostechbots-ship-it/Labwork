import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import StudiesCatalog from '@/components/studies/StudiesCatalog';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('StudiesMetadata');

  return {
    title: t('title'),
    description: t('description'),

    alternates: {
      canonical: '/estudios',
    },
  };
}

export default function EstudiosPage() {
  return (
    <div className="bg-white">
      <StudiesCatalog />
    </div>
  );
}