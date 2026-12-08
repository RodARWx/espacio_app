"use client";

import { FranjaHoraria } from "@/domain/agendamiento-visitas/FranjaHoraria";
import { SolicitudVisita } from "@/domain/agendamiento-visitas/SolicitudVisita";
import { Inmueble } from "@/domain/gestion-verificacion/Inmueble";
import { TipoInmueble } from "@/domain/shared/UbicuoTypes";
import { PlusCircle, UserCheck } from "lucide-react";

interface PropietarioPanelViewProps {
  nuevoTitulo: string;
  nuevoSector: string;
  nuevoTipo: TipoInmueble;
  nuevoCanon: number;
  nuevaArea: number;
  nuevoLargo: number;
  nuevoAncho: number;
  esSpamPrueba: boolean;
  solicitudesPropietario: SolicitudVisita[];
  inmuebles: Inmueble[];
  franjas: FranjaHoraria[];
  onCambiarTitulo: (val: string) => void;
  onCambiarSector: (val: string) => void;
  onCambiarTipo: (val: TipoInmueble) => void;
  onCambiarCanon: (val: number) => void;
  onCambiarArea: (val: number) => void;
  onCambiarLargo: (val: number) => void;
  onCambiarAncho: (val: number) => void;
  onCambiarSpamPrueba: (val: boolean) => void;
  onPublicar: (e: React.FormEvent) => void;
  onConfirmarVisita: (solicitud: SolicitudVisita) => void;
}

export function PropietarioPanelView({
  nuevoTitulo,
  nuevoSector,
  nuevoTipo,
  nuevoCanon,
  nuevaArea,
  nuevoLargo,
  nuevoAncho,
  esSpamPrueba,
  solicitudesPropietario,
  inmuebles,
  franjas,
  onCambiarTitulo,
  onCambiarSector,
  onCambiarTipo,
  onCambiarCanon,
  onCambiarArea,
  onCambiarLargo,
  onCambiarAncho,
  onCambiarSpamPrueba,
  onPublicar,
  onConfirmarVisita,
}: PropietarioPanelViewProps) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <form
        onSubmit={onPublicar}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="flex items-center gap-2">
          <PlusCircle className="h-5 w-5 text-[#20A69A]" />
          <h2 className="text-base font-bold text-[#17324D]">
            CU-01 · Publicar Inmueble con DimensionReferencial
          </h2>
        </div>

        <input
          type="text"
          value={nuevoTitulo}
          onChange={(e) => onCambiarTitulo(e.target.value)}
          placeholder="Título (ej. Local Comercial La Carolina)"
          className="w-full rounded-lg border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs"
          required
        />

        <div className="grid grid-cols-2 gap-3">
          <select
            value={nuevoTipo}
            onChange={(e) => onCambiarTipo(e.target.value as TipoInmueble)}
            className="rounded-lg border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs"
          >
            <option value="COMERCIAL">COMERCIAL</option>
            <option value="VIVIENDA">VIVIENDA</option>
          </select>
          <input
            type="text"
            value={nuevoSector}
            onChange={(e) => onCambiarSector(e.target.value)}
            placeholder="Sector"
            className="rounded-lg border border-slate-200 bg-[#F5F7FA] px-3 py-2 text-xs"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="text-[11px] text-[#6C7A89]">Canon ($)</label>
            <input
              type="number"
              value={nuevoCanon}
              onChange={(e) => onCambiarCanon(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 bg-[#F5F7FA] px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="text-[11px] text-[#6C7A89]">Área útil (m²)</label>
            <input
              type="number"
              value={nuevaArea}
              onChange={(e) => onCambiarArea(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 bg-[#F5F7FA] px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="text-[11px] text-[#6C7A89]">Largo (m)</label>
            <input
              type="number"
              value={nuevoLargo}
              onChange={(e) => onCambiarLargo(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 bg-[#F5F7FA] px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="text-[11px] text-[#6C7A89]">Ancho (m)</label>
            <input
              type="number"
              value={nuevoAncho}
              onChange={(e) => onCambiarAncho(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 bg-[#F5F7FA] px-2.5 py-1.5 text-xs"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-[#6C7A89]">
          <input
            type="checkbox"
            checked={esSpamPrueba}
            onChange={(e) => onCambiarSpamPrueba(e.target.checked)}
            className="accent-[#E67E22]"
          />
          Simular publicidad comercial externa (dispara invariante RN-09)
        </label>

        <button
          type="submit"
          className="w-full rounded-xl bg-[#20A69A] py-2.5 text-xs font-bold text-white hover:bg-[#198f84]"
        >
          Registrar Inmueble para Revisión
        </button>
      </form>

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <UserCheck className="h-5 w-5 text-[#17324D]" />
          <h2 className="text-base font-bold text-[#17324D]">
            Solicitudes de Visita Recibidas (CU-03 · RN-01)
          </h2>
        </div>

        {solicitudesPropietario.map((sol) => {
          const inm = inmuebles.find((i) => i.id === sol.inmuebleId);
          const fr = franjas.find((f) => f.id === sol.franjaHorariaId);
          return (
            <div
              key={sol.id}
              className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-3.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#17324D]">{sol.arrendatarioNombre}</span>
                <span className="rounded-full bg-[#17324D] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                  {sol.estado}
                </span>
              </div>
              <p className="mt-1 text-[#6C7A89]">
                {inm?.titulo} · {fr?.fechaIso} ({fr?.horaInicio} - {fr?.horaFin})
              </p>
              {sol.notaArrendatario && (
                <p className="mt-1 italic text-[#6C7A89]">
                  &ldquo;{sol.notaArrendatario}&rdquo;
                </p>
              )}
              {sol.estado === "SOLICITADA" && (
                <button
                  onClick={() => onConfirmarVisita(sol)}
                  className="mt-2.5 rounded-lg bg-[#20A69A] px-3 py-1.5 font-semibold text-white hover:bg-[#198f84]"
                >
                  Confirmar FranjaHoraria
                </button>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
