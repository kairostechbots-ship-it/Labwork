
'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import {
  ArrowRight,
  MailCheck,
  MailWarning,
  Clock3,
  Inbox,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';

interface RegisterSuccessProps {
  email: string;
  emailSent: boolean;
}

export function RegisterSuccess({
  email,
  emailSent,
}: RegisterSuccessProps) {
  const t = useTranslations('RegisterSuccess');

  const primaryButtonClass =
    'flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b376d] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#092c57]';

  const secondaryButtonClass =
    'flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-[#0b376d] transition hover:border-[#0b376d] hover:bg-blue-50/50';

  return (
    <div className="rounded-[24px] border border-slate-200/80 bg-white px-6 py-10 text-center shadow-[0_12px_45px_rgba(15,45,80,0.05)] sm:px-10">

      {/* ICONO PRINCIPAL */}

      <div
        className={`mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full ${
          emailSent
            ? 'bg-green-50'
            : 'bg-amber-50'
        }`}
      >
        {emailSent ? (
          <MailCheck
            size={38}
            className="text-green-600"
          />
        ) : (
          <MailWarning
            size={38}
            className="text-amber-600"
          />
        )}
      </div>

      {/* TÍTULO */}

      <h1 className="text-2xl font-semibold tracking-tight text-[#0b376d]">
        {emailSent
          ? t('title')
          : t('emailFailedTitle')}
      </h1>

      {/* DESCRIPCIÓN */}

      <p className="mt-3 text-sm leading-7 text-slate-600">
        {emailSent
          ? t('description')
          : t('emailFailedDescription')}
      </p>

      {/* CORREO REGISTRADO */}

      <div className="mt-5 rounded-xl border border-slate-100 bg-[#f7f9fc] px-4 py-3">

        <p className="text-xs font-medium text-slate-500">
          {t('registeredEmail')}
        </p>

        <p className="mt-1 break-all text-sm font-semibold text-[#0b376d]">
          {email}
        </p>

      </div>

      {/* INSTRUCCIONES */}

      {emailSent ? (
        <div className="mt-6 space-y-4 rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-left">

          <div className="flex items-start gap-3">

            <Inbox
              size={19}
              className="mt-0.5 shrink-0 text-[#0b376d]"
            />

            <p className="text-sm leading-6 text-slate-700">
              {t('checkInbox')}
            </p>

          </div>

          <div className="flex items-start gap-3">

            <Clock3
              size={19}
              className="mt-0.5 shrink-0 text-[#0b376d]"
            />

            <p className="text-sm leading-6 text-slate-700">
              {t('expirationNotice')}
            </p>

          </div>

        </div>
      ) : (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-amber-100 bg-amber-50 p-4 text-left text-sm leading-6 text-amber-900"
        >
          {t('emailFailedNotice')}
        </div>
      )}

      {/* ACCIONES */}

      <div className="mt-7 space-y-4">

        {emailSent ? (
          <>

            {/* INICIAR SESIÓN */}

            <Link
              href="/iniciar-sesion"
              className={primaryButtonClass}
            >
              {t('signIn')}
              <ArrowRight size={18} />
            </Link>

            {/* REENVIAR CORREO */}

            <div className="space-y-2">

              <p className="text-xs leading-5 text-slate-500">
                {t('resendHelp')}
              </p>

              <Link
                href="/reenviar-verificacion"
                className={secondaryButtonClass}
              >
                <RefreshCw size={16} />
                {t('resendVerification')}
              </Link>

            </div>

          </>
        ) : (
          <>

            {/* REENVIAR CORREO COMO ACCIÓN PRINCIPAL */}

            <Link
              href="/reenviar-verificacion"
              className={primaryButtonClass}
            >
              <RefreshCw size={17} />
              {t('resendVerification')}
            </Link>

            {/* INICIAR SESIÓN */}

            <Link
              href="/iniciar-sesion"
              className={secondaryButtonClass}
            >
              {t('signIn')}
              <ArrowRight size={18} />
            </Link>

          </>
        )}

        {/* VOLVER AL INICIO */}

        <Link
          href="/"
          className="inline-flex text-sm font-medium text-slate-500 transition hover:text-[#0b376d]"
        >
          {t('backToHome')}
        </Link>

      </div>

      {/* AVISO DE SEGURIDAD */}

      <div className="mt-7 flex items-start justify-center gap-2 border-t border-slate-100 pt-5 text-xs leading-5 text-slate-500">

        <ShieldCheck
          size={16}
          className="mt-0.5 shrink-0 text-[#5b9d30]"
        />

        <p>{t('verificationNotice')}</p>

      </div>

    </div>
  );
}
