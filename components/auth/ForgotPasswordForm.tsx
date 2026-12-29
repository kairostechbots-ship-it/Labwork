
'use client';

import {
  useRef,
  useState,
  type FormEvent,
} from 'react';

import Link from 'next/link';

import {
  useLocale,
  useTranslations,
} from 'next-intl';

import {
  Mail,
  MailCheck,
  ArrowRight,
  LoaderCircle,
  Clock3,
  Inbox,
  KeyRound,
} from 'lucide-react';

type ErrorKey =
  | 'invalidEmail'
  | 'rateLimited'
  | 'unexpectedError';

export function ForgotPasswordForm() {

  const t = useTranslations('ForgotPassword');

  const locale = useLocale();

  const requestInProgress = useRef(false);

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [errorKey, setErrorKey] =
    useState<ErrorKey | null>(null);

  /* ============================================================
     SOLICITAR RECUPERACIÓN DE CONTRASEÑA
  ============================================================ */

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {

    event.preventDefault();

    if (requestInProgress.current) return;

    setErrorKey(null);

    const normalizedEmail =
      email.trim().toLowerCase();

    if (
      !normalizedEmail ||
      normalizedEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        normalizedEmail,
      )
    ) {

      setErrorKey('invalidEmail');

      return;
    }

    requestInProgress.current = true;

    setLoading(true);

    try {

      const response = await fetch(
        '/api/patients/forgot-password',
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json',
          },

          cache: 'no-store',

          body: JSON.stringify({

            email: normalizedEmail,

            locale:
              locale === 'en' ? 'en' : 'es',

          }),
        },
      );

      if (response.status === 429) {

        setErrorKey('rateLimited');

        return;
      }

      const result = await response.json();

      if (
        response.ok &&
        result.success === true &&
        result.code === 'REQUEST_ACCEPTED'
      ) {

        setEmail(normalizedEmail);

        setSubmitted(true);

        return;
      }

      if (result.code === 'INVALID_DATA') {

        setErrorKey('invalidEmail');

        return;
      }

      setErrorKey('unexpectedError');

    } catch {

      setErrorKey('unexpectedError');

    } finally {

      requestInProgress.current = false;

      setLoading(false);

    }
  }

  /* ============================================================
     ESTILOS COMPARTIDOS
  ============================================================ */

  const buttonClass =
    'flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b376d] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#092c57] disabled:cursor-not-allowed disabled:opacity-60';

  /* ============================================================
     INTERFAZ
  ============================================================ */

  return (
    <div
      className="rounded-[24px] border border-slate-200/80 bg-white px-6 py-10 text-center shadow-[0_12px_45px_rgba(15,45,80,0.05)] sm:px-10"
      aria-busy={loading}
    >

      {/* ICONO PRINCIPAL */}

      <div
        className={`mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full ${
          submitted
            ? 'bg-green-50'
            : 'bg-blue-50'
        }`}
      >

        {submitted ? (

          <MailCheck
            size={38}
            className="text-green-600"
            aria-hidden="true"
          />

        ) : (

          <KeyRound
            size={38}
            className="text-[#0b376d]"
            aria-hidden="true"
          />

        )}

      </div>

      {submitted ? (

        <>

          {/* SOLICITUD RECIBIDA */}

          <div aria-live="polite">

            <h2 className="text-2xl font-semibold tracking-tight text-[#0b376d]">
              {t('successTitle')}
            </h2>

            <p className="mt-3 text-sm leading-7 text-slate-600">
              {t('successDescription')}
            </p>

          </div>

          {/* CORREO PROPORCIONADO */}

          <div className="mt-5 rounded-xl border border-slate-100 bg-[#f7f9fc] px-4 py-3">

            <p className="text-xs font-medium text-slate-500">
              {t('requestedEmail')}
            </p>

            <p className="mt-1 break-all text-sm font-semibold text-[#0b376d]">
              {email}
            </p>

          </div>

          {/* INSTRUCCIONES */}

          <div className="mt-6 space-y-4 rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-left">

            <div className="flex items-start gap-3">

              <Inbox
                size={19}
                className="mt-0.5 shrink-0 text-[#0b376d]"
                aria-hidden="true"
              />

              <p className="text-sm leading-6 text-slate-700">
                {t('checkInbox')}
              </p>

            </div>

            <div className="flex items-start gap-3">

              <Clock3
                size={19}
                className="mt-0.5 shrink-0 text-[#0b376d]"
                aria-hidden="true"
              />

              <p className="text-sm leading-6 text-slate-700">
                {t('expirationNotice')}
              </p>

            </div>

          </div>

          {/* ACCIONES */}

          <div className="mt-7 space-y-4">

            <Link
              href="/iniciar-sesion"
              className={buttonClass}
            >

              {t('signIn')}

              <ArrowRight
                size={18}
                aria-hidden="true"
              />

            </Link>

            <button
              type="button"
              onClick={() => {

                setSubmitted(false);

                setEmail('');

                setErrorKey(null);

              }}
              className="text-sm font-medium text-[#0b376d] hover:underline"
            >

              {t('useAnotherEmail')}

            </button>

          </div>

        </>

      ) : (

        <>

          {/* ENCABEZADO */}

          <h2 className="text-2xl font-semibold tracking-tight text-[#0b376d]">

            {t('formTitle')}

          </h2>

          <p className="mt-3 text-sm leading-7 text-slate-600">

            {t('formDescription')}

          </p>

          {/* FORMULARIO */}

          <form
            onSubmit={handleSubmit}
            className="mt-7 space-y-4 text-left"
          >

            {/* CORREO ELECTRÓNICO */}

            <div>

              <label
                htmlFor="forgot-password-email"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >

                {t('emailLabel')}

              </label>

              <div className="relative">

                <Mail
                  size={17}
                  className="pointer-events-none absolute left-4 top-3.5 text-slate-400"
                  aria-hidden="true"
                />

                <input
                  id="forgot-password-email"
                  type="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  maxLength={254}
                  disabled={loading}
                  value={email}
                  aria-invalid={
                    errorKey === 'invalidEmail'
                  }
                  aria-describedby={
                    errorKey
                      ? 'forgot-password-error'
                      : undefined
                  }
                  onChange={(event) => {

                    setEmail(event.target.value);

                    setErrorKey(null);

                  }}
                  placeholder={t('emailPlaceholder')}
                  className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0b376d] focus:ring-4 focus:ring-blue-100 disabled:opacity-60"
                />

              </div>

            </div>

            {/* MENSAJE DE ERROR */}

            {errorKey && (

              <div
                id="forgot-password-error"
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
              >

                {t(`errors.${errorKey}`)}

              </div>

            )}

            {/* ENVIAR SOLICITUD */}

            <button
              type="submit"
              disabled={loading || !email.trim()}
              className={buttonClass}
            >

              {loading ? (

                <>

                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                    aria-hidden="true"
                  />

                  {t('sending')}

                </>

              ) : (

                <>

                  {t('sendButton')}

                  <ArrowRight
                    size={18}
                    aria-hidden="true"
                  />

                </>

              )}

            </button>

          </form>

          {/* REGRESAR AL INICIO DE SESIÓN */}

          <div className="mt-6 border-t border-slate-100 pt-5">

            <Link
              href="/iniciar-sesion"
              className="text-sm font-medium text-slate-500 transition hover:text-[#0b376d]"
            >

              {t('backToLogin')}

            </Link>

          </div>

        </>

      )}

    </div>
  );
}
