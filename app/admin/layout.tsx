import type { Metadata } from 'next';

import { requirePageUser } from '@/lib/auth/guard';
import AdminShell from '@/components/admin/AdminShell';

export const metadata: Metadata = {
  title: 'Administración',

  robots: {
    index: false,
    follow: false,

    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await requirePageUser(['admin']);

  return (
    <AdminShell
      userName={user.name}
      userEmail={user.email}
    >
      {children}
    </AdminShell>
  );
}