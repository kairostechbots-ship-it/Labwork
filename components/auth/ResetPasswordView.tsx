
import { getTranslations } from 'next-intl/server';

import { ShieldCheck } from 'lucide-react';

import { ResetPasswordForm } from './ResetPasswordForm';

interface ResetPasswordViewProps {
  token: string;
}

export async function ResetPasswordView({
  token,
}: ResetPasswordViewProps) {

  const t = await getTranslations('ResetPassword');

  return (
    <main className="min-h-[calc(100vh-90px)] bg-[#f7f9fc] px-4 py-10 sm:py-14">

      <div className="mx-auto w-full max-w-[520px]">

        {/* ENCABEZADO */}

        <div className="mb-8 text-center">

          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-green-100 bg-green-50 px-4 py-2">

            <ShieldCheck
              size={16}
              className="text-green-600"
              aria-hidden="true"
            />

            <span className="text-xs font-semibold text-green-700">
              {t('badge')}
            </span>

          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[#0b376d] sm:text-4xl">
            {t('title')}
          </h1>

          <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-600 sm:text-base">
            {t('description')}
          </p>

        </div>

        {/* FORMULARIO */}

        <ResetPasswordForm
          key={token}
          token={token}
        />

        {/* AVISO DE SEGURIDAD */}

        <div className="mt-7 flex items-center justify-center gap-2 px-4">

          <ShieldCheck
            size={18}
            className="shrink-0 text-[#5b9d30]"
            aria-hidden="true"
          />

          <p className="text-center text-xs leading-5 text-slate-500">
            {t('securityNotice')}
          </p>

        </div>

      </div>

    </main>
  );
}
