"use client";

import { Inmueble } from "@/domain/gestion-verificacion/Inmueble";

export interface EvaluacionEncaje {
  largoReq: number;
  anchoReq: number;
  largoDisp: number;
  anchoDisp: number;
  margenLargo: number;
  margenAncho: number;
  encaja: boolean;
}

interface EncajeEspacialViewProps {
  fichaSeleccionada: Inmueble;
  equipoLargoM: number;
  equipoAnchoM: number;
  incluirHolgura: boolean;
  evaluacionEncaje: EvaluacionEncaje;
  onCambiarLargo: (val: number) => void;
  onCambiarAncho: (val: number) => void;
  onCambiarHolgura: (val: boolean) => void;
  onIrAComparar: () => void;
  onIrAFicha: () => void;
}

export function EncajeEspacialView({
  fichaSeleccionada,
  equipoLargoM,
  equipoAnchoM,
  incluirHolgura,
  evaluacionEncaje,
  onCambiarLargo,
  onCambiarAncho,
  onCambiarHolgura,
  onIrAComparar,
  onIrAFicha,
}: EncajeEspacialViewProps) {
  return (
    <div className="space-y-4">
      <div>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#20A69A]">
          Herramienta de Factibilidad
        </span>
        <h2 className="text-2xl font-bold text-[#17324D]">
          ¿Entran tus equipos o mobiliario en este Inmueble?
        </h2>
        <p className="text-xs text-[#6C7A89]">
          Compara las dimensiones de tus estaciones o mobiliario contra{" "}
          <strong>{fichaSeleccionada.titulo}</strong>.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-[#17324D]">
            Dimensiones requeridas (ej. puestos de peluquería)
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-[#6C7A89]">Largo requerido (m)</label>
              <input
                type="number"
                step="0.5"
                value={equipoLargoM}
                onChange={(e) => onCambiarLargo(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6C7A89]">Ancho requerido (m)</label>
              <input
                type="number"
                step="0.5"
                value={equipoAnchoM}
                onChange={(e) => onCambiarAncho(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-sm font-semibold"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-[#17324D]">
            <input
              type="checkbox"
              checked={incluirHolgura}
              onChange={(e) => onCambiarHolgura(e.target.checked)}
              className="accent-[#20A69A]"
            />
            Incluir 0.5 m de margen de circulación e instalación
          </label>
        </div>

        <div
          className={`rounded-2xl border-2 bg-white p-5 shadow-xs ${
            evaluacionEncaje.encaja ? "border-[#20A69A]" : "border-[#E67E22]"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6C7A89]">
              Resultado Instantáneo
            </span>
            <span
              className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                evaluacionEncaje.encaja
                  ? "bg-[#20A69A]/15 text-[#20A69A]"
                  : "bg-[#E67E22]/15 text-[#E67E22]"
              }`}
            >
              {evaluacionEncaje.encaja ? "ENCAJA" : "NO ENCAJA"}
            </span>
          </div>

          <h3 className="mt-2 text-lg font-bold text-[#17324D]">
            {evaluacionEncaje.encaja
              ? "Este espacio se ajusta a tus requerimientos."
              : "El espacio disponible es menor al requerido."}
          </h3>

          <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 text-xs">
            <div className="grid grid-cols-4 bg-[#F5F7FA] px-3 py-2 font-semibold text-[#6C7A89]">
              <span>Dimensión</span>
              <span>Requerido</span>
              <span>Disponible</span>
              <span>Margen</span>
            </div>
            <div className="grid grid-cols-4 border-t border-slate-100 px-3 py-2">
              <span className="font-medium">Largo</span>
              <span>{evaluacionEncaje.largoReq} m</span>
              <span>{evaluacionEncaje.largoDisp} m</span>
              <span
                className={`font-bold ${
                  evaluacionEncaje.margenLargo >= 0 ? "text-[#20A69A]" : "text-[#E67E22]"
                }`}
              >
                {evaluacionEncaje.margenLargo >= 0 ? "+" : ""}
                {evaluacionEncaje.margenLargo} m
              </span>
            </div>
            <div className="grid grid-cols-4 border-t border-slate-100 px-3 py-2">
              <span className="font-medium">Ancho</span>
              <span>{evaluacionEncaje.anchoReq} m</span>
              <span>{evaluacionEncaje.anchoDisp} m</span>
              <span
                className={`font-bold ${
                  evaluacionEncaje.margenAncho >= 0 ? "text-[#20A69A]" : "text-[#E67E22]"
                }`}
              >
                {evaluacionEncaje.margenAncho >= 0 ? "+" : ""}
                {evaluacionEncaje.margenAncho} m
              </span>
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            <button
              onClick={onIrAComparar}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-[#17324D] hover:bg-[#F5F7FA]"
            >
              Comparar alternativas
            </button>
            <button
              onClick={onIrAFicha}
              className="rounded-lg bg-[#17324D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1f4266]"
            >
              Agendar Visita →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
