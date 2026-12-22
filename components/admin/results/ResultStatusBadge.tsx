import {
  Clock3,
  FileText,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

import {
  RESULT_STATUS_LABELS,
  type ResultStatus,
} from '@/lib/results/client/types';

interface Props {
  status: ResultStatus;
}

const statusConfig = {
  uploading: {
    icon: Clock3,
    className: 'bg-slate-100 text-slate-600',
  },
  draft: {
    icon: FileText,
    className: 'bg-amber-50 text-amber-700',
  },
  published: {
    icon: CheckCircle2,
    className: 'bg-green-50 text-green-700',
  },
  revoked: {
    icon: XCircle,
    className: 'bg-red-50 text-red-700',
  },
};

export default function ResultStatusBadge({
  status,
}: Props) {
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${config.className}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {RESULT_STATUS_LABELS[status]}
    </span>
  );
}