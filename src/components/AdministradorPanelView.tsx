"use client";

import { Inmueble } from "@/domain/gestion-verificacion/Inmueble";
import { Building2 } from "lucide-react";

interface AdministradorPanelViewProps {
  inmuebles: Inmueble[];
  onVerificar: (inmueble: Inmueble) => void;
  onPausarSpam: (inmueble: Inmueble) => void;
}

export function AdministradorPanelView({
  inmuebles,
  onVerificar,
  onPausarSpam,
}: AdministradorPanelViewProps) {
  return (
    <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-center gap-2">
        <Building2 className="h-5 w-5 text-[#E67E22]" />
        <div>
          <h2 className="text-base font-bold text-[#17324D]">
            CU-04 · Auditoría de Verificación y Filtro Anti-Spam (RN-07, RN-09)
          </h2>
          <p className="text-xs text-[#6C7A89]">
            Solo el Administrador puede asignar el sello VERIFICADO o pausar spam.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {inmuebles.map((inm) => (
          <div
            key={inm.id}
            className="flex flex-col justify-between rounded-xl border border-slate-200 p-4 text-xs"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#E67E22]/15 px-2.5 py-0.5 font-bold text-[#E67E22]">
                  {inm.estadoPublicacion}
                </span>
                <span className="text-[#6C7A89]">
                  CI Propietario: {inm.verificacionAnunciante.documentoIdentidad}
                </span>
              </div>
              <h3 className="mt-2 text-sm font-bold text-[#17324D]">{inm.titulo}</h3>
              <p className="mt-1 text-[#6C7A89]">
                {inm.sector} · {inm.dimensionReferencial?.areaUtilM2} m² · $
                {inm.canonMensualUsd}/mes
              </p>
            </div>

            <div className="mt-3 flex gap-2">
              <button
                onClick={() => onVerificar(inm)}
                className="rounded-lg bg-[#20A69A] px-3 py-1.5 font-semibold text-white hover:bg-[#198f84]"
              >
                Aprobar VERIFICADO
              </button>
              <button
                onClick={() => onPausarSpam(inm)}
                className="rounded-lg border border-[#E67E22] px-3 py-1.5 font-semibold text-[#E67E22] hover:bg-[#E67E22]/10"
              >
                Pausar (Spam)
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
