
import type { DefaultSession } from 'next-auth';
import type { userRoleEnum } from '@/lib/db/schema';

type UserRole = (typeof userRoleEnum.enumValues)[number];

declare module 'next-auth' {

  interface User {
    role: UserRole;
    sessionVersion: number;
  }

  interface Session {
    user: DefaultSession['user'] & {
      id: string;
      role: UserRole;
      sessionVersion?: number;
    };
  }

}

declare module 'next-auth/jwt' {

  interface JWT {
    id: string;
    role: UserRole;
    sessionVersion?: number;
  }

}
