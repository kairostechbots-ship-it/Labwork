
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
  CheckCircle2,
  CircleAlert,
  Clock3,
  LoaderCircle,
  ArrowRight,
  RefreshCw,
  LockKeyhole,
  ShieldCheck,
  Eye,
  EyeOff,
} from 'lucide-react';

type ResetStatus =
  | 'pending'
  | 'loading'
  | 'success'
  | 'invalid'
  | 'error';

type ResetError =
  | 'invalidData'
  | 'passwordMismatch'
  | 'rateLimited';

interface ResetPasswordFormProps {
  token: string;
}

export function ResetPasswordForm({
  token,
}: ResetPasswordFormProps) {

  const t = useTranslations('ResetPassword');
  const locale = useLocale();

  const requestInProgress = useRef(false);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [errorKey, setErrorKey] =
    useState<ResetError | null>(null);

  const [status, setStatus] =
    useState<ResetStatus>(
      /^[a-f0-9]{64}$/.test(token)
        ? 'pending'
        : 'invalid',
    );

  /* ============================================================
     LIMPIAR DATOS SENSIBLES
  ============================================================ */

  function clearPasswords() {

    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);

  }

  function removeTokenFromUrl() {

    window.history.replaceState(
      window.history.state,
      '',
      '/restablecer-contrasena',
    );

  }

  /* ============================================================
     RESTABLECER CONTRASEÑA
  ============================================================ */

  async function handleReset(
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

    if (password !== confirmPassword) {

      setErrorKey('passwordMismatch');

      return;
    }

    requestInProgress.current = true;

    setShowPassword(false);
    setShowConfirmPassword(false);

    setStatus('loading');

    try {

      const response = await fetch(
        '/api/patients/reset-password',
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json',
          },

          cache: 'no-store',

          body: JSON.stringify({
            token,
            password,
            locale: locale === 'en' ? 'en' : 'es',
          }),
        },
      );

      /* DEMASIADOS INTENTOS */

      if (response.status === 429) {

        clearPasswords();

        setErrorKey('rateLimited');
        setStatus('pending');

        return;
      }

      const result = await response.json();

      /* CONTRASEÑA ACTUALIZADA */

      if (
        response.ok &&
        result.success === true &&
        result.code === 'PASSWORD_RESET_SUCCESS'
      ) {

        clearPasswords();

        setStatus('success');

        removeTokenFromUrl();

        return;
      }

      /* TOKEN INVÁLIDO O EXPIRADO */

      if (
        result.code === 'INVALID_TOKEN' ||
        result.code === 'INVALID_OR_EXPIRED_TOKEN'
      ) {

        clearPasswords();

        setStatus('invalid');

        removeTokenFromUrl();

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
      icon: LockKeyhole,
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

  /* ============================================================
     ESTILOS COMPARTIDOS
  ============================================================ */

  const buttonClass =
    'flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b376d] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#092c57] disabled:cursor-not-allowed disabled:opacity-60';

  const secondaryButtonClass =
    'flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-[#0b376d] transition hover:border-[#0b376d] hover:bg-blue-50/50';

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0b376d] focus:ring-4 focus:ring-blue-100 disabled:opacity-60';

  /* ============================================================
     INTERFAZ
  ============================================================ */

  return (
    <div
      className="rounded-[24px] border border-slate-200/80 bg-white px-6 py-10 text-center shadow-[0_12px_45px_rgba(15,45,80,0.05)] sm:px-10"
      aria-busy={isLoading}
    >

      {/* ICONO PRINCIPAL */}

      <div
        className={`mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full ${currentState.background}`}
      >

        <StatusIcon
          size={38}
          className={currentState.iconClass}
          aria-hidden="true"
        />

      </div>

      {/* ENCABEZADO */}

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
          onSubmit={handleReset}
          className="mt-7 space-y-5 text-left"
        >

          {/* NUEVA CONTRASEÑA */}

          <div>

            <label
              htmlFor="reset-password"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >

              {t('passwordLabel')}

            </label>

            <div className="relative">

              <LockKeyhole
                size={17}
                className="pointer-events-none absolute left-4 top-3.5 text-slate-400"
                aria-hidden="true"
              />

              <input
                id="reset-password"
                name="new-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                autoCapitalize="none"
                spellCheck={false}
                required
                minLength={12}
                maxLength={72}
                disabled={isLoading}
                value={password}
                aria-invalid={errorKey === 'invalidData'}
                aria-describedby={
                  errorKey === 'invalidData'
                    ? 'reset-password-help reset-error'
                    : 'reset-password-help'
                }
                onChange={(event) => {

                  setPassword(event.target.value);

                  setErrorKey(null);

                }}
                placeholder={t('passwordPlaceholder')}
                className={inputClass}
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
                aria-pressed={showPassword}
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
              id="reset-password-help"
              className="mt-2 text-xs leading-5 text-slate-500"
            >

              {t('passwordHelp')}

            </p>

          </div>

          {/* CONFIRMAR CONTRASEÑA */}

          <div>

            <label
              htmlFor="reset-confirm-password"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >

              {t('confirmPasswordLabel')}

            </label>

            <div className="relative">

              <LockKeyhole
                size={17}
                className="pointer-events-none absolute left-4 top-3.5 text-slate-400"
                aria-hidden="true"
              />

              <input
                id="reset-confirm-password"
                name="confirm-password"
                type={
                  showConfirmPassword
                    ? 'text'
                    : 'password'
                }
                autoComplete="new-password"
                autoCapitalize="none"
                spellCheck={false}
                required
                minLength={12}
                maxLength={72}
                disabled={isLoading}
                value={confirmPassword}
                aria-invalid={
                  errorKey === 'passwordMismatch'
                }
                aria-describedby={
                  errorKey === 'passwordMismatch'
                    ? 'reset-error'
                    : undefined
                }
                onChange={(event) => {

                  setConfirmPassword(event.target.value);

                  setErrorKey(null);

                }}
                placeholder={t('confirmPasswordPlaceholder')}
                className={inputClass}
              />

              <button
                type="button"
                disabled={isLoading}
                onClick={() =>
                  setShowConfirmPassword((value) => !value)
                }
                aria-label={
                  showConfirmPassword
                    ? t('hideConfirmPassword')
                    : t('showConfirmPassword')
                }
                aria-pressed={showConfirmPassword}
                className="absolute right-4 top-3.5 text-slate-400 transition hover:text-[#0b376d]"
              >

                {showConfirmPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}

              </button>

            </div>

          </div>

          {/* AVISO DE SEGURIDAD */}

          <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-4">

            <ShieldCheck
              size={20}
              className="mt-0.5 shrink-0 text-[#0b376d]"
              aria-hidden="true"
            />

            <p className="text-xs leading-6 text-slate-600">

              {t('sessionNotice')}

            </p>

          </div>

          {/* MENSAJES DE ERROR */}

          {errorKey && (

            <div
              id="reset-error"
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
            >

              {t(`errors.${errorKey}`)}

            </div>

          )}

          {/* BOTÓN DE ACTUALIZACIÓN */}

          <button
            type="submit"
            disabled={
              isLoading ||
              !password ||
              !confirmPassword
            }
            className={buttonClass}
          >

            {isLoading ? (

              <>

                <LoaderCircle
                  size={18}
                  className="animate-spin"
                  aria-hidden="true"
                />

                {t('updating')}

              </>

            ) : status === 'error' ? (

              <>

                <RefreshCw
                  size={17}
                  aria-hidden="true"
                />

                {t('retry')}

              </>

            ) : (

              <>

                {t('updateButton')}

                <ArrowRight
                  size={18}
                  aria-hidden="true"
                />

              </>

            )}

          </button>

        </form>

      )}

      {/* ACCIONES FINALES */}

      <div className="mt-6 space-y-4">

        {/* CONTRASEÑA ACTUALIZADA */}

        {status === 'success' && (

          <>

            <div className="flex items-start gap-3 rounded-xl border border-green-100 bg-green-50 p-4 text-left">

              <ShieldCheck
                size={20}
                className="mt-0.5 shrink-0 text-green-600"
                aria-hidden="true"
              />

              <p className="text-sm leading-6 text-green-800">

                {t('successNotice')}

              </p>

            </div>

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

          </>

        )}

        {/* ENLACE INVÁLIDO O EXPIRADO */}

        {status === 'invalid' && (

          <>

            <Link
              href="/recuperar-contrasena"
              className={buttonClass}
            >

              <RefreshCw
                size={17}
                aria-hidden="true"
              />

              {t('requestNewLink')}

            </Link>

            <Link
              href="/iniciar-sesion"
              className={secondaryButtonClass}
            >

              {t('signIn')}

              <ArrowRight
                size={18}
                aria-hidden="true"
              />

            </Link>

          </>

        )}

        {/* SOLICITAR OTRO ENLACE */}

        {(status === 'pending' ||
          status === 'error') && (

          <div className="space-y-2 border-t border-slate-100 pt-5">

            <p className="text-xs leading-5 text-slate-500">

              {t('requestNewLinkHelp')}

            </p>

            <Link
              href="/recuperar-contrasena"
              className="inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#0b376d] transition hover:underline"
            >

              <RefreshCw
                size={15}
                aria-hidden="true"
              />

              {t('requestNewLink')}

            </Link>

          </div>

        )}

        {/* VOLVER AL INICIO DE SESIÓN */}

        {!isLoading &&
          status !== 'success' &&
          status !== 'invalid' && (

            <Link
              href="/iniciar-sesion"
              className="inline-flex text-sm font-medium text-slate-500 transition hover:text-[#0b376d]"
            >

              {t('backToLogin')}

            </Link>

          )}

      </div>

    </div>
  );
}
