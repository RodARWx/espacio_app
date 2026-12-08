"use client";

import { RolActor } from "@/domain/shared/UbicuoTypes";
import { QrCode, Search } from "lucide-react";

export type PasoArrendatario = "BUSQUEDA" | "FICHA" | "ENCAJE" | "COMPARAR";

interface EspacioHeaderProps {
  rolActual: RolActor;
  pasoActual: PasoArrendatario;
  textoBusqueda: string;
  cantidadComparar: number;
  onCambiarRol: (rol: RolActor) => void;
  onCambiarPaso: (paso: PasoArrendatario) => void;
  onBuscarGlobal: (texto: string) => void;
  onAbrirQrModal: () => void;
}

export function EspacioHeader({
  rolActual,
  pasoActual,
  textoBusqueda,
  cantidadComparar,
  onCambiarRol,
  onCambiarPaso,
  onBuscarGlobal,
  onAbrirQrModal,
}: EspacioHeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#17324D] text-white shadow-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#20A69A] font-bold text-white">
            E
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight">ESPACIO</h1>
            <p className="hidden text-[11px] text-slate-300 sm:block">
              Ecuador · Medidas reales antes de visitar
            </p>
          </div>
        </div>

        <div className="relative hidden max-w-md flex-1 md:block">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-300" />
          <input
            type="text"
            value={textoBusqueda}
            onChange={(e) => onBuscarGlobal(e.target.value)}
            placeholder="Buscar inmuebles, sectores o referencias (ej. La Carolina, peluquería)..."
            className="w-full rounded-lg border border-white/15 bg-white/10 py-1.5 pl-9 pr-3 text-xs text-white placeholder:text-slate-300 outline-none focus:border-[#20A69A]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onAbrirQrModal}
            className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
          >
            <QrCode className="h-4 w-4 text-[#20A69A]" />
            CodigoQR
          </button>

          <div className="flex rounded-lg bg-[#0f2336] p-1 text-xs">
            {(["ARRENDATARIO", "PROPIETARIO", "ADMINISTRADOR"] as RolActor[]).map((rol) => (
              <button
                key={rol}
                onClick={() => onCambiarRol(rol)}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  rolActual === rol
                    ? "bg-[#20A69A] text-white"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {rol === "ARRENDATARIO"
                  ? "Arrendatario"
                  : rol === "PROPIETARIO"
                  ? "Propietario"
                  : "Admin"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {rolActual === "ARRENDATARIO" && (
        <div className="border-t border-slate-200 bg-white text-[#17324D]">
          <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-2 text-xs">
            {(
              [
                { id: "BUSQUEDA", num: "01", label: "Búsqueda" },
                { id: "FICHA", num: "02", label: "FichaInmueble" },
                { id: "ENCAJE", num: "03", label: "Encaje Espacial" },
                { id: "COMPARAR", num: "04", label: `Comparar (${cantidadComparar}/2)` },
              ] as const
            ).map((step) => {
              const activo = pasoActual === step.id;
              return (
                <button
                  key={step.id}
                  onClick={() => onCambiarPaso(step.id)}
                  className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-1.5 font-semibold transition-colors ${
                    activo
                      ? "border-[#20A69A] text-[#17324D]"
                      : "border-transparent text-[#6C7A89] hover:text-[#17324D]"
                  }`}
                >
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] ${
                      activo
                        ? "bg-[#20A69A]/15 text-[#20A69A]"
                        : "bg-slate-100 text-[#6C7A89]"
                    }`}
                  >
                    {step.num}
                  </span>
                  {step.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
