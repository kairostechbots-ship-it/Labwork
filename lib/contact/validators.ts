import { z } from 'zod';

// ============================================================
// MOTIVOS DE CONTACTO
// ============================================================

export const CONTACT_SUBJECTS = [
  'estudios',
  'cita',
  'sucursal',
  'otro',
] as const;

export type ContactSubject =
  (typeof CONTACT_SUBJECTS)[number];

export const CONTACT_SUBJECT_LABELS: Record<
  ContactSubject,
  string
> = {
  estudios: 'Información sobre estudios',
  cita: 'Información sobre citas',
  sucursal: 'Información sobre sucursales',
  otro: 'Otro motivo',
};

// ============================================================
// VALIDACIÓN DEL MEDIO DE CONTACTO
// ============================================================

const emailSchema = z.email();

export function isContactEmail(value: string): boolean {
  return emailSchema.safeParse(value.trim()).success;
}

export function isContactPhone(value: string): boolean {
  const phone = value.trim();

  if (!/^\+?[\d\s().-]+$/.test(phone)) {
    return false;
  }

  const digits = phone.replace(/\D/g, '');

  return digits.length >= 10 && digits.length <= 15;
}

// ============================================================
// VALIDACIÓN DEL FORMULARIO
// ============================================================

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'El nombre es demasiado corto.')
    .max(120, 'El nombre es demasiado largo.')
    .refine(
      (value) => !/[\r\n\u0000]/.test(value),
      'El nombre contiene caracteres inválidos.',
    ),

  contact: z
    .string()
    .trim()
    .min(1, 'El medio de contacto es obligatorio.')
    .max(150)
    .refine(
      (value) =>
        isContactEmail(value) || isContactPhone(value),
      'Proporciona un correo o teléfono válido.',
    ),

  subject: z.enum(CONTACT_SUBJECTS),

  message: z
    .string()
    .trim()
    .min(10, 'El mensaje es demasiado corto.')
    .max(3000, 'El mensaje es demasiado largo.'),

  locale: z
    .enum(['es', 'en'])
    .default('es'),

  // Campo invisible para detectar bots.
  website: z
    .string()
    .max(500)
    .optional()
    .default(''),
}).strict();

// ============================================================
// TIPOS
// ============================================================

export type ContactFormData = z.infer<
  typeof contactSchema
>;