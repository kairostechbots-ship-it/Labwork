import {
  ShieldCheck,
  UserRound,
  PencilLine,
  HeartPulse,
} from 'lucide-react';

import {
  USER_ROLE_LABELS,
  type UserRole,
} from '@/lib/users/client/types';

interface Props {
  role: UserRole;
}

const ROLE_CONFIG = {
  admin: {
    icon: ShieldCheck,
    className:
      'border-blue-200 bg-blue-50 text-blue-700',
  },
  receptionist: {
    icon: UserRound,
    className:
      'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  editor: {
    icon: PencilLine,
    className:
      'border-violet-200 bg-violet-50 text-violet-700',
  },
  patient: {
    icon: HeartPulse,
    className:
      'border-slate-200 bg-slate-50 text-slate-600',
  },
};

export default function UserRoleBadge({
  role,
}: Props) {
  const config = ROLE_CONFIG[role];
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${config.className}`}
    >
      <Icon className="h-3.5 w-3.5" />

      {USER_ROLE_LABELS[role]}
    </span>
  );
}