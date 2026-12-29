import { hash } from 'bcryptjs';
import { asc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import { handleApiError } from '@/lib/api';
import { requireUser } from '@/lib/auth/guard';
import { getDb } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { userCreateSchema } from '@/lib/validators';

export async function GET() {
  try {
    const access = await requireUser(['admin']);

    if ('response' in access) {
      return access.response;
    }

    const data = await getDb()
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(eq(users.role, 'admin'))
      .orderBy(asc(users.name));

    return NextResponse.json(
      { data },
      {
        headers: {
          'Cache-Control': 'private, no-store',
        },
      },
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const access = await requireUser(['admin']);

    if ('response' in access) {
      return access.response;
    }

    const input = userCreateSchema.parse(
      await request.json(),
    );

    const passwordHash = await hash(
      input.password,
      12,
    );

    const [data] = await getDb()
      .insert(users)
      .values({
        name: input.name,
        email: input.email,
        passwordHash,
        role: 'admin',
        isActive: input.isActive ?? true,
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        isActive: users.isActive,
      });

    return NextResponse.json(
      { data },
      {
        status: 201,
        headers: {
          'Cache-Control': 'private, no-store',
        },
      },
    );
  } catch (error) {
    return handleApiError(error);
  }
}