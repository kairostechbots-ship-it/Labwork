
'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import {
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';

import { VerifyEmailForm } from './VerifyEmailForm';

interface VerifyEmailViewProps {
  token: string;
}

export function VerifyEmailView({
  token,
}: VerifyEmailViewProps) {
  const t = useTranslations('VerifyEmail');

  return (
    <div className="min-h-[calc(100vh-90px)] bg-[#f7f9fc] px-4 py-10 sm:py-14">

      <div className="mx-auto max-w-[520px]">

        {/* VOLVER AL INICIO */}

        <Link
          href="/"
          className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-[#0b376d]"
        >
          <ArrowLeft size={16} />
          {t('backToHome')}
        </Link>

        {/* ENCABEZADO */}

        <div className="mb-7 text-center">

          <span className="inline-flex rounded-full bg-[#eaf5e3] px-4 py-1.5 text-xs font-semibold text-[#376b20]">
            {t('badge')}
          </span>

          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#0b376d] sm:text-4xl">
            {t('title')}
          </h1>

          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-500">
            {t('description')}
          </p>

        </div>

        {/* FORMULARIO DE VERIFICACIÓN */}

        <VerifyEmailForm token={token} />

        {/* AVISO DE SEGURIDAD */}

        <div className="mt-6 flex items-start justify-center gap-2 text-center text-xs leading-5 text-slate-500">

          <ShieldCheck
            size={16}
            className="mt-0.5 shrink-0 text-[#5b9d30]"
          />

          <p>{t('securityNotice')}</p>

        </div>

      </div>

    </div>
  );
}
