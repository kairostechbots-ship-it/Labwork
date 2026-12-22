
'use client';

import {
  useRef,
  useState,
  type FormEvent,
} from 'react';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import {
  MailCheck,
  CheckCircle2,
  CircleAlert,
  Clock3,
  LoaderCircle,
  ArrowRight,
  RefreshCw,
  LockKeyhole,
  Eye,
  EyeOff,
} from 'lucide-react';

type VerificationStatus =
  | 'pending'
  | 'loading'
  | 'success'
  | 'invalid'
  | 'error';

type VerificationError =
  | 'invalidPassword'
  | 'invalidData'
  | 'rateLimited';

interface VerifyEmailFormProps {
  token: string;
}

export function VerifyEmailForm({
  token,
}: VerifyEmailFormProps) {
  const t = useTranslations('VerifyEmail');

  const requestInProgress = useRef(false);

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [errorKey, setErrorKey] =
    useState<VerificationError | null>(null);

  const [status, setStatus] =
    useState<VerificationStatus>(
      /^[a-f0-9]{64}$/.test(token)
        ? 'pending'
        : 'invalid',
    );

  /* ============================================================
     VERIFICAR CORREO
  ============================================================ */

  async function handleVerification(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      requestInProgress.current ||
      status === 'success' ||
      status === 'invalid'
    ) {
      return;
    }

    setErrorKey(null);

    if (
      password.length < 12 ||
      new TextEncoder().encode(password).length > 72
    ) {
      setErrorKey('invalidData');
      return;
    }

    requestInProgress.current = true;
    setShowPassword(false);
    setStatus('loading');

    try {
      const response = await fetch(
        '/api/patients/verify-email',
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json',
          },

          cache: 'no-store',

          body: JSON.stringify({
            token,
            password,
          }),
        },
      );

      const result = await response.json();

      /* VERIFICACIÓN EXITOSA */

      if (response.ok && result.success === true) {
        setPassword('');
        setShowPassword(false);
        setStatus('success');

        window.history.replaceState(
          window.history.state,
          '',
          '/verificar-correo',
        );

        return;
      }

      /* TOKEN INVÁLIDO */

      if (
        result.code === 'INVALID_TOKEN' ||
        result.code === 'INVALID_OR_EXPIRED_TOKEN'
      ) {
        setPassword('');
        setShowPassword(false);
        setStatus('invalid');

        window.history.replaceState(
          window.history.state,
          '',
          '/verificar-correo',
        );

        return;
      }

      /* CONTRASEÑA INCORRECTA */

      if (result.code === 'INVALID_PASSWORD') {
        setPassword('');
        setShowPassword(false);
        setErrorKey('invalidPassword');
        setStatus('pending');
        return;
      }

      /* DEMASIADOS INTENTOS */

      if (
        response.status === 429 ||
        result.code === 'RATE_LIMITED'
      ) {
        setPassword('');
        setErrorKey('rateLimited');
        setStatus('pending');
        return;
      }

      /* DATOS INVÁLIDOS */

      if (result.code === 'INVALID_DATA') {
        setErrorKey('invalidData');
        setStatus('pending');
        return;
      }

      setStatus('error');

    } catch {
      setStatus('error');

    } finally {
      requestInProgress.current = false;
    }
  }

  /* ============================================================
     CONFIGURACIÓN DE ESTADOS
  ============================================================ */

  const stateConfig = {
    pending: {
      icon: MailCheck,
      iconClass: 'text-[#0b376d]',
      background: 'bg-blue-50',
      title: t('pendingTitle'),
      description: t('pendingDescription'),
    },

    loading: {
      icon: LoaderCircle,
      iconClass: 'animate-spin text-[#0b376d]',
      background: 'bg-blue-50',
      title: t('loadingTitle'),
      description: t('loadingDescription'),
    },

    success: {
      icon: CheckCircle2,
      iconClass: 'text-green-600',
      background: 'bg-green-50',
      title: t('successTitle'),
      description: t('successDescription'),
    },

    invalid: {
      icon: Clock3,
      iconClass: 'text-amber-600',
      background: 'bg-amber-50',
      title: t('invalidTitle'),
      description: t('invalidDescription'),
    },

    error: {
      icon: CircleAlert,
      iconClass: 'text-red-600',
      background: 'bg-red-50',
      title: t('errorTitle'),
      description: t('errorDescription'),
    },
  };

  const currentState = stateConfig[status];
  const StatusIcon = currentState.icon;

  const isLoading = status === 'loading';

  const showForm =
    status === 'pending' ||
    status === 'loading' ||
    status === 'error';

  const buttonClass =
    'flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b376d] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#092c57] disabled:cursor-not-allowed disabled:opacity-60';

  const secondaryButtonClass =
    'flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-[#0b376d] transition hover:border-[#0b376d] hover:bg-blue-50/50';

  /* ============================================================
     INTERFAZ
  ============================================================ */

  return (
    <div
      className="rounded-[24px] border border-slate-200/80 bg-white px-6 py-10 text-center shadow-[0_12px_45px_rgba(15,45,80,0.05)] sm:px-10"
      aria-busy={isLoading}
    >

      {/* ICONO */}

      <div
        className={`mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full ${currentState.background}`}
      >
        <StatusIcon
          size={38}
          className={currentState.iconClass}
        />
      </div>

      {/* MENSAJE */}

      <div aria-live="polite">

        <h2 className="text-2xl font-semibold tracking-tight text-[#0b376d]">
          {currentState.title}
        </h2>

        <p className="mt-3 text-sm leading-7 text-slate-600">
          {currentState.description}
        </p>

      </div>

      {/* FORMULARIO */}

      {showForm && (
        <form
          onSubmit={handleVerification}
          className="mt-7 space-y-4 text-left"
        >

          {/* CONTRASEÑA */}

          <div>

            <label
              htmlFor="verification-password"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              {t('passwordLabel')}
            </label>

            <div className="relative">

              <LockKeyhole
                size={17}
                className="pointer-events-none absolute left-4 top-3.5 text-slate-400"
              />

              <input
                id="verification-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                minLength={12}
                maxLength={72}
                disabled={isLoading}
                value={password}
                aria-invalid={
                  errorKey === 'invalidPassword' ||
                  errorKey === 'invalidData'
                }
                aria-describedby={
                  errorKey
                    ? 'verification-password-help verification-error'
                    : 'verification-password-help'
                }
                onChange={(event) => {
                  setPassword(event.target.value);
                  setErrorKey(null);
                }}
                placeholder={t('passwordPlaceholder')}
                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0b376d] focus:ring-4 focus:ring-blue-100 disabled:opacity-60"
              />

              <button
                type="button"
                disabled={isLoading}
                onClick={() =>
                  setShowPassword((value) => !value)
                }
                aria-label={
                  showPassword
                    ? t('hidePassword')
                    : t('showPassword')
                }
                className="absolute right-4 top-3.5 text-slate-400 transition hover:text-[#0b376d]"
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>

            </div>

            <p
              id="verification-password-help"
              className="mt-2 text-xs leading-5 text-slate-500"
            >
              {t('passwordHelp')}
            </p>

          </div>

          {/* MENSAJES DE ERROR */}

          {errorKey && (
            <div
              id="verification-error"
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
            >
              {t(`errors.${errorKey}`)}
            </div>
          )}

          {/* BOTÓN DE VERIFICACIÓN */}

          <button
            type="submit"
            disabled={isLoading || !password}
            className={buttonClass}
          >
            {isLoading ? (
              <>
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
                {t('verifying')}
              </>
            ) : status === 'error' ? (
              <>
                <RefreshCw size={17} />
                {t('retry')}
              </>
            ) : (
              <>
                {t('verifyButton')}
                <ArrowRight size={18} />
              </>
            )}
          </button>

        </form>
      )}

      {/* ACCIONES FINALES */}

      <div className="mt-6 space-y-4">

        {/* CUENTA VERIFICADA */}

        {status === 'success' && (
          <Link
            href="/iniciar-sesion"
            className={buttonClass}
          >
            {t('signIn')}
            <ArrowRight size={18} />
          </Link>
        )}

        {/* ENLACE INVÁLIDO O EXPIRADO */}

        {status === 'invalid' && (
          <>

            <Link
              href="/reenviar-verificacion"
              className={buttonClass}
            >
              <RefreshCw size={17} />
              {t('requestNewLink')}
            </Link>

            <Link
              href="/iniciar-sesion"
              className={secondaryButtonClass}
            >
              {t('signIn')}
              <ArrowRight size={18} />
            </Link>

          </>
        )}

        {/* SOLICITAR OTRO ENLACE */}

        {(status === 'pending' ||
          status === 'error') && (
          <div className="space-y-2 border-t border-slate-100 pt-5">

            <p className="text-xs leading-5 text-slate-500">
              {t('resendHelp')}
            </p>

            <Link
              href="/reenviar-verificacion"
              className="inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#0b376d] transition hover:underline"
            >
              <RefreshCw size={15} />
              {t('requestNewLink')}
            </Link>

          </div>
        )}

        {/* VOLVER AL INICIO */}

        {!isLoading && (
          <Link
            href="/"
            className="inline-flex text-sm font-medium text-slate-500 transition hover:text-[#0b376d]"
          >
            {t('backToHome')}
          </Link>
        )}

      </div>

    </div>
  );
}
