'use client';

import { useEffect, useState } from 'react';
import { Users, RefreshCw, AlertCircle } from 'lucide-react';
import { getAdminPatients } from '@/lib/patients/client/api';
import { PATIENTS_PAGE_SIZE, type AdminPatient, type PatientFilters } from '@/lib/patients/client/types';
import { getResultBranches } from '@/lib/results/client/api';
import type { AdminResult, ResultBranch, ResultPagination } from '@/lib/results/client/types';
import PatientsFilters from './PatientsFilters';
import PatientsTable from './PatientsTable';
import PatientDetailDialog from './PatientDetailDialog';
import ResultUploadDialog from '../results/ResultUploadDialog';
import ResultDetailDialog from '../results/ResultDetailDialog';

const INITIAL_PAGINATION: ResultPagination = {
  limit: PATIENTS_PAGE_SIZE, offset: 0, hasMore: false,
};

type Panel =
  | { kind: 'patient'; patient: AdminPatient }
  | { kind: 'upload'; patient: AdminPatient; returnToHistory: boolean }
  | { kind: 'result'; patient: AdminPatient; resultId: string }
  | null;

export default function PatientsManager() {
  const [patients, setPatients] = useState<AdminPatient[]>([]);
  const [filters, setFilters] = useState<PatientFilters>({});
  const [offset, setOffset] = useState(0);
  const [pagination, setPagination] = useState(INITIAL_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [branches, setBranches] = useState<ResultBranch[]>([]);
  const [branchesLoading, setBranchesLoading] = useState(true);
  const [branchesError, setBranchesError] = useState('');
  const [actionError, setActionError] = useState('');
  const [panel, setPanel] = useState<Panel>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setPatients([]);
    getAdminPatients({ ...filters, limit: PATIENTS_PAGE_SIZE, offset }, controller.signal)
      .then(response => {
        if (controller.signal.aborted) return;
        setPatients(response.data);
        setPagination(response.pagination);
      })
      .catch(err => {
        if (controller.signal.aborted) return;
        setPagination(INITIAL_PAGINATION);
        setError(err instanceof Error ? err.message : 'No fue posible consultar los pacientes.');
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [filters, offset, refreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    setBranchesLoading(true);
    setBranchesError('');
    setBranches([]);
    getResultBranches(controller.signal)
      .then(data => { if (!controller.signal.aborted) setBranches(data); })
      .catch(err => {
        if (!controller.signal.aborted) setBranchesError(err instanceof Error ? err.message : 'No fue posible consultar las sucursales.');
      })
      .finally(() => { if (!controller.signal.aborted) setBranchesLoading(false); });
    return () => controller.abort();
  }, [refreshKey]);

  function handleRefresh() {
    if (loading || branchesLoading) return;
    setLoading(true);
    setBranchesLoading(true);
    setActionError('');
    setRefreshKey(previous => previous + 1);
  }

  function handleSearch(newFilters: PatientFilters) {
    if (loading) return;
    setLoading(true);
    setActionError('');
    setOffset(0);
    setFilters({ ...newFilters });
  }

  function handlePageChange(newOffset: number) {
    if (loading || newOffset < 0 || newOffset === offset) return;
    setLoading(true);
    setOffset(newOffset);
  }

  function handleViewPatient(patient: AdminPatient) {
    setActionError('');
    setPanel({ kind: 'patient', patient });
  }

  function handleUploadResult(patient: AdminPatient, returnToHistory = false) {
    if (!patient.isActive) return;
    if (branchesLoading || branchesError || branches.length === 0) {
      // Close the drawer so the actionable error is visible.
      setPanel(null);
      setActionError(branchesLoading ? 'Espera a que termine la consulta de sucursales.' : 'No hay sucursales disponibles para cargar resultados. Actualiza el listado.');
      return;
    }
    setActionError('');
    setPanel({ kind: 'upload', patient, returnToHistory });
  }

  function handleUploadSuccess(result: AdminResult) {
    if (panel?.kind !== 'upload') return;
    setPanel({ kind: 'result', patient: panel.patient, resultId: result.id });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#eef4fb] text-[#0b376d]">
            <Users size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0b376d] sm:text-3xl">Pacientes</h1>
            <p className="mt-1 text-sm text-slate-500">Consulta los pacientes registrados y administra sus resultados clínicos.</p>
          </div>
        </div>
        <button type="button" onClick={handleRefresh} disabled={loading || branchesLoading} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#0b376d] transition hover:bg-slate-50 disabled:opacity-50">
          <RefreshCw size={17} className={loading || branchesLoading ? 'animate-spin' : ''} /> Actualizar
        </button>
      </div>
      <PatientsFilters loading={loading} onSearch={handleSearch} />
      {(branchesError || actionError) && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertCircle size={20} className="shrink-0" />
          <div className="space-y-2">
            {branchesError && <p>No fue posible consultar las sucursales: {branchesError}</p>}
            {actionError && <p>{actionError}</p>}
            <button type="button" onClick={handleRefresh} disabled={loading || branchesLoading} className="font-semibold underline disabled:opacity-50">Actualizar listado</button>
          </div>
        </div>
      )}
      {error && !loading ? (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">
          <AlertCircle size={22} className="shrink-0" />
          <div>
            <h3 className="text-sm font-semibold">No fue posible consultar los pacientes</h3>
            <p className="mt-1 text-sm">{error}</p>
            <button type="button" onClick={handleRefresh} disabled={branchesLoading} className="mt-3 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-50">Reintentar</button>
          </div>
        </div>
      ) : (
        <PatientsTable patients={patients} pagination={pagination} loading={loading} onPageChange={handlePageChange} onViewPatient={handleViewPatient} onUploadResult={patient => handleUploadResult(patient)} />
      )}
      {panel?.kind === 'patient' && (
        <PatientDetailDialog key={panel.patient.id} patient={panel.patient} branches={branches} onClose={() => setPanel(null)} onUploadResult={patient => handleUploadResult(patient, true)} onViewResult={resultId => setPanel({ kind: 'result', patient: panel.patient, resultId })} />
      )}
      {panel?.kind === 'upload' && (
        <ResultUploadDialog key={panel.patient.id} branches={branches} initialPatient={panel.patient} onClose={() => setPanel(panel.returnToHistory ? { kind: 'patient', patient: panel.patient } : null)} onSuccess={handleUploadSuccess} />
      )}
      {panel?.kind === 'result' && (
        <ResultDetailDialog key={panel.resultId} resultId={panel.resultId} branches={branches} onClose={() => setPanel({ kind: 'patient', patient: panel.patient })} onUpdated={() => { /* The detail refreshes itself; history reloads on remount. */ }} />
      )}
    </div>
  );
}
