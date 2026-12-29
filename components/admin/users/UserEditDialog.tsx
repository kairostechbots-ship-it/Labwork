'use client';

import { useRef, useState } from 'react';
import type { FormEvent } from 'react';

import {
  X,
  Pencil,
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Info,
  Save,
  KeyRound,
} from 'lucide-react';

import { updateAdminUser } from '@/lib/users/client/api';

import {
  USER_PASSWORD_MIN_LENGTH,
  USER_PASSWORD_MAX_BYTES,
  USER_ROLE_DESCRIPTIONS,
  type StaffUser,
  type UserUpdateInput,
  type UserMutationResponse,
} from '@/lib/users/client/types';

import UserRoleBadge from './UserRoleBadge';

interface Props {
  user: StaffUser;
  currentUserId: string;
  onClose: () => void;
  onSuccess: (user: UserMutationResponse) => void;
}

const inputClassName =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none transition focus:border-[#0b376d] focus:ring-2 focus:ring-[#0b376d]/10 disabled:bg-slate-50 disabled:opacity-60';

export default function UserEditDialog({
  user,
  currentUserId,
  onClose,
  onSuccess,
}: Props) {

  const isCurrentUser = user.id === currentUserId;

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [isActive, setIsActive] = useState(user.isActive);

  const [changePassword, setChangePassword] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submittingRef = useRef(false);

  const passwordBytes =
    new TextEncoder().encode(password).length;

  const validPassword =
    password.length >= USER_PASSWORD_MIN_LENGTH &&
    passwordBytes <= USER_PASSWORD_MAX_BYTES;

  const passwordsMatch =
    password.length > 0 &&
    password === confirmPassword;

  const hasChanges =
    name.trim() !== user.name ||
    email.trim().toLowerCase() !== user.email ||
    isActive !== user.isActive ||
    changePassword;

  /* ============================================================
     CERRAR FORMULARIO
  ============================================================ */

  function handleClose() {

    if (submittingRef.current) return;

    if (
      hasChanges &&
      !window.confirm(
        '¿Deseas cerrar el formulario sin guardar los cambios?',
      )
    ) {
      return;
    }

    onClose();
  }

  /* ============================================================
     CAMBIO DE CONTRASEÑA
  ============================================================ */

  function handleTogglePassword() {

    setChangePassword((previous) => !previous);

    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setError('');
  }

  /* ============================================================
     GUARDAR USUARIO
  ============================================================ */

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {

    event.preventDefault();

    if (submittingRef.current || !hasChanges) return;

    setError('');

    if (name.trim().length < 2) {
      setError('Ingresa un nombre válido.');
      return;
    }

    if (!email.trim()) {
      setError('Ingresa un correo electrónico.');
      return;
    }

    if (isCurrentUser && !isActive) {
      setError('No puedes desactivar tu propia cuenta.');
      return;
    }

    if (changePassword && !validPassword) {
      setError(
        'La contraseña debe tener al menos 12 caracteres y no superar los 72 bytes.',
      );
      return;
    }

    if (changePassword && !passwordsMatch) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    const input: UserUpdateInput = {};

    if (name.trim() !== user.name) {
      input.name = name.trim();
    }

    if (email.trim().toLowerCase() !== user.email) {
      input.email = email.trim().toLowerCase();
    }

    if (isActive !== user.isActive) {
      input.isActive = isActive;
    }

    if (changePassword) {
      input.password = password;
    }

    if (user.isActive && !isActive) {

      const confirmed = window.confirm(
        `¿Deseas desactivar la cuenta de ${user.name}? El usuario perderá el acceso al sistema.`,
      );

      if (!confirmed) return;
    }

    if (changePassword) {

      const confirmed = window.confirm(
        `¿Deseas cambiar la contraseña de ${user.name}?`,
      );

      if (!confirmed) return;
    }

    submittingRef.current = true;
    setLoading(true);

    try {

      const updatedUser = await updateAdminUser(
        user.id,
        input,
      );

      setPassword('');
      setConfirmPassword('');

      onSuccess(updatedUser);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'No fue posible actualizar el usuario.',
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
        aria-labelledby="edit-user-title"
        className="relative flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >

        {/* ENCABEZADO */}

        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-100 px-6 py-5">

          <div className="flex items-center gap-3">

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#eef4fb] text-[#0b376d]">

              <Pencil className="h-6 w-6" />

            </div>

            <div>

              <h2
                id="edit-user-title"
                className="text-lg font-bold text-[#0b376d]"
              >
                Editar usuario
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Actualiza los datos y accesos de la cuenta.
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

            {/* CUENTA PROPIA */}

            {isCurrentUser && (

              <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">

                <ShieldCheck className="h-5 w-5 shrink-0 text-[#0b376d]" />

                <div>

                  <p className="text-sm font-semibold text-[#0b376d]">
                    Estás editando tu propia cuenta
                  </p>

                  <p className="mt-1 text-xs text-slate-600">
                    Puedes modificar tus datos y contraseña,
                    pero no desactivar tu cuenta.
                  </p>

                </div>

              </div>

            )}

            {/* NOMBRE */}

            <div className="space-y-2">

              <label
                htmlFor="edit-user-name"
                className="text-sm font-semibold text-slate-700"
              >
                Nombre completo *
              </label>

              <div className="relative">

                <UserRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                <input
                  id="edit-user-name"
                  type="text"
                  value={name}
                  required
                  minLength={2}
                  maxLength={160}
                  disabled={loading}
                  onChange={(event) =>
                    setName(event.target.value)
                  }
                  className={`${inputClassName} pl-10`}
                />

              </div>

            </div>

            {/* CORREO */}

            <div className="space-y-2">

              <label
                htmlFor="edit-user-email"
                className="text-sm font-semibold text-slate-700"
              >
                Correo electrónico *
              </label>

              <div className="relative">

                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                <input
                  id="edit-user-email"
                  type="email"
                  value={email}
                  required
                  maxLength={254}
                  disabled={loading}
                  onChange={(event) =>
                    setEmail(event.target.value)
                  }
                  className={`${inputClassName} pl-10`}
                />

              </div>

              <p className="text-xs text-slate-500">
                El usuario deberá utilizar este correo para
                iniciar sesión.
              </p>

            </div>


            {/* ESTADO DE CUENTA */}

            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4">

              <div>

                <label
                  htmlFor="edit-user-active"
                  className="text-sm font-semibold text-slate-700"
                >
                  Cuenta activa
                </label>

                <p className="mt-1 text-xs text-slate-500">

                  {isCurrentUser
                    ? 'No puedes desactivar tu propia cuenta.'
                    : isActive
                      ? 'El acceso al sistema está habilitado.'
                      : 'El acceso al sistema está deshabilitado.'}

                </p>

              </div>

              <button
                id="edit-user-active"
                type="button"
                role="switch"
                aria-checked={isActive}
                disabled={loading || isCurrentUser}
                onClick={() =>
                  setIsActive((previous) => !previous)
                }
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                  isActive
                    ? 'bg-[#0b376d]'
                    : 'bg-slate-300'
                } disabled:cursor-not-allowed disabled:opacity-50`}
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

            {/* CAMBIAR CONTRASEÑA */}

            <div className="overflow-hidden rounded-xl border border-slate-200">

              <button
                type="button"
                onClick={handleTogglePassword}
                disabled={loading}
                aria-expanded={changePassword}
                className="flex w-full items-center justify-between gap-4 p-4 text-left transition hover:bg-slate-50 disabled:opacity-50"
              >

                <div className="flex items-center gap-3">

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#eef4fb] text-[#0b376d]">

                    <KeyRound className="h-5 w-5" />

                  </div>

                  <div>

                    <p className="text-sm font-semibold text-slate-700">
                      Cambiar contraseña
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Establecer una nueva contraseña de acceso.
                    </p>

                  </div>

                </div>

                <span className="text-xs font-semibold text-[#0b376d]">

                  {changePassword ? 'Cancelar' : 'Cambiar'}

                </span>

              </button>

              {changePassword && (

                <div className="space-y-4 border-t border-slate-100 p-4">

                  {/* NUEVA CONTRASEÑA */}

                  <div className="space-y-2">

                    <label
                      htmlFor="edit-user-password"
                      className="text-sm font-semibold text-slate-700"
                    >
                      Nueva contraseña *
                    </label>

                    <div className="relative">

                      <LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                      <input
                        id="edit-user-password"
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

                    <p className="text-xs text-slate-500">
                      Mínimo 12 caracteres y máximo 72 bytes.
                    </p>

                    {passwordBytes > USER_PASSWORD_MAX_BYTES && (

                      <p className="text-xs text-red-600">
                        La contraseña supera el límite permitido.
                      </p>

                    )}

                  </div>

                  {/* CONFIRMAR CONTRASEÑA */}

                  <div className="space-y-2">

                    <label
                      htmlFor="edit-user-confirm-password"
                      className="text-sm font-semibold text-slate-700"
                    >
                      Confirmar contraseña *
                    </label>

                    <div className="relative">

                      <LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                      <input
                        id="edit-user-confirm-password"
                        type={
                          showConfirmPassword
                            ? 'text'
                            : 'password'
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

                  <div className="flex items-start gap-3 rounded-lg bg-amber-50 p-3">

                    <Info className="h-4 w-4 shrink-0 text-amber-600" />

                    <p className="text-xs leading-relaxed text-amber-800">
                      La contraseña anterior dejará de funcionar
                      para nuevos inicios de sesión. Comparte
                      la nueva contraseña de forma segura.
                    </p>

                  </div>

                </div>

              )}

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
                !hasChanges ||
                name.trim().length < 2 ||
                !email.trim() ||
                (
                  changePassword &&
                  (!validPassword || !passwordsMatch)
                )
              }
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0b376d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092c57] disabled:cursor-not-allowed disabled:opacity-50"
            >

              {loading
                ? <Loader2 className="h-4 w-4 animate-spin" />
                : <Save className="h-4 w-4" />}

              {loading
                ? 'Guardando cambios...'
                : 'Guardar cambios'}

            </button>

          </footer>

        </form>

      </section>

    </div>

  );

}