'use client';

import { useRef, useState } from 'react';
import type { FormEvent } from 'react';

import {
  X,
  FileUp,
  FileText,
  UploadCloud,
  Loader2,
  AlertCircle,
  Info,
  Save,
  Trash2,
  UserRound,
} from 'lucide-react';

import {
  uploadResult,
  ResultsApiError,
} from '@/lib/results/client/api';

import {
  MAX_RESULT_FILE_SIZE,
  type AdminResult,
  type ResultBranch,
  type ResultPatient,
  type ResultUploadInput,
} from '@/lib/results/client/types';

import PatientLookup from './PatientLookup';
import type { AdminPatient } from '@/lib/patients/client/types';

interface Props {
  branches: ResultBranch[];
  initialPatient?: AdminPatient;
  onClose: () => void;
  onSuccess: (result: AdminResult) => void;
}

const inputClassName =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-[#0b376d] focus:ring-2 focus:ring-[#0b376d]/10 disabled:bg-slate-100 disabled:opacity-60';

function getToday() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function formatFileSize(bytes: number) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
  }

  return `${(bytes / 1024).toFixed(1)} KiB`;
}

export default function ResultUploadDialog({
  branches,
  initialPatient,
  onClose,
  onSuccess,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);

  // Información del resultado
  const [branchId, setBranchId] = useState('');
  const [title, setTitle] = useState(
    'Resultados de laboratorio',
  );
  const [externalFolio, setExternalFolio] = useState('');
  const [resultDate, setResultDate] = useState(getToday);

  // Documento y paciente
  const [file, setFile] = useState<File | null>(null);

  const [selectedPatient, setSelectedPatient] =
    useState<ResultPatient | null>(null);

  // Estados
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');

  // Conserva los datos originales para reintentos
  const [pendingUpload, setPendingUpload] =
    useState<ResultUploadInput | null>(null);

  const locked = loading || pendingUpload !== null;

  // ==========================================
  // VALIDAR ARCHIVO
  // ==========================================

  function handleFile(selectedFile: File | undefined) {
    if (!selectedFile || locked) return;

    setError('');
    setFile(null);

    const validExtension = selectedFile.name
      .toLowerCase()
      .endsWith('.pdf');

    const validMimeType =
      selectedFile.type === 'application/pdf' ||
      selectedFile.type === '';

    if (!validExtension || !validMimeType) {
      setError('Únicamente se permiten archivos PDF.');
      return;
    }

    if (selectedFile.size === 0) {
      setError('El archivo seleccionado está vacío.');
      return;
    }

    if (selectedFile.size > MAX_RESULT_FILE_SIZE) {
      setError('El archivo no puede superar los 4 MiB.');
      return;
    }

    setFile(selectedFile);
  }

  function handleRemoveFile() {
    if (locked) return;

    setFile(null);
    setError('');

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  // ==========================================
  // CAMBIAR SUCURSAL
  // ==========================================

  function handleBranchChange(value: string) {
    if (locked) return;

    setBranchId(value);
    setSelectedPatient(null);
    setError('');
  }

  // ==========================================
  // CERRAR FORMULARIO
  // ==========================================

  function handleClose() {
    if (submittingRef.current) return;

    if (pendingUpload) {
      const confirmed = window.confirm(
        'Existe una carga pendiente de verificar. ' +
        'Si cierras esta ventana perderás la posibilidad ' +
        'de reintentar con los datos originales. ' +
        'Revisa el listado antes de iniciar otra carga. ' +
        '¿Deseas salir?',
      );

      if (!confirmed) return;
    } else if (file || externalFolio.trim() || selectedPatient) {
      const confirmed = window.confirm(
        'Los datos ingresados no se han guardado. ' +
        '¿Deseas cerrar el formulario?',
      );

      if (!confirmed) return;
    }

    onClose();
  }

  // ==========================================
  // CARGAR RESULTADO
  // ==========================================

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittingRef.current) return;

    setError('');

    if (initialPatient && !initialPatient.isActive) {
      setError('La cuenta del paciente está inactiva.');
      return;
    }

    let uploadData = pendingUpload;

    if (!uploadData) {
      if (!branchId) {
        setError('Selecciona una sucursal.');
        return;
      }

      if (!title.trim()) {
        setError('Ingresa el título del resultado.');
        return;
      }

      if (!externalFolio.trim()) {
        setError('Ingresa el folio externo.');
        return;
      }

      if (!resultDate) {
        setError('Selecciona la fecha del resultado.');
        return;
      }

      if (!file) {
        setError('Selecciona el documento PDF.');
        return;
      }

      if (file.size > MAX_RESULT_FILE_SIZE) {
        setError('El archivo supera el tamaño permitido.');
        return;
      }

      uploadData = {
        id: crypto.randomUUID(),
        branchId,
        title: title.trim(),
        externalFolio: externalFolio.trim(),
        resultDate,
        file,
        ...((initialPatient ?? selectedPatient)
          ? { patientId: (initialPatient ?? selectedPatient)!.id }
          : {}),
      };

      setPendingUpload(uploadData);
    }

    submittingRef.current = true;
    setLoading(true);

    let result: AdminResult;

    try {
      result = await uploadResult(uploadData);
    } catch (err) {
      if (err instanceof ResultsApiError) {
        if (err.status === 409) {
          setError(
            'Existe un conflicto con esta carga. ' +
            'Revisa el listado de resultados antes de ' +
            'intentar cargar otro documento. ' +
            err.message,
          );
        } else {
          setError(err.message);
        }
      } else {
        setError(
          'No fue posible confirmar la carga. ' +
          'Puedes reintentar utilizando los mismos datos.',
        );
      }

      return;
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }

    setPendingUpload(null);
    onSuccess(result);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-upload-title"
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >

        {/* ENCABEZADO */}
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">

          <div className="flex items-center gap-3">

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0b376d]/10">
              <FileUp className="h-6 w-6 text-[#0b376d]" />
            </div>

            <div>
              <h2
                id="result-upload-title"
                className="text-xl font-bold text-[#0b376d]"
              >
                Cargar resultado clínico
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Registra un nuevo documento de laboratorio.
              </p>
            </div>

          </div>

          <button
            type="button"
            aria-label="Cerrar formulario"
            disabled={loading}
            onClick={handleClose}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>

        </header>

        {/* FORMULARIO */}
        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >

          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">

            {/* INFORMACIÓN GENERAL */}
            <section className="space-y-4">

              <h3 className="font-semibold text-[#0b376d]">
                Información del resultado
              </h3>

              {/* SUCURSAL */}
              <div className="space-y-1.5">

                <label
                  htmlFor="upload-branch"
                  className="text-sm font-medium text-slate-700"
                >
                  Sucursal *
                </label>

                <select
                  id="upload-branch"
                  required
                  value={branchId}
                  disabled={locked}
                  onChange={(event) =>
                    handleBranchChange(event.target.value)
                  }
                  className={inputClassName}
                >
                  <option value="">
                    Selecciona una sucursal
                  </option>

                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name}
                      {!branch.isActive ? ' (Inactiva)' : ''}
                    </option>
                  ))}
                </select>

              </div>

              {/* TÍTULO */}
              <div className="space-y-1.5">

                <label
                  htmlFor="upload-title"
                  className="text-sm font-medium text-slate-700"
                >
                  Título del resultado *
                </label>

                <input
                  id="upload-title"
                  type="text"
                  required
                  maxLength={160}
                  value={title}
                  disabled={locked}
                  onChange={(event) =>
                    setTitle(event.target.value)
                  }
                  placeholder="Resultados de laboratorio"
                  className={inputClassName}
                />

                <p className="text-xs text-slate-400">
                  Este título será visible para el paciente.
                </p>

              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                {/* FOLIO */}
                <div className="space-y-1.5">

                  <label
                    htmlFor="upload-folio"
                    className="text-sm font-medium text-slate-700"
                  >
                    Folio externo *
                  </label>

                  <input
                    id="upload-folio"
                    type="text"
                    required
                    maxLength={80}
                    value={externalFolio}
                    disabled={locked}
                    onChange={(event) =>
                      setExternalFolio(event.target.value)
                    }
                    placeholder="LAB-2026-001"
                    className={inputClassName}
                  />

                </div>

                {/* FECHA */}
                <div className="space-y-1.5">

                  <label
                    htmlFor="upload-date"
                    className="text-sm font-medium text-slate-700"
                  >
                    Fecha del resultado *
                  </label>

                  <input
                    id="upload-date"
                    type="date"
                    required
                    value={resultDate}
                    disabled={locked}
                    onChange={(event) =>
                      setResultDate(event.target.value)
                    }
                    className={inputClassName}
                  />

                </div>

              </div>

            </section>

            <hr className="border-slate-100" />

            {/* DOCUMENTO PDF */}
            <section className="space-y-4">

              <h3 className="font-semibold text-[#0b376d]">
                Documento PDF *
              </h3>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                disabled={locked}
                className="hidden"
                onChange={(event) => {
                  handleFile(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />

              {!file ? (

                <button
                  type="button"
                  disabled={locked}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(event) => {
                    event.preventDefault();

                    if (!locked) setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setDragging(false);

                    if (!locked) {
                      if (event.dataTransfer.files.length !== 1) {
                        setError(
                          'Selecciona únicamente un archivo PDF.',
                        );
                        return;
                      }

                      handleFile(event.dataTransfer.files[0]);
                    }
                  }}
                  className={`flex w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-5 py-10 text-center transition disabled:opacity-50 ${
                    dragging
                      ? 'border-[#0b376d] bg-blue-50'
                      : 'border-slate-200 bg-slate-50 hover:border-[#0b376d] hover:bg-blue-50/50'
                  }`}
                >

                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0b376d]/10">
                    <UploadCloud className="h-7 w-7 text-[#0b376d]" />
                  </div>

                  <span className="font-semibold text-[#0b376d]">
                    Seleccionar archivo PDF
                  </span>

                  <span className="text-sm text-slate-500">
                    Arrastra el documento o haz clic para seleccionarlo.
                  </span>

                  <span className="text-xs text-slate-400">
                    Únicamente PDF · Máximo 4 MiB
                  </span>

                </button>

              ) : (

                <div className="flex items-center gap-4 rounded-xl border border-blue-100 bg-blue-50/50 p-4">

                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white text-[#0b376d]">
                    <FileText className="h-6 w-6" />
                  </div>

                  <div className="min-w-0 flex-1">

                    <p className="break-all text-sm font-semibold text-slate-800">
                      {file.name}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Documento PDF · {formatFileSize(file.size)}
                    </p>

                  </div>

                  <button
                    type="button"
                    aria-label="Eliminar archivo seleccionado"
                    disabled={locked}
                    onClick={handleRemoveFile}
                    className="rounded-lg p-2 text-red-500 transition hover:bg-red-100 disabled:opacity-40"
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>

                </div>

              )}

            </section>

            <hr className="border-slate-100" />

            {/* VINCULAR PACIENTE */}
            <section className="space-y-3">

              {initialPatient ? (
                <div className="space-y-3 rounded-xl border border-blue-100 bg-blue-50/50 p-4">
                  <div className="flex items-center gap-3">
                    <UserRound className="h-6 w-6 shrink-0 text-[#0b376d]" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0b376d]">Paciente seleccionado</p>
                      <p className="break-words font-semibold text-slate-800">{initialPatient.name}</p>
                      <p className="break-all text-sm text-slate-600">{initialPatient.email}</p>
                      <p className="mt-1 text-xs text-slate-600">
                        Fecha de nacimiento: {initialPatient.birthDate ?? 'No registrada'}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600">
                    Verifica que el PDF corresponda a este paciente. Para cambiar de destinatario, cierra el formulario y selecciona otra cuenta.
                  </p>
                  {!initialPatient.isActive && (
                    <p role="alert" className="text-sm text-red-700">La cuenta está inactiva.</p>
                  )}
                </div>
              ) : (
                <>
                  <PatientLookup
                    key={branchId}
                    branchId={branchId}
                    selectedPatient={selectedPatient}
                    onSelect={setSelectedPatient}
                    disabled={locked}
                  />
                  <p className="text-xs leading-relaxed text-slate-500">
                    La vinculación es opcional durante la carga.
                    Puedes asociar al paciente posteriormente.
                  </p>
                </>
              )}

            </section>

            {/* AVISO DE PUBLICACIÓN */}
            <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">

              <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#0b376d]" />

              <div>
                <p className="text-sm font-semibold text-[#0b376d]">
                  El resultado se guardará como borrador
                </p>

                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  El paciente no podrá consultar el documento
                  hasta que el personal revise y publique
                  el resultado.
                </p>
              </div>

            </div>

            {/* ERROR */}
            {error && (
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
                </div>

              </div>
            )}

            {/* REINTENTO */}
            {pendingUpload && !loading && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">

                <p className="text-sm font-semibold text-amber-800">
                  Carga pendiente de confirmación
                </p>

                <p className="mt-2 text-xs leading-relaxed text-amber-700">
                  Los campos se mantienen bloqueados para
                  conservar el identificador y los datos
                  originales. Puedes reintentar la misma
                  carga sin generar un nuevo UUID.
                </p>

              </div>
            )}

          </div>

          {/* ACCIONES */}
          <footer className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-slate-100 bg-white p-4 sm:p-5">

            <button
              type="button"
              disabled={loading}
              onClick={handleClose}
              className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={
                loading ||
                (initialPatient !== undefined && !initialPatient.isActive) ||
                !branchId ||
                !title.trim() ||
                !externalFolio.trim() ||
                !resultDate ||
                !file
              }
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0b376d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092c57] disabled:cursor-not-allowed disabled:opacity-50"
            >

              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}

              {loading
                ? 'Cargando documento...'
                : pendingUpload
                  ? 'Reintentar carga'
                  : 'Guardar borrador'}

            </button>

          </footer>

        </form>

      </div>

    </div>
  );
}