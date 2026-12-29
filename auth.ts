
import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';

import { compare } from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { getDb } from '@/lib/db';
import { users } from '@/lib/db/schema';

import type { UserRole } from '@/lib/auth/guard';

import {
  checkAuthIpRateLimit,
  checkAuthAccountRateLimit,
} from '@/lib/auth/rate-limit';

/* ============================================================
   VALIDACIÓN DE CREDENCIALES
============================================================ */

const credentialsSchema = z.object({

  email: z.string()
    .trim()
    .toLowerCase()
    .email()
    .max(254),

  password: z.string()
    .min(1)
    .max(72)
    .refine(
      (value) =>
        new TextEncoder().encode(value).length <= 72,
    ),

});

/* ============================================================
   HASH DE RESPALDO
============================================================ */

const DUMMY_PASSWORD_HASH =
  '$2b$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW';

/* ============================================================
   CONFIGURACIÓN DE NEXTAUTH
============================================================ */

export const {
  handlers,
  auth,
  signIn,
  signOut,
} = NextAuth({

  /* SESIÓN */

  session: {
    strategy: 'jwt',
    maxAge: 8 * 60 * 60,
  },

  /* PROVEEDORES */

  providers: [

    Credentials({

      credentials: {

        email: {
          label: 'Correo',
          type: 'email',
        },

        password: {
          label: 'Contraseña',
          type: 'password',
        },

      },

      /* ======================================================
         AUTENTICACIÓN
      ====================================================== */

      async authorize(rawCredentials, request) {

        try {

          /* CONTROL DE SOLICITUDES POR IP */

          const ipRateLimit =
            await checkAuthIpRateLimit(
              request,
              'login',
            );

          if (!ipRateLimit.allowed) {
            return null;
          }

          /* VALIDAR CREDENCIALES */

          const parsed =
            credentialsSchema.safeParse(
              rawCredentials,
            );

          if (!parsed.success) {
            return null;
          }

          const {
            email,
            password,
          } = parsed.data;

          /* CONTROL DE INTENTOS POR CUENTA */

          const accountRateLimit =
            await checkAuthAccountRateLimit(
              'login',
              email,
            );

          if (!accountRateLimit.allowed) {
            return null;
          }

          /* BUSCAR USUARIO */

          const [user] = await getDb()
            .select({
              id: users.id,
              name: users.name,
              email: users.email,
              role: users.role,
              passwordHash: users.passwordHash,
              isActive: users.isActive,

              pendingEmailVerification:
                users.pendingEmailVerification,

              sessionVersion:
                users.sessionVersion,
            })
            .from(users)
            .where(eq(users.email, email))
            .limit(1);

          /* VALIDAR CONTRASEÑA */

          const passwordMatches = await compare(
            password,
            user?.passwordHash ??
              DUMMY_PASSWORD_HASH,
          );

          /* VALIDAR ESTADO DE LA CUENTA */

          if (
            !user ||
            !passwordMatches ||
            !user.isActive ||
            user.pendingEmailVerification
          ) {
            return null;
          }

          /* VALIDAR VERSIÓN DE SESIÓN */

          if (
            !Number.isSafeInteger(user.sessionVersion) ||
            user.sessionVersion < 1
          ) {
            return null;
          }

          /* AUTENTICACIÓN EXITOSA */

          return {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            sessionVersion: user.sessionVersion,
          };

        } catch {

          console.error(
            'Error durante la autenticación.',
          );

          return null;

        }

      },

    }),

  ],

  /* ============================================================
     CALLBACKS
  ============================================================ */

  callbacks: {

    /* GENERAR JWT */

    jwt({ token, user }) {

      if (user) {

        token.id = user.id;
        token.role = user.role;

        token.sessionVersion =
          user.sessionVersion;

      }

      return token;

    },

    /* CONSTRUIR SESIÓN */

session({ session, token }) {

  if (session.user) {

    session.user.id =
      token.id as string;

    session.user.role =
      token.role as UserRole;

    session.user.sessionVersion =
      typeof token.sessionVersion === 'number' &&
      Number.isSafeInteger(token.sessionVersion) &&
      token.sessionVersion >= 1
        ? token.sessionVersion
        : 0;

  }

  return session;

},
  },

});
