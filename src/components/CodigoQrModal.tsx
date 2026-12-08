"use client";

import { X } from "lucide-react";

interface CodigoQrModalProps {
  qrInput: string;
  onCambiarQrInput: (val: string) => void;
  onBuscarPorQr: () => void;
  onCerrar: () => void;
}

export function CodigoQrModal({
  qrInput,
  onCambiarQrInput,
  onBuscarPorQr,
  onCerrar,
}: CodigoQrModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17324D]/60 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#17324D]">
            Acceso Rápido por CodigoQR (CU-02)
          </h3>
          <button onClick={onCerrar} aria-label="Cerrar modal QR">
            <X className="h-4 w-4 text-[#6C7A89]" />
          </button>
        </div>
        <p className="mb-3 text-xs text-[#6C7A89]">
          Ingresa el código QR del letrero físico en el inmueble (ej. <code>ESP-CAR-01</code> o{" "}
          <code>ESP-INA-02</code>).
        </p>
        <input
          type="text"
          value={qrInput}
          onChange={(e) => onCambiarQrInput(e.target.value)}
          placeholder="ESP-CAR-01"
          className="mb-3 w-full rounded-lg border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs uppercase"
        />
        <button
          onClick={onBuscarPorQr}
          className="w-full rounded-xl bg-[#20A69A] py-2 text-xs font-bold text-white hover:bg-[#198f84]"
        >
          Abrir FichaInmueble
        </button>
      </div>
    </div>
  );
}
