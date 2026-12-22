import { z } from 'zod';

const optionalText = (max: number) =>
  z.string().trim().max(max).nullish();

const price = z.coerce
  .number()
  .min(0)
  .max(9_999_999.99)
  .nullish();

// ==========================================
// SUCURSALES
// ==========================================

export const branchInputSchema = z.object({
  name: z.string().trim().min(2).max(120),

  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(140),

  address: z.string().trim().min(5).max(1000),

  phone: z.string().trim().min(7).max(30),

  whatsapp: optionalText(30),

  mapUrl: z.string().url().max(2000).nullish(),

  businessHours: optionalText(1000),

  isActive: z.boolean().optional(),
});

// ==========================================
// ESTUDIOS
// ==========================================

export const serviceInputSchema = z.object({
  name: z.string().trim().min(2).max(160),

  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(180),

  category: optionalText(100),

  description: optionalText(5000),

  preparation: optionalText(5000),

  price,

  isActive: z.boolean().optional(),
});

// ==========================================
// PAQUETES
// ==========================================

export const packageInputSchema = z.object({
  name: z.string().trim().min(2).max(160),

  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(180),

  description: optionalText(5000),

  preparation: optionalText(5000),

  price,

  isActive: z.boolean().optional(),

  serviceIds: z
    .array(z.string().uuid())
    .max(100)
    .default([]),
});

// ==========================================
// CREACIÓN DE CITAS
// ==========================================

export const appointmentInputSchema = z
  .object({
    patientName: z.string().trim().min(2).max(160),

    phone: z.string().trim().min(7).max(30),

    email: z
      .string()
      .trim()
      .toLowerCase()
      .email()
      .max(254)
      .nullish(),

    type: z.enum(['branch', 'home']),

    branchId: z.string().uuid().nullish(),

    address: optionalText(1000),

    locationUrl: z
      .union([
        z.url().max(2000),
        z.literal(''),
      ])
      .nullish()
      .transform((value) => value || null),

    requestedDate: z.iso.date(),

    requestedTime: z
      .string()
      .regex(
        /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/,
      ),

    studies: optionalText(5000),

    notes: optionalText(5000),

    birthDate: z.iso.date(),

    serviceIds: z
      .array(z.string().uuid())
      .max(100)
      .default([]),

    packageIds: z
      .array(z.string().uuid())
      .max(100)
      .default([]),
  })
  .superRefine((value, ctx) => {
    if (
      value.type === 'branch' &&
      !value.branchId
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['branchId'],
        message: 'Selecciona una sucursal.',
      });
    }

    if (
      value.type === 'home' &&
      !value.address
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['address'],
        message: 'La dirección es obligatoria.',
      });
    }
  });

// ==========================================
// ACTUALIZACIÓN DE CITAS
// ==========================================

export const appointmentUpdateSchema = z.object({
  status: z.enum([
    'pending',
    'confirmed',
    'cancelled',
    'completed',
  ]),

  note: optionalText(2000),
});

// ==========================================
// CONTRASEÑAS ADMINISTRATIVAS
// ==========================================

const adminPasswordSchema = z
  .string()
  .min(
    12,
    'La contraseña debe tener al menos 12 caracteres.',
  )
  .max(
    72,
    'La contraseña no puede superar los 72 caracteres.',
  )
  .refine(
    (password) =>
      new TextEncoder().encode(password).length <= 72,
    {
      message:
        'La contraseña no puede superar los 72 bytes.',
    },
  );

// ==========================================
// CREACIÓN DE ADMINISTRADORES
// ==========================================

export const userCreateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2)
      .max(160),

    email: z
      .string()
      .trim()
      .toLowerCase()
      .email()
      .max(254),

    password: adminPasswordSchema,

    role: z.literal('admin').default('admin'),

    isActive: z.boolean().optional(),
  })
  .strict();

// ==========================================
// ACTUALIZACIÓN DE ADMINISTRADORES
// ==========================================

export const userUpdateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2)
      .max(160)
      .optional(),

    email: z
      .string()
      .trim()
      .toLowerCase()
      .email()
      .max(254)
      .optional(),

    password: adminPasswordSchema.optional(),

    isActive: z.boolean().optional(),
  })
  .strict();