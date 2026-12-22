'use client';

import { useEffect, useRef, useState } from 'react';

import {
  X,
  FileText,
  Eye,
  Download,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  UserRound,
  RefreshCw,
  Ban,
  CalendarDays,
  Building2,
  Hash,
  Clock3,
  Save,
  Info,
} from 'lucide-react';

import {
  getAdminResult,
  getAdminResultFileUrl,
  linkResultPatient,
  publishResult,
  revokeResult,
  ResultsApiError,
} from '@/lib/results/client/api';

import type {
  AdminResultDetail,
  ResultBranch,
  ResultPatient,
} from '@/lib/results/client/types';

import PatientLookup from './PatientLookup';
import ResultStatusBadge from './ResultStatusBadge';

interface Props {
  resultId: string;
  branches: ResultBranch[];
  onClose: () => void;
  onUpdated: () => void;
}

function formatDate(value: string | null) {
  if (!value) return '—';

  const date = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? `${value}T12:00:00Z`
      : value,
  );

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function formatDateTime(value: string | null) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function formatFileSize(bytes: number) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
  }

  return `${(bytes / 1024).toFixed(1)} KiB`;
}

const primaryButton =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-[#0b376d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092c57] disabled:cursor-not-allowed disabled:opacity-50';

const secondaryButton =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50';

export default function ResultDetailDialog({
  resultId,
  branches,
  onClose,
  onUpdated,
}: Props) {
  const [result, setResult] =
    useState<AdminResultDetail | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  // Vinculación
  const [editingPatient, setEditingPatient] =
    useState(false);

  const [selectedPatient, setSelectedPatient] =
    useState<ResultPatient | null>(null);

  // Publicación
  const [reviewConfirmed, setReviewConfirmed] =
    useState(false);

  // Revocación
  const [showRevoke, setShowRevoke] = useState(false);
  const [revocationReason, setRevocationReason] =
    useState('');

  const savingRef = useRef(false);

  // ==========================================
  // CONSULTAR DETALLE
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadResult() {
      setLoading(true);

      setResult(null);
      setReviewConfirmed(false);
      setEditingPatient(false);
      setShowRevoke(false);
      setRevocationReason('');

      try {
        const data = await getAdminResult(
          resultId,
          controller.signal,
        );

        if (controller.signal.aborted) return;

        setResult(data);
        setSelectedPatient(data.patient);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : 'No fue posible consultar el resultado.',
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadResult();

    return () => controller.abort();
  }, [resultId, refreshKey]);

  // ==========================================
  // ESTADOS Y PERMISOS
  // ==========================================

  const isDraft = result?.status === 'draft';
  const isPublished = result?.status === 'published';
  const isRevoked = result?.status === 'revoked';
  const isUploading = result?.status === 'uploading';

  const canViewFile = isDraft || isPublished;

  const canPublish =
    isDraft &&
    Boolean(result?.patientId) &&
    Boolean(result?.patient?.isActive) &&
    !editingPatient &&
    !showRevoke &&
    reviewConfirmed &&
    !saving &&
    !loading;

  const branchName =
    branches.find(
      (branch) => branch.id === result?.branchId,
    )?.name ?? 'Sucursal no disponible';

  // ==========================================
  // ACTUALIZAR INFORMACIÓN
  // ==========================================

  function handleRefresh() {
    if (savingRef.current) return;

    setSuccess('');
    setReviewConfirmed(false);
    setRefreshKey((previous) => previous + 1);
  }

  function handleClose() {
    if (savingRef.current) return;

    onClose();
  }

  async function executeAction(
    action: () => Promise<unknown>,
    successMessage: string,
  ) {
    if (savingRef.current || loading || !result) {
      return;
    }

    savingRef.current = true;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await action();

      setSuccess(successMessage);
    } catch (err) {
      const conflict =
        err instanceof ResultsApiError &&
        err.status === 409;

      setSuccess('');

      setError(
        conflict
          ? 'El resultado fue modificado o su estado cambió. Consulta nuevamente la información.'
          : err instanceof Error
            ? err.message
            : 'No fue posible confirmar la operación.',
      );
    } finally {
      // Consultar nuevamente incluso si la respuesta
      // de la operación fue incierta.
      setResult(null);
      setReviewConfirmed(false);
      setEditingPatient(false);
      setShowRevoke(false);
      setRevocationReason('');
      setLoading(true);

      savingRef.current = false;
      setSaving(false);

      setRefreshKey((previous) => previous + 1);
      onUpdated();
    }
  }

  // ==========================================
  // VINCULAR PACIENTE
  // ==========================================

  function handleEditPatient() {
    if (!isDraft || saving) return;

    setSelectedPatient(result?.patient ?? null);
    setEditingPatient(true);
    setReviewConfirmed(false);
    setShowRevoke(false);
    setSuccess('');
    setError('');
  }

  function handleCancelPatient() {
    setSelectedPatient(result?.patient ?? null);
    setEditingPatient(false);
    setReviewConfirmed(false);
  }

  async function handleSavePatient() {
    if (!result || !isDraft || !editingPatient) {
      return;
    }

    const patientId = selectedPatient?.id ?? null;

    // Conservar la cita únicamente si no cambia
    // el paciente vinculado.
    const appointmentId =
      patientId && patientId === result.patientId
        ? result.appointmentId
        : null;

    if (
      result.appointmentId &&
      patientId !== result.patientId
    ) {
      const confirmed = window.confirm(
        'Al cambiar o quitar el paciente también se ' +
        'desvinculará la cita asociada. ¿Deseas continuar?',
      );

      if (!confirmed) return;
    }

    await executeAction(
      () =>
        linkResultPatient(
          result.id,
          result.version,
          patientId,
          appointmentId,
        ),
      patientId
        ? 'Paciente vinculado correctamente.'
        : 'Paciente desvinculado correctamente.',
    );
  }

  // ==========================================
  // PUBLICAR RESULTADO
  // ==========================================

  async function handlePublish() {
    if (!result || !canPublish) return;

    const confirmed = window.confirm(
      `¿Deseas publicar el resultado ${result.externalFolio} ` +
      `para ${result.patient?.name}? ` +
      'El paciente podrá consultar y descargar el documento.',
    );

    if (!confirmed) return;

    await executeAction(
      () => publishResult(result.id, result.version),
      'El resultado se publicó correctamente.',
    );
  }

  // ==========================================
  // REVOCAR RESULTADO
  // ==========================================

  async function handleRevoke() {
    if (
      !result ||
      isRevoked ||
      !showRevoke ||
      !revocationReason.trim() ||
      saving
    ) {
      return;
    }

    const confirmed = window.confirm(
      'La revocación es irreversible. ' +
      'El documento dejará de estar disponible para consulta. ' +
      'Las copias descargadas anteriormente no se eliminarán. ' +
      '¿Confirmas la revocación?',
    );

    if (!confirmed) return;

    await executeAction(
      () =>
        revokeResult(
          result.id,
          result.version,
          revocationReason.trim(),
        ),
      'El resultado se revocó correctamente.',
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-sm">

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-detail-title"
        className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl"
      >

        {/* ENCABEZADO */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">

          <div className="flex items-center gap-3">

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0b376d]/10">
              <FileText className="h-6 w-6 text-[#0b376d]" />
            </div>

            <div>
              <h2
                id="result-detail-title"
                className="text-xl font-bold text-[#0b376d]"
              >
                Detalle del resultado
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {result?.externalFolio ??
                  'Información del documento clínico'}
              </p>
            </div>

          </div>

          <div className="flex items-center gap-1">

            <button
              type="button"
              aria-label="Actualizar detalle"
              title="Actualizar detalle"
              disabled={loading || saving}
              onClick={handleRefresh}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-40"
            >
              <RefreshCw
                className={`h-5 w-5 ${
                  loading ? 'animate-spin' : ''
                }`}
              />
            </button>

            <button
              type="button"
              aria-label="Cerrar detalle"
              disabled={saving}
              onClick={handleClose}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-40"
            >
              <X className="h-5 w-5" />
            </button>

          </div>

        </header>

        {/* CONTENIDO */}
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">

          {/* CARGANDO */}
          {loading && (
            <div
              role="status"
              className="flex flex-col items-center justify-center gap-3 py-20"
            >
              <Loader2 className="h-8 w-8 animate-spin text-[#0b376d]" />

              <p className="text-sm text-slate-500">
                Consultando resultado...
              </p>
            </div>
          )}

          {/* ERROR */}
          {error && !loading && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />

              <div>
                <p className="text-sm font-semibold text-red-700">
                  No se pudo completar la operación
                </p>

                <p className="mt-1 text-sm text-red-600">
                  {error}
                </p>

                {!result && (
                  <button
                    type="button"
                    onClick={handleRefresh}
                    className="mt-3 text-sm font-semibold text-red-700 underline"
                  >
                    Intentar nuevamente
                  </button>
                )}
              </div>
            </div>
          )}

          {/* MENSAJE DE ÉXITO */}
          {success && !loading && (
            <div
              role="status"
              className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
            >
              <CheckCircle2 className="h-5 w-5 shrink-0" />

              {success}
            </div>
          )}

          {!loading && result && (
            <>

              {/* INFORMACIÓN GENERAL */}
              <section className="space-y-4">

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-semibold text-[#0b376d]">
                    Información general
                  </h3>

                  <ResultStatusBadge status={result.status} />
                </div>

                <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">

                  <div className="space-y-1 sm:col-span-2">
                    <p className="text-xs text-slate-500">
                      Título del resultado
                    </p>

                    <p className="font-semibold text-slate-800">
                      {result.title}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <p className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Hash className="h-3.5 w-3.5" />
                      Folio externo
                    </p>

                    <p className="break-all text-sm font-medium text-slate-800">
                      {result.externalFolio}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <p className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Building2 className="h-3.5 w-3.5" />
                      Sucursal
                    </p>

                    <p className="text-sm font-medium text-slate-800">
                      {branchName}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <p className="flex items-center gap-1.5 text-xs text-slate-500">
                      <CalendarDays className="h-3.5 w-3.5" />
                      Fecha del resultado
                    </p>

                    <p className="text-sm font-medium text-slate-800">
                      {formatDate(result.resultDate)}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <p className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Clock3 className="h-3.5 w-3.5" />
                      Fecha de registro
                    </p>

                    <p className="text-sm font-medium text-slate-800">
                      {formatDateTime(result.createdAt)}
                    </p>
                  </div>

                </div>

              </section>

              <hr className="border-slate-100" />

              {/* DOCUMENTO PDF */}
              <section className="space-y-4">

                <h3 className="font-semibold text-[#0b376d]">
                  Documento clínico
                </h3>

                <div className="space-y-4 rounded-xl border border-slate-200 p-4">

                  <div className="flex items-center gap-3">

                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-50">
                      <FileText className="h-6 w-6 text-red-600" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-semibold text-slate-800">
                        {result.title}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Documento PDF ·{' '}
                        {formatFileSize(result.sizeBytes)}
                      </p>
                    </div>

                  </div>

                  {canViewFile ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                      <a
                        href={getAdminResultFileUrl(result.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={primaryButton}
                      >
                        <Eye className="h-4 w-4" />
                        Visualizar PDF
                      </a>

                      <a
                        href={getAdminResultFileUrl(
                          result.id,
                          true,
                        )}
                        className={secondaryButton}
                      >
                        <Download className="h-4 w-4" />
                        Descargar
                      </a>

                    </div>
                  ) : (
                    <div className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">

                      <Info className="h-4 w-4 shrink-0" />

                      {isRevoked
                        ? 'El acceso a este documento ha sido revocado.'
                        : 'El documento todavía no está disponible para consulta.'}

                    </div>
                  )}

                </div>

              </section>

              <hr className="border-slate-100" />

              {/* PACIENTE */}
              <section className="space-y-4">

                <div className="flex flex-wrap items-center justify-between gap-3">

                  <h3 className="font-semibold text-[#0b376d]">
                    Paciente vinculado
                  </h3>

                  {isDraft && !editingPatient && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleEditPatient}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-[#0b376d] disabled:opacity-50"
                    >
                      <RefreshCw className="h-4 w-4" />

                      {result.patientId
                        ? 'Cambiar paciente'
                        : 'Vincular paciente'}
                    </button>
                  )}

                </div>

                {editingPatient && isDraft ? (
                  <div className="space-y-4">

                    <PatientLookup
                      branchId={result.branchId}
                      selectedPatient={selectedPatient}
                      onSelect={setSelectedPatient}
                      disabled={saving}
                    />

                    <div className="flex flex-wrap justify-end gap-3">

                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleCancelPatient}
                        className={secondaryButton}
                      >
                        Cancelar
                      </button>

                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleSavePatient}
                        className={primaryButton}
                      >
                        {saving ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}

                        Guardar vinculación
                      </button>

                    </div>

                  </div>
                ) : result.patient ? (
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">

                    <div className="flex items-center gap-3">

                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0b376d]/10">
                        <UserRound className="h-5 w-5 text-[#0b376d]" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-800">
                          {result.patient.name}
                        </p>

                        <p className="break-all text-sm text-slate-500">
                          {result.patient.email}
                        </p>
                      </div>

                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">

                      <div>
                        <p className="text-xs text-slate-500">
                          Fecha de nacimiento
                        </p>

                        <p className="mt-1 text-sm font-medium text-slate-700">
                          {formatDate(result.patient.birthDate)}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          result.patient.isActive
                            ? 'bg-green-100 text-green-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {result.patient.isActive
                          ? 'Cuenta activa'
                          : 'Cuenta inactiva'}
                      </span>

                    </div>

                  </div>
                ) : (
                  <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">

                    <UserRound className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />

                    <div>
                      <p className="text-sm font-semibold text-amber-800">
                        {result.patientId
                          ? 'Información del paciente no disponible'
                          : 'Sin paciente vinculado'}
                      </p>

                      <p className="mt-1 text-xs text-amber-700">
                        Es necesario contar con un paciente
                        activo y verificar su identidad antes
                        de publicar el resultado.
                      </p>
                    </div>

                  </div>
                )}

              </section>

              <hr className="border-slate-100" />

              {/* PUBLICACIÓN */}
              <section className="space-y-4">

                <h3 className="font-semibold text-[#0b376d]">
                  Publicación del resultado
                </h3>

                {isDraft && (
                  <div className="space-y-4">

                    <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">

                      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0b376d]" />

                      <p className="text-sm leading-relaxed text-slate-600">
                        Antes de publicar, verifica que el PDF
                        sea correcto y corresponda al paciente
                        vinculado.
                      </p>

                    </div>

                    {(!result.patient ||
                      !result.patient.isActive) && (
                      <p className="text-sm font-medium text-amber-700">
                        No puedes publicar hasta vincular
                        una cuenta activa.
                      </p>
                    )}

                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4">

                      <input
                        type="checkbox"
                        checked={reviewConfirmed}
                        disabled={
                          saving ||
                          editingPatient ||
                          showRevoke ||
                          !result.patient?.isActive
                        }
                        onChange={(event) =>
                          setReviewConfirmed(event.target.checked)
                        }
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#0b376d]"
                      />

                      <span className="text-sm leading-relaxed text-slate-600">
                        Confirmo que revisé el documento PDF
                        y que corresponde al paciente vinculado.
                      </span>

                    </label>

                    <button
                      type="button"
                      disabled={!canPublish}
                      onClick={handlePublish}
                      className={`${primaryButton} w-full`}
                    >
                      {saving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}

                      Publicar resultado
                    </button>

                  </div>
                )}

                {isPublished && (
                  <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4">

                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />

                    <div>
                      <p className="text-sm font-semibold text-green-700">
                        Resultado publicado
                      </p>

                      <p className="mt-1 text-sm text-green-700">
                        El paciente puede consultar el documento
                        desde su cuenta, sujeto a los permisos
                        del sistema.
                      </p>

                      <p className="mt-2 text-xs text-green-600">
                        Publicado: {formatDateTime(result.publishedAt)}
                      </p>
                    </div>

                  </div>
                )}

                {isUploading && (
                  <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">

                    <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />

                    <div>
                      <p className="text-sm font-semibold text-amber-800">
                        Carga pendiente
                      </p>

                      <p className="mt-1 text-xs text-amber-700">
                        La carga no ha finalizado. Reintenta
                        desde el formulario original si todavía
                        está disponible, o revoca el registro
                        antes de iniciar una nueva carga.
                      </p>
                    </div>

                  </div>
                )}

                {isRevoked && (
                  <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">

                    <Ban className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />

                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-red-700">
                        Resultado revocado
                      </p>

                      <p className="mt-2 text-xs text-red-600">
                        Fecha: {formatDateTime(result.revokedAt)}
                      </p>

                      <p className="mt-2 text-sm font-medium text-red-700">
                        Motivo de revocación
                      </p>

                      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-red-600">
                        {result.revocationReason ??
                          'Sin motivo disponible'}
                      </p>
                    </div>

                  </div>
                )}

              </section>

              {/* REVOCACIÓN */}
              {!isRevoked && (
                <>

                  <hr className="border-slate-100" />

                  <section className="space-y-4">

                    <div>
                      <h3 className="font-semibold text-red-700">
                        Revocación del resultado
                      </h3>

                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        Inhabilita el acceso al documento de
                        manera irreversible. Esta acción no
                        elimina las copias descargadas anteriormente.
                      </p>
                    </div>

                    {!showRevoke ? (
                      <button
                        type="button"
                        disabled={saving || editingPatient}
                        onClick={() => {
                          setShowRevoke(true);
                          setReviewConfirmed(false);
                          setSuccess('');
                        }}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        <Ban className="h-4 w-4" />
                        Revocar resultado
                      </button>
                    ) : (
                      <div className="space-y-4 rounded-xl border border-red-200 bg-red-50 p-4">

                        <div className="flex items-center gap-2 text-sm font-semibold text-red-700">
                          <AlertCircle className="h-5 w-5" />
                          Confirmar revocación
                        </div>

                        <div className="space-y-2">

                          <label
                            htmlFor="revocation-reason"
                            className="text-sm font-medium text-red-700"
                          >
                            Motivo de revocación *
                          </label>

                          <textarea
                            id="revocation-reason"
                            rows={4}
                            disabled={saving}
                            value={revocationReason}
                            onChange={(event) =>
                              setRevocationReason(event.target.value)
                            }
                            placeholder="Describe el motivo de la revocación..."
                            className="w-full resize-y rounded-lg border border-red-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100 disabled:opacity-50"
                          />

                        </div>

                        <div className="flex flex-wrap justify-end gap-3">

                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => {
                              setShowRevoke(false);
                              setRevocationReason('');
                            }}
                            className={secondaryButton}
                          >
                            Cancelar
                          </button>

                          <button
                            type="button"
                            disabled={
                              saving ||
                              !revocationReason.trim()
                            }
                            onClick={handleRevoke}
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {saving ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Ban className="h-4 w-4" />
                            )}

                            Confirmar revocación
                          </button>

                        </div>

                      </div>
                    )}

                  </section>

                </>
              )}

              {/* INFORMACIÓN DE CONTROL */}
              <section className="rounded-xl bg-slate-50 p-4">

                <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Información de control
                </h4>

                <div className="mt-3 space-y-2 text-xs text-slate-500">

                  <div className="flex justify-between gap-3">
                    <span>Versión del registro</span>

                    <span className="font-medium text-slate-700">
                      {result.version}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span>Última actualización</span>

                    <span className="text-right font-medium text-slate-700">
                      {formatDateTime(result.updatedAt)}
                    </span>
                  </div>

                  <div className="flex justify-between gap-3">
                    <span>Cita asociada</span>

                    <span className="font-medium text-slate-700">
                      {result.appointmentId
                        ? 'Vinculada'
                        : 'Sin vincular'}
                    </span>
                  </div>

                </div>

              </section>

            </>
          )}

        </div>

        {/* PIE DEL PANEL */}
        <footer className="flex shrink-0 justify-end border-t border-slate-100 bg-white p-4 sm:p-5">

          <button
            type="button"
            disabled={saving}
            onClick={handleClose}
            className={secondaryButton}
          >
            Cerrar
          </button>

        </footer>

      </aside>

    </div>
  );
}