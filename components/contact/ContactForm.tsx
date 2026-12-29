'use client';

import { type FormEvent, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';

import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Send,
  ShieldCheck,
} from 'lucide-react';

import {
  contactSchema,
  isContactEmail,
  isContactPhone,
} from '@/lib/contact/validators';

// ============================================================
// TIPOS
// ============================================================

type FormStatus = 'idle' | 'success' | 'error';

type FeedbackKey =
  | 'errors.name'
  | 'errors.contact'
  | 'errors.subject'
  | 'errors.message'
  | 'errors.sendFailed'
  | 'errors.unexpected'
  | 'errors.rateLimit'
  | 'errors.invalidData'
  | 'success';

// ============================================================
// CONFIGURACIÓN
// ============================================================

const CONTACT_ENDPOINT = '/api/contact';

const inputClassName = `
  w-full rounded-xl border border-slate-200 bg-white px-4
  text-sm text-slate-700 outline-none transition
  placeholder:text-slate-400 focus:border-primary-400
  focus:ring-4 focus:ring-primary-100/60
  disabled:cursor-not-allowed disabled:bg-slate-50
  disabled:opacity-70
`;

// ============================================================
// COMPONENTE
// ============================================================

export default function ContactForm() {
  const t = useTranslations('ContactForm');
  const locale = useLocale();

  const [loading, setLoading] = useState(false);

  const [status, setStatus] =
    useState<FormStatus>('idle');

  const [feedbackKey, setFeedbackKey] =
    useState<FeedbackKey | null>(null);

  const showError = (key: FeedbackKey) => {
    setStatus('error');
    setFeedbackKey(key);
  };

  // ==========================================================
  // ENVIAR FORMULARIO
  // ==========================================================

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (loading) return;

    const form = event.currentTarget;
    const formData = new FormData(form);

    const payload = {
      name: String(
        formData.get('name') ?? '',
      ).trim(),

      contact: String(
        formData.get('contact') ?? '',
      ).trim(),

      subject: String(
        formData.get('subject') ?? '',
      ),

      message: String(
        formData.get('message') ?? '',
      ).trim(),

      website: String(
        formData.get('website') ?? '',
      ),

      locale: locale === 'en' ? 'en' : 'es',
    };

    // Validar nombre.

    if (
      payload.name.length < 2 ||
      payload.name.length > 120
    ) {
      showError('errors.name');
      return;
    }

    // Validar correo electrónico o teléfono.

    if (
      !isContactEmail(payload.contact) &&
      !isContactPhone(payload.contact)
    ) {
      showError('errors.contact');
      return;
    }

    // Validar motivo.

    if (!payload.subject) {
      showError('errors.subject');
      return;
    }

    // Validar mensaje.

    if (
      payload.message.length < 10 ||
      payload.message.length > 3000
    ) {
      showError('errors.message');
      return;
    }

    // Validación completa.

    const validation =
      contactSchema.safeParse(payload);

    if (!validation.success) {
      showError('errors.invalidData');
      return;
    }

    setLoading(true);
    setStatus('idle');
    setFeedbackKey(null);

    try {
      const response = await fetch(
        CONTACT_ENDPOINT,
        {
          method: 'POST',

          headers: {
            'Content-Type': 'application/json',
          },

          body: JSON.stringify(validation.data),
        },
      );

      const data = await response
        .json()
        .catch(() => null);

      // Demasiadas solicitudes.

      if (response.status === 429) {
        showError('errors.rateLimit');
        return;
      }

      // Datos incorrectos.

      if (
        response.status === 400 ||
        response.status === 413 ||
        response.status === 415
      ) {
        showError('errors.invalidData');
        return;
      }

      // Error de envío.

      if (
        !response.ok ||
        data?.success !== true
      ) {
        showError('errors.sendFailed');
        return;
      }

      // Solicitud exitosa.

      setStatus('success');
      setFeedbackKey('success');

      form.reset();

    } catch {
      showError('errors.unexpected');

    } finally {
      setLoading(false);
    }
  };

  // ==========================================================
  // INTERFAZ
  // ==========================================================

  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-accent-600">
        {t('badge')}
      </p>

      <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-primary-950 sm:text-[28px]">
        {t('title')}
      </h2>

      <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
        {t('description')}
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-7 space-y-5"
        aria-busy={loading}
      >
        {/* Honeypot antispam */}

        <div
          className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
          aria-hidden="true"
        >
          <label htmlFor="website">
            Website
          </label>

          <input
            id="website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            maxLength={500}
          />
        </div>

        {/* Nombre y medio de contacto */}

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="name"
              className="mb-2 block text-xs font-bold text-primary-950"
            >
              {t('name.label')}

              <span className="ml-1 text-accent-600">
                *
              </span>
            </label>

            <input
              id="name"
              name="name"
              type="text"
              required
              minLength={2}
              maxLength={120}
              autoComplete="name"
              placeholder={t('name.placeholder')}
              disabled={loading}
              className={`h-12 ${inputClassName}`}
            />
          </div>

          <div>
            <label
              htmlFor="contact"
              className="mb-2 block text-xs font-bold text-primary-950"
            >
              {t('contact.label')}

              <span className="ml-1 text-accent-600">
                *
              </span>
            </label>

            <input
              id="contact"
              name="contact"
              type="text"
              required
              maxLength={150}
              placeholder={t('contact.placeholder')}
              disabled={loading}
              className={`h-12 ${inputClassName}`}
            />
          </div>
        </div>

        {/* Motivo de contacto */}

        <div>
          <label
            htmlFor="subject"
            className="mb-2 block text-xs font-bold text-primary-950"
          >
            {t('subject.label')}

            <span className="ml-1 text-accent-600">
              *
            </span>
          </label>

          <select
            id="subject"
            name="subject"
            required
            defaultValue=""
            disabled={loading}
            className={`h-12 ${inputClassName}`}
          >
            <option value="" disabled>
              {t('subject.placeholder')}
            </option>

            <option value="estudios">
              {t('subject.studies')}
            </option>

            <option value="cita">
              {t('subject.appointment')}
            </option>

            <option value="sucursal">
              {t('subject.branches')}
            </option>

            <option value="otro">
              {t('subject.other')}
            </option>
          </select>
        </div>

        {/* Mensaje */}

        <div>
          <label
            htmlFor="message"
            className="mb-2 block text-xs font-bold text-primary-950"
          >
            {t('message.label')}

            <span className="ml-1 text-accent-600">
              *
            </span>
          </label>

          <textarea
            id="message"
            name="message"
            required
            minLength={10}
            maxLength={3000}
            rows={5}
            placeholder={t('message.placeholder')}
            disabled={loading}
            aria-describedby="contact-privacy"
            className={`resize-none py-3 leading-6 ${inputClassName}`}
          />
        </div>

        {/* Aviso de privacidad */}

        <div
          id="contact-privacy"
          className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3"
        >
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary-700" />

          <p className="text-xs leading-5 text-slate-500">
            {t('privacyNotice')}
          </p>
        </div>

        {/* Botón y mensajes de respuesta */}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            type="submit"
            disabled={loading}
            className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary-900 px-6 text-sm font-bold text-white shadow-[0_8px_22px_rgba(11,55,109,0.14)] transition-all hover:-translate-y-0.5 hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-65 disabled:hover:translate-y-0"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />

                {t('sending')}
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />

                {t('send')}

                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </>
            )}
          </button>

          {status !== 'idle' && feedbackKey && (
            <div
              role={
                status === 'error'
                  ? 'alert'
                  : 'status'
              }
              aria-live="polite"
              className={`flex items-start gap-2 text-xs font-semibold leading-5 ${
                status === 'success'
                  ? 'text-accent-700'
                  : 'text-red-600'
              }`}
            >
              {status === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}

              <span>
                {t(feedbackKey)}
              </span>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}