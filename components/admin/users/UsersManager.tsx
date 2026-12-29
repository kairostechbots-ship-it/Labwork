'use client';

import { useEffect, useMemo, useState } from 'react';

import {
  Users,
  UserPlus,
  ShieldCheck,
  UserCheck,
  UserX,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react';

import { getAdminUsers } from '@/lib/users/client/api';

import {
  USERS_PAGE_SIZE,
  type StaffUser,
  type UserFilters,
  type UserMutationResponse,
} from '@/lib/users/client/types';

import UsersFilters from './UsersFilters';
import UsersTable from './UsersTable';
import UserCreateDialog from './UserCreateDialog';
import UserEditDialog from './UserEditDialog';

interface Props {
  currentUserId: string;
}

type DialogState =
  | { type: 'create' }
  | { type: 'edit'; user: StaffUser }
  | null;

export default function UsersManager({
  currentUserId,
}: Props) {
  // Datos
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [filters, setFilters] = useState<UserFilters>({});
  const [page, setPage] = useState(1);

  // Estados
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  // Formularios
  const [dialog, setDialog] =
    useState<DialogState>(null);

  // ==========================================
  // CONSULTAR ADMINISTRADORES
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadUsers() {
      setLoading(true);
      setError('');

      try {
        const data = await getAdminUsers(
          controller.signal,
        );

        if (controller.signal.aborted) return;

        setUsers(
          data.filter((user) => user.role === 'admin'),
        );
      } catch (err) {
        if (controller.signal.aborted) return;

        setUsers([]);

        setError(
          err instanceof Error
            ? err.message
            : 'No fue posible consultar los administradores.',
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadUsers();

    return () => controller.abort();
  }, [refreshKey]);

  // ==========================================
  // MENSAJES DE CONFIRMACIÓN
  // ==========================================

  useEffect(() => {
    if (!success) return;

    const timeout = window.setTimeout(() => {
      setSuccess('');
    }, 6000);

    return () => window.clearTimeout(timeout);
  }, [success]);

  // ==========================================
  // MÉTRICAS
  // ==========================================

  const metrics = useMemo(() => {
    return {
      total: users.length,

      active: users.filter(
        (user) => user.isActive,
      ).length,

      inactive: users.filter(
        (user) => !user.isActive,
      ).length,
    };
  }, [users]);

  const metricCards = [
    {
      label: 'Administradores registrados',
      value: metrics.total,
      icon: ShieldCheck,
      iconClass: 'bg-blue-50 text-[#0b376d]',
    },
    {
      label: 'Usuarios activos',
      value: metrics.active,
      icon: UserCheck,
      iconClass: 'bg-green-50 text-green-600',
    },
    {
      label: 'Usuarios inactivos',
      value: metrics.inactive,
      icon: UserX,
      iconClass: 'bg-slate-100 text-slate-600',
    },
  ];

  // ==========================================
  // FILTROS
  // ==========================================

  const filteredUsers = useMemo(() => {
    const search =
      filters.search?.trim().toLowerCase() ?? '';

    return users.filter((user) => {
      const matchesSearch =
        !search ||
        user.name.toLowerCase().includes(search) ||
        user.email.toLowerCase().includes(search);

      const matchesStatus =
        !filters.status ||
        (
          filters.status === 'active'
            ? user.isActive
            : !user.isActive
        );

      return matchesSearch && matchesStatus;
    });
  }, [users, filters]);

  // ==========================================
  // PAGINACIÓN
  // ==========================================

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredUsers.length / USERS_PAGE_SIZE,
    ),
  );

  const currentPage = Math.min(page, totalPages);

  const paginatedUsers = useMemo(() => {
    const start =
      (currentPage - 1) * USERS_PAGE_SIZE;

    return filteredUsers.slice(
      start,
      start + USERS_PAGE_SIZE,
    );
  }, [filteredUsers, currentPage]);

  // ==========================================
  // ACCIONES
  // ==========================================

  function handleSearch(newFilters: UserFilters) {
    setFilters(newFilters);
    setPage(1);
  }

  function handlePageChange(newPage: number) {
    if (
      loading ||
      newPage < 1 ||
      newPage > totalPages
    ) {
      return;
    }

    setPage(newPage);
  }

  function handleRefresh() {
    if (loading) return;

    setLoading(true);
    setRefreshKey((previous) => previous + 1);
  }

  function handleCreate() {
    setSuccess('');
    setDialog({ type: 'create' });
  }

  function handleEdit(user: StaffUser) {
    setSuccess('');

    setDialog({
      type: 'edit',
      user,
    });
  }

  function handleCloseDialog() {
    setDialog(null);
  }

  function handleCreateSuccess(
    user: UserMutationResponse,
  ) {
    setDialog(null);

    setSuccess(
      `El administrador ${user.name} se creó correctamente.`,
    );

    setPage(1);
    setLoading(true);
    setRefreshKey((previous) => previous + 1);
  }

  function handleEditSuccess(
    user: UserMutationResponse,
  ) {
    setDialog(null);

    setSuccess(
      `Los datos de ${user.name} se actualizaron correctamente.`,
    );

    setLoading(true);
    setRefreshKey((previous) => previous + 1);
  }

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <div className="space-y-6">

      {/* ENCABEZADO */}

      <header className="flex flex-wrap items-center justify-between gap-4">

        <div className="flex items-center gap-4">

          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#eef4fb] text-[#0b376d]">

            <Users className="h-7 w-7" />

          </div>

          <div>

            <h1 className="text-2xl font-bold text-[#0b376d]">
              Usuarios y accesos
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Administra las cuentas administrativas de LabWork.
            </p>

          </div>

        </div>

        {/* ACCIONES PRINCIPALES */}

        <div className="flex flex-wrap items-center gap-3">

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >

            <RefreshCw
              className={`h-4 w-4 ${
                loading ? 'animate-spin' : ''
              }`}
            />

            Actualizar

          </button>

          <button
            type="button"
            onClick={handleCreate}
            disabled={loading || Boolean(error)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0b376d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092c57] disabled:opacity-50"
          >

            <UserPlus className="h-4 w-4" />

            Nuevo administrador

          </button>

        </div>

      </header>

      {/* MENSAJE DE ÉXITO */}

      {success && (

        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"
        >

          <CheckCircle2 className="h-5 w-5 shrink-0" />

          <p className="flex-1">
            {success}
          </p>

          <button
            type="button"
            onClick={() => setSuccess('')}
            aria-label="Cerrar notificación"
            className="rounded-lg p-1 hover:bg-green-100"
          >

            <X className="h-4 w-4" />

          </button>

        </div>

      )}

      {/* MÉTRICAS */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

        {metricCards.map((metric) => {

          const Icon = metric.icon;

          return (

            <article
              key={metric.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >

              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${metric.iconClass}`}
              >

                <Icon className="h-5 w-5" />

              </div>

              <p className="mt-4 text-sm font-medium text-slate-500">
                {metric.label}
              </p>

              <p className="mt-1 text-3xl font-bold text-[#0b376d]">
                {loading || error ? '—' : metric.value}
              </p>

            </article>

          );

        })}

      </section>

      {/* FILTROS */}

      <UsersFilters
        loading={loading}
        onSearch={handleSearch}
      />

      {/* ERROR DE CONSULTA */}

      {error ? (

        <section
          role="alert"
          className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-red-200 bg-white p-10 text-center"
        >

          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">

            <AlertCircle className="h-7 w-7" />

          </div>

          <div>

            <h2 className="font-semibold text-slate-800">
              No fue posible consultar los administradores
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {error}
            </p>

          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0b376d] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >

            <RefreshCw className="h-4 w-4" />

            Reintentar

          </button>

        </section>

      ) : (

        /* TABLA DE ADMINISTRADORES */

        <UsersTable
          users={paginatedUsers}
          loading={loading}
          currentUserId={currentUserId}
          page={currentPage}
          pageSize={USERS_PAGE_SIZE}
          total={filteredUsers.length}
          onPageChange={handlePageChange}
          onEdit={handleEdit}
        />

      )}

      {/* CREAR ADMINISTRADOR */}

      {dialog?.type === 'create' && (

        <UserCreateDialog
          onClose={handleCloseDialog}
          onSuccess={handleCreateSuccess}
        />

      )}

      {/* EDITAR ADMINISTRADOR */}

      {dialog?.type === 'edit' && (

        <UserEditDialog
          key={dialog.user.id}
          user={dialog.user}
          currentUserId={currentUserId}
          onClose={handleCloseDialog}
          onSuccess={handleEditSuccess}
        />

      )}

    </div>
  );
}