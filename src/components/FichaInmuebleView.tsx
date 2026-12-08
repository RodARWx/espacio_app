"use client";

import { CroquisInteractivo } from "@/components/CroquisInteractivo";
import { AgendaService } from "@/domain/agendamiento-visitas/AgendaService";
import { FranjaHoraria } from "@/domain/agendamiento-visitas/FranjaHoraria";
import { SolicitudVisita } from "@/domain/agendamiento-visitas/SolicitudVisita";
import { Inmueble } from "@/domain/gestion-verificacion/Inmueble";
import { Box, CalendarClock, Phone } from "lucide-react";

interface FichaInmuebleViewProps {
  fichaSeleccionada: Inmueble;
  franjasFicha: FranjaHoraria[];
  solicitudesArrendatario: SolicitudVisita[];
  inmuebles: Inmueble[];
  agendaService: AgendaService;
  onIrAEncaje: () => void;
  onSolicitarVisita: (franja: FranjaHoraria) => void;
}

export function FichaInmuebleView({
  fichaSeleccionada,
  franjasFicha,
  solicitudesArrendatario,
  inmuebles,
  agendaService,
  onIrAEncaje,
  onSolicitarVisita,
}: FichaInmuebleViewProps) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-8">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#20A69A]">
              FichaInmueble · {fichaSeleccionada.codigoQR.token}
            </span>
            <h2 className="mt-0.5 text-xl font-bold text-[#17324D]">
              {fichaSeleccionada.titulo}
            </h2>
            <p className="text-xs text-[#6C7A89]">
              {fichaSeleccionada.direccion} · {fichaSeleccionada.sector}
            </p>
          </div>
          <button
            onClick={onIrAEncaje}
            className="flex items-center gap-1.5 rounded-lg bg-[#17324D] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1f4266]"
          >
            <Box className="h-4 w-4 text-[#20A69A]" />
            Evaluar Encaje Espacial
          </button>
        </div>

        {fichaSeleccionada.croquisReferencial && fichaSeleccionada.dimensionReferencial && (
          <CroquisInteractivo
            croquis={fichaSeleccionada.croquisReferencial}
            areaTotalM2={fichaSeleccionada.dimensionReferencial.areaUtilM2}
            largoM={fichaSeleccionada.dimensionReferencial.largoM}
            anchoM={fichaSeleccionada.dimensionReferencial.anchoM}
          />
        )}

        {fichaSeleccionada.dimensionReferencial && (
          <div>
            <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#17324D]">
              Especificaciones Técnicas (DimensionReferencial)
            </h4>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {fichaSeleccionada.dimensionReferencial.ambientes.map((amb, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-[#F5F7FA] px-3 py-2 text-xs"
                >
                  <span className="font-medium text-[#17324D]">{amb.nombre}</span>
                  <span className="font-semibold text-[#20A69A]">
                    {amb.largoM}m × {amb.anchoM}m ({amb.areaM2} m²)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="space-y-4 lg:col-span-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6C7A89]">
            Canon Mensual
          </p>
          <p className="mt-1 text-3xl font-bold text-[#20A69A]">
            ${fichaSeleccionada.canonMensualUsd}
            <span className="text-sm font-normal text-[#6C7A89]">/mes</span>
          </p>
          <p className="mt-1 text-xs text-[#6C7A89]">
            Relación espacial: <strong>${fichaSeleccionada.precioPorM2Util} / m² útil</strong>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[#20A69A]" />
            <h4 className="text-sm font-bold text-[#17324D]">Agendar Visita (FranjaHoraria)</h4>
          </div>

          <div className="space-y-2">
            {franjasFicha.map((fr) => (
              <button
                key={fr.id}
                disabled={fr.bloqueada}
                onClick={() => onSolicitarVisita(fr)}
                className={`w-full rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  fr.bloqueada
                    ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through"
                    : "border-[#20A69A] bg-[#20A69A]/10 text-[#17324D] hover:bg-[#20A69A] hover:text-white"
                }`}
              >
                {fr.fechaIso} · {fr.horaInicio} - {fr.horaFin} {fr.bloqueada ? "(Ocupada)" : ""}
              </button>
            ))}
          </div>

          {solicitudesArrendatario.length > 0 && (
            <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
              <p className="text-[11px] font-semibold text-[#6C7A89]">
                Tus SolicitudVisita ({solicitudesArrendatario.length}/3 RN-08)
              </p>
              {solicitudesArrendatario.map((sol) => {
                const inm = inmuebles.find((i) => i.id === sol.inmuebleId);
                const contacto = inm
                  ? agendaService.obtenerContactoSiConfirmada(sol, inm)
                  : null;
                return (
                  <div key={sol.id} className="rounded-lg bg-[#F5F7FA] p-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#17324D]">{inm?.sector}</span>
                      <span className="rounded bg-[#17324D] px-2 py-0.5 text-[10px] text-white">
                        {sol.estado}
                      </span>
                    </div>
                    {contacto ? (
                      <p className="mt-1 flex items-center gap-1 font-semibold text-[#20A69A]">
                        <Phone className="h-3 w-3" /> {contacto.nombreCompleto}: {contacto.telefono}
                      </p>
                    ) : (
                      <p className="mt-1 text-[11px] text-[#6C7A89]">
                        Contacto oculto hasta confirmación (RN-05)
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
