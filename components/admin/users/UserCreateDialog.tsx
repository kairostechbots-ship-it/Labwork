'use client';

import { useRef, useState } from 'react';
import type { FormEvent } from 'react';

import {
  X,
  UserPlus,
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Info,
  CheckCircle2,
} from 'lucide-react';

import {
  createAdminUser,
} from '@/lib/users/client/api';

import {
  USER_PASSWORD_MIN_LENGTH,
  USER_PASSWORD_MAX_BYTES,
  type UserMutationResponse,
} from '@/lib/users/client/types';

interface Props {
  onClose: () => void;
  onSuccess: (user: UserMutationResponse) => void;
}

const inputClassName =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-[#0b376d] focus:ring-2 focus:ring-[#0b376d]/10 disabled:bg-slate-50 disabled:opacity-60';

export default function UserCreateDialog({
  onClose,
  onSuccess,
}: Props) {

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [isActive, setIsActive] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submittingRef = useRef(false);

  const passwordBytes =
    new TextEncoder().encode(password).length;

  const validPassword =
    password.length >= USER_PASSWORD_MIN_LENGTH &&
    passwordBytes <= USER_PASSWORD_MAX_BYTES;

  const passwordsMatch =
    confirmPassword.length > 0 &&
    password === confirmPassword;

  /* ============================================================
     CERRAR FORMULARIO
  ============================================================ */

  function handleClose() {

    if (submittingRef.current) return;

    const hasChanges =
      name.trim() ||
      email.trim() ||
      password ||
      confirmPassword ||
      !isActive;

    if (
      hasChanges &&
      !window.confirm(
        '¿Deseas cerrar el formulario? Los cambios no se guardarán.',
      )
    ) {
      return;
    }

    onClose();
  }

  /* ============================================================
     CREAR USUARIO
  ============================================================ */

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {

    event.preventDefault();

    if (submittingRef.current) return;

    setError('');

    if (name.trim().length < 2) {
      setError('Ingresa el nombre completo del usuario.');
      return;
    }

    if (!email.trim()) {
      setError('Ingresa un correo electrónico.');
      return;
    }

    if (!validPassword) {
      setError(
        'La contraseña debe tener al menos 12 caracteres y no superar los 72 bytes.',
      );
      return;
    }

    if (!passwordsMatch) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    submittingRef.current = true;
    setLoading(true);

    try {

      const user = await createAdminUser({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role: 'admin',
        isActive,
      });

      setPassword('');
      setConfirmPassword('');

      onSuccess(user);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible crear el usuario.',
      );

    } finally {

      submittingRef.current = false;
      setLoading(false);

    }
  }

  return (

    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">

      {/* FONDO */}

      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* MODAL */}

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-user-title"
        className="relative flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >

        {/* ENCABEZADO */}

        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-100 px-6 py-5">

          <div className="flex items-center gap-3">

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#eef4fb] text-[#0b376d]">

              <UserPlus className="h-6 w-6" />

            </div>

            <div>

              <h2
                id="create-user-title"
                className="text-lg font-bold text-[#0b376d]"
              >
                Nuevo usuario
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Registra una cuenta administrativa.
              </p>

            </div>

          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            aria-label="Cerrar formulario"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
          >

            <X className="h-5 w-5" />

          </button>

        </header>

        {/* FORMULARIO */}

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >

          <div className="space-y-5 overflow-y-auto p-6">

            {/* ERROR */}

            {error && (

              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >

                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

                <p>{error}</p>

              </div>

            )}

            {/* NOMBRE */}

            <div className="space-y-2">

              <label
                htmlFor="create-user-name"
                className="text-sm font-semibold text-slate-700"
              >
                Nombre completo *
              </label>

              <div className="relative">

                <UserRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                <input
                  id="create-user-name"
                  type="text"
                  value={name}
                  required
                  minLength={2}
                  maxLength={160}
                  autoComplete="off"
                  disabled={loading}
                  onChange={(event) =>
                    setName(event.target.value)
                  }
                  placeholder="Nombre del administrador"
                  className={`${inputClassName} pl-10`}
                />

              </div>

            </div>

            {/* CORREO */}

            <div className="space-y-2">

              <label
                htmlFor="create-user-email"
                className="text-sm font-semibold text-slate-700"
              >
                Correo electrónico *
              </label>

              <div className="relative">

                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                <input
                  id="create-user-email"
                  type="email"
                  value={email}
                  required
                  maxLength={254}
                  autoComplete="off"
                  disabled={loading}
                  onChange={(event) =>
                    setEmail(event.target.value)
                  }
                  placeholder="usuario@ejemplo.com"
                  className={`${inputClassName} pl-10`}
                />

              </div>

              <p className="text-xs text-slate-500">
                Se utilizará para iniciar sesión en LabWork.
              </p>

            </div>



            {/* CONTRASEÑA */}

            <div className="space-y-2">

              <label
                htmlFor="create-user-password"
                className="text-sm font-semibold text-slate-700"
              >
                Contraseña *
              </label>

              <div className="relative">

                <LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                <input
                  id="create-user-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  required
                  minLength={USER_PASSWORD_MIN_LENGTH}
                  maxLength={72}
                  autoComplete="new-password"
                  disabled={loading}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  placeholder="Mínimo 12 caracteres"
                  className={`${inputClassName} pl-10 pr-12`}
                />

                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  aria-label={
                    showPassword
                      ? 'Ocultar contraseña'
                      : 'Mostrar contraseña'
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0b376d]"
                >

                  {showPassword
                    ? <EyeOff className="h-5 w-5" />
                    : <Eye className="h-5 w-5" />}

                </button>

              </div>

              <div className="space-y-1">

                <p
                  className={`flex items-center gap-1.5 text-xs ${
                    password.length >= USER_PASSWORD_MIN_LENGTH
                      ? 'text-green-700'
                      : 'text-slate-500'
                  }`}
                >

                  {password.length >= USER_PASSWORD_MIN_LENGTH
                    ? <CheckCircle2 className="h-3.5 w-3.5" />
                    : <Info className="h-3.5 w-3.5" />}

                  Al menos 12 caracteres.

                </p>

                {passwordBytes > USER_PASSWORD_MAX_BYTES && (

                  <p className="text-xs text-red-600">
                    La contraseña supera el límite de 72 bytes.
                  </p>

                )}

              </div>

            </div>

            {/* CONFIRMAR CONTRASEÑA */}

            <div className="space-y-2">

              <label
                htmlFor="create-user-confirm-password"
                className="text-sm font-semibold text-slate-700"
              >
                Confirmar contraseña *
              </label>

              <div className="relative">

                <LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                <input
                  id="create-user-confirm-password"
                  type={
                    showConfirmPassword ? 'text' : 'password'
                  }
                  value={confirmPassword}
                  required
                  maxLength={72}
                  autoComplete="new-password"
                  disabled={loading}
                  onChange={(event) =>
                    setConfirmPassword(event.target.value)
                  }
                  placeholder="Repite la contraseña"
                  className={`${inputClassName} pl-10 pr-12`}
                />

                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    setShowConfirmPassword(
                      (previous) => !previous,
                    )
                  }
                  aria-label={
                    showConfirmPassword
                      ? 'Ocultar confirmación'
                      : 'Mostrar confirmación'
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0b376d]"
                >

                  {showConfirmPassword
                    ? <EyeOff className="h-5 w-5" />
                    : <Eye className="h-5 w-5" />}

                </button>

              </div>

              {confirmPassword && (

                <p
                  className={`text-xs ${
                    passwordsMatch
                      ? 'text-green-700'
                      : 'text-red-600'
                  }`}
                >

                  {passwordsMatch
                    ? 'Las contraseñas coinciden.'
                    : 'Las contraseñas no coinciden.'}

                </p>

              )}

            </div>

            {/* ESTADO DE CUENTA */}

            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4">

              <div>

                <label
                  htmlFor="create-user-active"
                  className="text-sm font-semibold text-slate-700"
                >
                  Cuenta activa
                </label>

                <p className="mt-1 text-xs text-slate-500">
                  Habilita el acceso de la cuenta al sistema.
                </p>

              </div>

              <button
                id="create-user-active"
                type="button"
                role="switch"
                aria-checked={isActive}
                disabled={loading}
                onClick={() =>
                  setIsActive((previous) => !previous)
                }
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                  isActive
                    ? 'bg-[#0b376d]'
                    : 'bg-slate-300'
                } disabled:opacity-50`}
              >

                <span
                  className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                    isActive
                      ? 'translate-x-5'
                      : 'translate-x-0'
                  }`}
                />

              </button>

            </div>

            {/* AVISO DE SEGURIDAD */}

            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">

              <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />

              <p className="text-xs leading-relaxed text-amber-800">
                Crea cuentas administrativas únicamente para
                personal autorizado. Cada administrador debe
                contar con su propia cuenta y contraseña.
              </p>

            </div>

          </div>

          {/* ACCIONES */}

          <footer className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-slate-100 bg-white px-6 py-4">

            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={
                loading ||
                !name.trim() ||
                !email.trim() ||
                !validPassword ||
                !passwordsMatch
              }
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0b376d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092c57] disabled:cursor-not-allowed disabled:opacity-50"
            >

              {loading
                ? <Loader2 className="h-4 w-4 animate-spin" />
                : <UserPlus className="h-4 w-4" />}

              {loading
                ? 'Creando usuario...'
                : 'Crear usuario'}

            </button>

          </footer>

        </form>

      </section>

    </div>

  );

}