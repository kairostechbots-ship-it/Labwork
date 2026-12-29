import {
  boolean,
  check,
  date,
  index,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
   doublePrecision,
   integer
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const appointmentTypeEnum = pgEnum('appointment_type', [
  'branch',
  'home',
]);

export const appointmentStatusEnum = pgEnum('appointment_status', [
  'pending',
  'confirmed',
  'cancelled',
  'completed',
]);

export const userRoleEnum = pgEnum('user_role', [
  'admin',
  'receptionist',
  'editor',
    'patient',

]);

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    name: varchar('name', {
      length: 160,
    }).notNull(),

    email: varchar('email', {
      length: 254,
    }).notNull(),

    passwordHash: text('password_hash').notNull(),

    role: userRoleEnum('role')
      .default('receptionist')
      .notNull(),

    isActive: boolean('is_active')
      .default(true)
      .notNull(),

    birthDate: date('birth_date'),

    emailVerifiedAt: timestamp('email_verified_at', {
      withTimezone: true,
    }),

    pendingEmailVerification: boolean(
      'pending_email_verification',
    )
      .default(false)
      .notNull(),

    sessionVersion: integer('session_version')
      .default(1)
      .notNull(),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp('updated_at', {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('users_email_unique').on(table.email),
  ],
);

export const emailVerificationTokens = pgTable(
  'email_verification_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, {
        onDelete: 'cascade',
      }),

    email: varchar('email', {
      length: 254,
    }).notNull(),

    tokenHash: varchar('token_hash', {
      length: 64,
    }).notNull(),

    expiresAt: timestamp('expires_at', {
      withTimezone: true,
    }).notNull(),

    usedAt: timestamp('used_at', {
      withTimezone: true,
    }),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('email_verification_token_hash_unique')
      .on(table.tokenHash),

    index('email_verification_user_id_idx')
      .on(table.userId),

    index('email_verification_expires_at_idx')
      .on(table.expiresAt),
  ],
);

export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: uuid('id')
      .defaultRandom()
      .primaryKey(),

    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, {
        onDelete: 'cascade',
      }),

    email: varchar('email', {
      length: 254,
    }).notNull(),

    tokenHash: varchar('token_hash', {
      length: 64,
    }).notNull(),

    sessionVersion: integer('session_version')
      .notNull(),

    expiresAt: timestamp('expires_at', {
      withTimezone: true,
    }).notNull(),

    usedAt: timestamp('used_at', {
      withTimezone: true,
    }),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('password_reset_token_hash_unique')
      .on(table.tokenHash),

    index('password_reset_user_id_idx')
      .on(table.userId),

    index('password_reset_expires_at_idx')
      .on(table.expiresAt),
  ],
);


export const authRateLimits = pgTable(
  'auth_rate_limits',
  {
    key: varchar('key', {
      length: 160,
    }).primaryKey(),

    attempts: integer('attempts')
      .default(0)
      .notNull(),

    windowStartedAt: timestamp('window_started_at', {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

    lastAttemptAt: timestamp('last_attempt_at', {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),

    expiresAt: timestamp('expires_at', {
      withTimezone: true,
    }).notNull(),
  },
  (table) => [
    index('auth_rate_limits_expires_at_idx')
      .on(table.expiresAt),
  ],
);

export const branches = pgTable(
  'branches',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 120 }).notNull(),
    slug: varchar('slug', { length: 140 }).notNull(),
    address: text('address').notNull(),
    phone: varchar('phone', { length: 30 }).notNull(),
    whatsapp: varchar('whatsapp', { length: 30 }),
    mapUrl: text('map_url'),

    // Coordenadas para mostrar la sucursal en el mapa
    latitude: doublePrecision('latitude'),
    longitude: doublePrecision('longitude'),

    businessHours: text('business_hours'),
    isActive: boolean('is_active').default(true).notNull(),

    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('branches_slug_unique').on(table.slug),
  ],
);

export const userBranches = pgTable(
  'user_branches',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, {
        onDelete: 'cascade',
      }),

    branchId: uuid('branch_id')
      .notNull()
      .references(() => branches.id, {
        onDelete: 'cascade',
      }),

    createdAt: timestamp('created_at', {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.userId, table.branchId],
    }),

    index('user_branches_branch_id_idx').on(
      table.branchId,
    ),
  ],
);

export const googleCalendarConnections = pgTable('google_calendar_connections', {
  id: varchar('id', { length: 32 }).primaryKey(),
  googleEmail: varchar('google_email', { length: 254 }).notNull(),
  encryptedRefreshToken: text('encrypted_refresh_token').notNull(),
  scopes: text('scopes').notNull(),
  connectedByUserId: uuid('connected_by_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const googleCalendarMappings = pgTable(
  'google_calendar_mappings',
  {
    key: varchar('key', { length: 200 }).primaryKey(),
    branchId: uuid('branch_id').references(() => branches.id, {
      onDelete: 'cascade',
    }),
    calendarId: text('calendar_id').notNull(),
    calendarName: varchar('calendar_name', { length: 255 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('google_calendar_mappings_branch_unique').on(table.branchId),
    uniqueIndex('google_calendar_mappings_calendar_unique').on(table.calendarId),
  ],
);

export const services = pgTable(
  'services',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 160 }).notNull(),
    slug: varchar('slug', { length: 180 }).notNull(),
    category: varchar('category', { length: 100 }),
    description: text('description'),
    preparation: text('preparation'),
    price: numeric('price', { precision: 10, scale: 2 }),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex('services_slug_unique').on(table.slug)],
);

export const packages = pgTable(
  'packages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 160 }).notNull(),
    slug: varchar('slug', { length: 180 }).notNull(),
    description: text('description'),
    preparation: text('preparation'),
    price: numeric('price', { precision: 10, scale: 2 }),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex('packages_slug_unique').on(table.slug)],
);

export const packageServices = pgTable(
  'package_services',
  {
    packageId: uuid('package_id')
      .notNull()
      .references(() => packages.id, { onDelete: 'cascade' }),
    serviceId: uuid('service_id')
      .notNull()
      .references(() => services.id, { onDelete: 'restrict' }),
  },
  (table) => [primaryKey({ columns: [table.packageId, table.serviceId] })],
);

export const appointments = pgTable('appointments', {
  
  id: uuid('id').defaultRandom().primaryKey(),
 userId: uuid('user_id').references(() => users.id, {
  onDelete: 'restrict',
}),
locationUrl: text('location_url'),
  folio: varchar('folio', { length: 32 })
  .default(sql`generate_appointment_folio_value()`)
  .notNull(),
  patientName: varchar('patient_name', { length: 160 }).notNull(),
birthDate: date('birth_date').notNull(),
  phone: varchar('phone', { length: 30 }).notNull(),
  email: varchar('email', { length: 254 }),
  type: appointmentTypeEnum('type').notNull(),
  branchId: uuid('branch_id').references(() => branches.id, {
    onDelete: 'restrict',
  }),
  address: text('address'),
  requestedDate: date('requested_date').notNull(),
  requestedTime: time('requested_time').notNull(),
  studies: text('studies'),
  notes: text('notes'),
  status: appointmentStatusEnum('status').default('pending').notNull(),
  googleCalendarEventId: varchar('google_calendar_event_id', { length: 255 }),
  googleCalendarId: text('google_calendar_id'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
    
}, (table) => [
  index('appointments_status_idx').on(table.status),
  index('appointments_requested_date_idx').on(table.requestedDate),
  index('appointments_branch_id_idx').on(table.branchId),
  uniqueIndex('appointments_folio_unique').on(table.folio),
  index('appointments_user_id_idx').on(table.userId),
  
]);



export const labResultStatusEnum = pgEnum('lab_result_status', [
  'uploading',
  'draft',
  'published',
  'revoked',
]);

export const labResults = pgTable(
  'lab_results',
  {
    id: uuid('id').primaryKey(),
    branchId: uuid('branch_id').notNull().references(() => branches.id, { onDelete: 'restrict' }),
    patientId: uuid('patient_id').references(() => users.id, { onDelete: 'restrict' }),
    appointmentId: uuid('appointment_id').references(() => appointments.id, { onDelete: 'set null' }),
    title: varchar('title', { length: 160 }).notNull(),
    externalFolio: varchar('external_folio', { length: 80 }).notNull(),
    resultDate: date('result_date').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    uploadFingerprint: varchar('upload_fingerprint', { length: 64 }).notNull(),
    status: labResultStatusEnum('status').default('uploading').notNull(),
    version: integer('version').default(1).notNull(),
    uploadedBy: uuid('uploaded_by').references(() => users.id, { onDelete: 'set null' }),
    publishedBy: uuid('published_by').references(() => users.id, { onDelete: 'set null' }),
    revokedBy: uuid('revoked_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    revocationReason: varchar('revocation_reason', { length: 300 }),
  },
  (table) => [
    index('lab_results_branch_created_idx').on(table.branchId, table.createdAt, table.id),
    index('lab_results_patient_published_idx').on(table.patientId, table.publishedAt, table.id)
      .where(sql`${table.status} = 'published'`),
    check('lab_results_published_patient_check', sql`${table.status} <> 'published' OR ${table.patientId} IS NOT NULL`),
  ],
);

export const appointmentServices = pgTable(
  'appointment_services',
  {
    appointmentId: uuid('appointment_id').notNull().references(() => appointments.id, { onDelete: 'cascade' }),
    serviceId: uuid('service_id').notNull().references(() => services.id, { onDelete: 'restrict' }),
  },
  (table) => [
    primaryKey({ columns: [table.appointmentId, table.serviceId] }),
    index('appointment_services_service_id_idx').on(table.serviceId),
  ],
);

export const appointmentPackages = pgTable(
  'appointment_packages',
  {
    appointmentId: uuid('appointment_id').notNull().references(() => appointments.id, { onDelete: 'cascade' }),
    packageId: uuid('package_id').notNull().references(() => packages.id, { onDelete: 'restrict' }),
  },
  (table) => [
    primaryKey({ columns: [table.appointmentId, table.packageId] }),
    index('appointment_packages_package_id_idx').on(table.packageId),
  ],
);

export const appointmentStatusHistory = pgTable('appointment_status_history', {
  id: uuid('id').defaultRandom().primaryKey(),
  appointmentId: uuid('appointment_id').notNull().references(() => appointments.id, { onDelete: 'cascade' }),
  previousStatus: appointmentStatusEnum('previous_status'),
  newStatus: appointmentStatusEnum('new_status').notNull(),
  changedByUserId: uuid('changed_by_user_id').references(() => users.id, { onDelete: 'set null' }),
  note: text('note'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index('appointment_status_history_appointment_id_idx').on(table.appointmentId)]);

export const branchScheduleSettings = pgTable(
  'branch_schedule_settings',
  {
    branchId: uuid('branch_id')
      .primaryKey()
      .references(() => branches.id, {
        onDelete: 'cascade',
      }),

    weekdayOpen: time('weekday_open').notNull(),
    weekdayClose: time('weekday_close').notNull(),

    saturdayOpen: time('saturday_open').notNull(),
    saturdayClose: time('saturday_close').notNull(),

    
slotMinutes: integer('slot_minutes').notNull(),

capacity: integer('capacity').notNull(),

    allowSameDay: boolean('allow_same_day')
      .default(true)
      .notNull(),

    isActive: boolean('is_active')
      .default(true)
      .notNull(),

    updatedAt: timestamp('updated_at', {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
);
// Agregar después de branchScheduleSettings en lib/db/schema.ts
export const branchHomeScheduleSettings = pgTable(
  'branch_home_schedule_settings',
  {
    branchId: uuid('branch_id')
      .primaryKey()
      .references(() => branches.id, { onDelete: 'cascade' }),

    weekdayOpen: time('weekday_open').notNull(),
    weekdayClose: time('weekday_close').notNull(),
    saturdayOpen: time('saturday_open').notNull(),
    saturdayClose: time('saturday_close').notNull(),

    slotMinutes: integer('slot_minutes').default(60).notNull(),
    capacity: integer('capacity').default(1).notNull(),
    minimumAdvanceDays: integer('minimum_advance_days').default(1).notNull(),
    requiresConfirmation: boolean('requires_confirmation').default(true).notNull(),
    isActive: boolean('is_active').default(false).notNull(),

    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
);
