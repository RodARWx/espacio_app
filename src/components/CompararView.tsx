"use client";

import { ResultadoComparacionEspacial } from "@/domain/busqueda-catalogo/ComparadorEspacialService";
import { Inmueble } from "@/domain/gestion-verificacion/Inmueble";
import { CheckCircle2, Ruler } from "lucide-react";

interface CompararViewProps {
  parComparacion: { a: Inmueble; b: Inmueble } | null;
  resultadoComparacion: ResultadoComparacionEspacial | null;
  onAbrirModalDetalle: () => void;
}

export function CompararView({
  parComparacion,
  resultadoComparacion,
  onAbrirModalDetalle,
}: CompararViewProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold text-[#17324D]">Comparador Técnico Lado a Lado</h2>
          <p className="text-xs text-[#6C7A89]">
            Revisa métricas físicas y económicas de dos Inmueble antes de visitar.
          </p>
        </div>
        {parComparacion && (
          <button
            onClick={onAbrirModalDetalle}
            className="rounded-lg bg-[#20A69A] px-3.5 py-2 text-xs font-bold text-white"
          >
            Abrir vista detallada
          </button>
        )}
      </div>

      {!parComparacion || !resultadoComparacion ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-[#6C7A89]">
          Selecciona 2 Inmueble desde la pestaña <strong>01 Búsqueda</strong> con el botón{" "}
          <code>+</code> para compararlos aquí.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-xs shadow-xs sm:grid-cols-2">
            <div className="flex items-center gap-2 text-[#17324D]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#20A69A]" />
              <span>
                <strong>Mejor relación $/m²:</strong>{" "}
                {resultadoComparacion.mejorRelacionPrecioM2Id === parComparacion.a.id
                  ? parComparacion.a.titulo
                  : parComparacion.b.titulo}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[#17324D]">
              <Ruler className="h-4 w-4 shrink-0 text-[#17324D]" />
              <span>
                <strong>Diferencia:</strong> {resultadoComparacion.diferenciaAreaM2} m² (
                ${resultadoComparacion.diferenciaPrecioUsd}/mes)
              </span>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-[#F5F7FA]">
                <tr>
                  <th className="p-4 font-semibold text-[#6C7A89]">Atributo</th>
                  <th className="p-4 font-bold text-[#17324D]">{parComparacion.a.titulo}</th>
                  <th className="p-4 font-bold text-[#17324D]">{parComparacion.b.titulo}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="p-4 text-[#6C7A89]">Dimensiones generales</td>
                  <td className="p-4 font-medium">
                    {parComparacion.a.dimensionReferencial?.largoM} ×{" "}
                    {parComparacion.a.dimensionReferencial?.anchoM} m
                  </td>
                  <td className="p-4 font-medium">
                    {parComparacion.b.dimensionReferencial?.largoM} ×{" "}
                    {parComparacion.b.dimensionReferencial?.anchoM} m
                  </td>
                </tr>
                <tr>
                  <td className="p-4 text-[#6C7A89]">Área útil</td>
                  <td className="p-4 font-semibold">
                    {parComparacion.a.dimensionReferencial?.areaUtilM2} m²
                  </td>
                  <td className="p-4 font-semibold">
                    {parComparacion.b.dimensionReferencial?.areaUtilM2} m²
                  </td>
                </tr>
                <tr>
                  <td className="p-4 text-[#6C7A89]">Canon mensual</td>
                  <td className="p-4 font-bold text-[#20A69A]">
                    ${parComparacion.a.canonMensualUsd}/mes
                  </td>
                  <td className="p-4 font-bold text-[#20A69A]">
                    ${parComparacion.b.canonMensualUsd}/mes
                  </td>
                </tr>
                <tr>
                  <td className="p-4 text-[#6C7A89]">Relación $/m² útil</td>
                  <td className="p-4 font-semibold">${parComparacion.a.precioPorM2Util}/m²</td>
                  <td className="p-4 font-semibold">${parComparacion.b.precioPorM2Util}/m²</td>
                </tr>
                <tr>
                  <td className="p-4 text-[#6C7A89]">Baño propio</td>
                  <td className="p-4">{parComparacion.a.banoPropio ? "Sí" : "No"}</td>
                  <td className="p-4">{parComparacion.b.banoPropio ? "Sí" : "No"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
