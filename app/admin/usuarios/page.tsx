import type { Metadata } from 'next';

import { requirePageUser } from '@/lib/auth/guard';

import UsersManager from '@/components/admin/users/UsersManager';

export const metadata: Metadata = {
  title: 'Usuarios y accesos | Lab-Work',
  description: 'Administración de usuarios y accesos.',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminUsersPage() {

  const user = await requirePageUser(['admin']);

  return (
    <UsersManager currentUserId={user.id} />
  );

}