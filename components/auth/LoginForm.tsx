
'use client';

import {
  useRef,
  useState,
  type FormEvent,
} from 'react';

import Link from 'next/link';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';

import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  LoaderCircle,
} from 'lucide-react';

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0b376d] focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-60';

/* ============================================================
   REDIRECCIÓN SEGURA DESPUÉS DEL LOGIN
============================================================ */

function getSafeCallbackUrl(): string {

  const params = new URLSearchParams(window.location.search);

  const requestedUrl = params.get('callbackUrl');

  if (!requestedUrl) return '/mi-cuenta';

  // Solo permitimos rutas internas.

  if (
    !requestedUrl.startsWith('/') ||
    requestedUrl.startsWith('//') ||
    requestedUrl.includes('\\') ||
    /[\u0000-\u001F\u007F]/.test(requestedUrl)
  ) {
    return '/mi-cuenta';
  }

  try {

    const destination = new URL(
      requestedUrl,
      window.location.origin,
    );

    if (destination.origin !== window.location.origin) {
      return '/mi-cuenta';
    }

    // Evitamos redirecciones circulares.

    const pathname =
      destination.pathname.replace(/\/+$/, '') || '/';

    const excludedPaths = [
      '/iniciar-sesion',
      '/registro',
      '/recuperar-contrasena',
      '/restablecer-contrasena',
      '/verificar-correo',
      '/reenviar-verificacion',
    ];

    if (excludedPaths.includes(pathname)) {
      return '/mi-cuenta';
    }

    return (
      destination.pathname +
      destination.search +
      destination.hash
    );

  } catch {

    return '/mi-cuenta';

  }
}

/* ============================================================
   FORMULARIO DE INICIO DE SESIÓN
============================================================ */

export function LoginForm() {

  const router = useRouter();

  const t = useTranslations('LoginForm');

  const requestInProgress = useRef(false);

  const [email, setEmail] = useState('');

  const [password, setPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);

  const [errorKey, setErrorKey] = useState<
    'invalidCredentials' |
    'loginFailed' |
    'unexpectedError' |
    null
  >(null);

  /* ============================================================
     ENVIAR FORMULARIO
  ============================================================ */

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {

    event.preventDefault();

    if (requestInProgress.current) return;

    requestInProgress.current = true;

    setErrorKey(null);

    setLoading(true);

    setShowPassword(false);

    let loginSucceeded = false;

    try {

      const result = await signIn('credentials', {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (result?.error) {

        setErrorKey('invalidCredentials');

        setPassword('');

        return;

      }

      if (!result?.ok) {

        setErrorKey('loginFailed');

        return;

      }

      const destination = getSafeCallbackUrl();

      setPassword('');

      router.replace(destination);

      router.refresh();

      loginSucceeded = true;

    } catch {

      setErrorKey('unexpectedError');

    } finally {

      if (!loginSucceeded) {

        requestInProgress.current = false;

        setLoading(false);

      }

    }
  }

  /* ============================================================
     INTERFAZ
  ============================================================ */

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5"
      aria-busy={loading}
    >

      {/* ========================================================
         CORREO ELECTRÓNICO
      ======================================================== */}

      <div>

        <label
          htmlFor="login-email"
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
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={254}
            disabled={loading}
            value={email}
            onChange={(event) => {

              setEmail(event.target.value);

              setErrorKey(null);

            }}
            placeholder={t('emailPlaceholder')}
            className={`${inputClass} pl-11`}
          />

        </div>

      </div>

      {/* ========================================================
         CONTRASEÑA
      ======================================================== */}

      <div>

        <label
          htmlFor="login-password"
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
            id="login-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
            maxLength={72}
            disabled={loading}
            value={password}
            onChange={(event) => {

              setPassword(event.target.value);

              setErrorKey(null);

            }}
            placeholder={t('passwordPlaceholder')}
            className={`${inputClass} pl-11 pr-12`}
          />

          <button
            type="button"
            disabled={loading}
            onClick={() =>
              setShowPassword((value) => !value)
            }
            aria-label={
              showPassword
                ? t('hidePassword')
                : t('showPassword')
            }
            aria-pressed={showPassword}
            className="absolute right-4 top-3.5 text-slate-400 transition hover:text-[#0b376d] disabled:opacity-50"
          >

            {showPassword ? (

              <EyeOff size={18} aria-hidden="true" />

            ) : (

              <Eye size={18} aria-hidden="true" />

            )}

          </button>

        </div>

        {/* ======================================================
           RECUPERAR CONTRASEÑA
        ====================================================== */}

        <div className="mt-2.5 flex justify-end">

          <Link
            href="/recuperar-contrasena"
            className="rounded-sm text-xs font-semibold text-[#0b376d] transition hover:text-[#185f9b] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b376d] focus-visible:ring-offset-2 sm:text-sm"
          >

            {t('forgotPassword')}

          </Link>

        </div>

      </div>

      {/* ========================================================
         MENSAJES DE ERROR
      ======================================================== */}

      {errorKey && (

        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
        >

          {t(`errors.${errorKey}`)}

        </div>

      )}

      {/* ========================================================
         BOTÓN DE INICIO DE SESIÓN
      ======================================================== */}

      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7acb3b] px-5 py-3.5 text-sm font-semibold text-[#0b376d] transition hover:bg-[#6ab72f] disabled:cursor-not-allowed disabled:opacity-60"
      >

        {loading ? (

          <>

            <LoaderCircle
              size={18}
              className="animate-spin"
              aria-hidden="true"
            />

            {t('signingIn')}

          </>

        ) : (

          <>

            {t('signIn')}

            <ArrowRight
              size={18}
              aria-hidden="true"
            />

          </>

        )}

      </button>

    </form>
  );
}
