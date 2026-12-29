
import Link from 'next/link';

import {
  ArrowLeft,
  ShieldCheck,
  MailCheck,
} from 'lucide-react';

import { getTranslations } from 'next-intl/server';

import { LoginForm } from './LoginForm';

export async function LoginView() {
  const t = await getTranslations('LoginView');

  return (
    <main className="min-h-[calc(100vh-90px)] bg-[#f7f9fc] px-4 py-12 sm:py-16">

      <div className="mx-auto max-w-[460px]">

        {/* VOLVER AL INICIO */}

        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-[#0b376d]"
        >
          <ArrowLeft size={16} />
          {t('backToHome')}
        </Link>

        {/* ENCABEZADO */}

        <div className="mb-8 text-center">

          <span className="inline-flex rounded-full bg-[#eaf5e3] px-4 py-1.5 text-xs font-semibold text-[#376b20]">
            {t('badge')}
          </span>

          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#0b376d] sm:text-4xl">
            {t('title')}
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            {t('description')}
          </p>

        </div>

        {/* TARJETA DE INICIO DE SESIÓN */}

        <div className="rounded-[24px] border border-slate-200/80 bg-white p-6 shadow-[0_12px_45px_rgba(15,45,80,0.05)] sm:p-8">

          <LoginForm />

          {/* REENVIAR VERIFICACIÓN */}

          <div className="mt-6 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/50 p-4">

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#0b376d]">

              <MailCheck size={19} />

            </div>

            <div className="min-w-0">

              <p className="text-sm font-semibold text-[#0b376d]">
                {t('verificationTitle')}
              </p>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                {t('verificationDescription')}
              </p>

              <Link
                href="/reenviar-verificacion"
                className="mt-2 inline-flex text-xs font-semibold text-[#0b376d] transition hover:underline"
              >
                {t('resendVerification')}
              </Link>

            </div>

          </div>

          {/* CREAR CUENTA */}

          <div className="mt-7 border-t border-slate-100 pt-6 text-center">

            <p className="text-sm text-slate-600">
              {t('noAccount')}{' '}

              <Link
                href="/registro"
                className="font-semibold text-[#0b376d] hover:underline"
              >
                {t('createAccount')}
              </Link>

            </p>

          </div>

        </div>

        {/* AVISO DE SEGURIDAD */}

        <div className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-slate-500">

          <ShieldCheck
            size={16}
            className="shrink-0 text-[#5b9d30]"
          />

          {t('secureAccess')}

        </div>

      </div>

    </main>
  );
}
