"use client";

import { ResultadoCargaPaginada } from "@/domain/busqueda-catalogo/BusquedaGeoespacialService";
import { TipoInmueble } from "@/domain/shared/UbicuoTypes";
import { ArrowRight, MapPin, Scale, ShieldCheck, SlidersHorizontal } from "lucide-react";

interface BusquedaCatalogoViewProps {
  resultadoBusqueda: ResultadoCargaPaginada;
  compararIds: string[];
  tipoFiltro: TipoInmueble | "TODOS";
  precioMaximo: number;
  areaMinima: number;
  anchoMinimo: number;
  largoMinimo: number;
  radioMetros: number;
  soloBanoPropio: boolean;
  soloVerificados: boolean;
  onCambiarTipo: (tipo: TipoInmueble | "TODOS") => void;
  onCambiarPrecioMaximo: (val: number) => void;
  onCambiarAreaMinima: (val: number) => void;
  onCambiarAnchoMinimo: (val: number) => void;
  onCambiarLargoMinimo: (val: number) => void;
  onCambiarRadioMetros: (val: number) => void;
  onCambiarSoloBanoPropio: (val: boolean) => void;
  onCambiarSoloVerificados: (val: boolean) => void;
  onReiniciarFiltros: () => void;
  onAbrirFicha: (id: string) => void;
  onToggleComparar: (id: string) => void;
  onIrAComparar: () => void;
}

export function BusquedaCatalogoView({
  resultadoBusqueda,
  compararIds,
  tipoFiltro,
  precioMaximo,
  areaMinima,
  anchoMinimo,
  largoMinimo,
  radioMetros,
  soloBanoPropio,
  soloVerificados,
  onCambiarTipo,
  onCambiarPrecioMaximo,
  onCambiarAreaMinima,
  onCambiarAnchoMinimo,
  onCambiarLargoMinimo,
  onCambiarRadioMetros,
  onCambiarSoloBanoPropio,
  onCambiarSoloVerificados,
  onReiniciarFiltros,
  onAbrirFicha,
  onToggleComparar,
  onIrAComparar,
}: BusquedaCatalogoViewProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#20A69A]">
            Catálogo de Inmuebles · Quito
          </span>
          <h2 className="text-2xl font-bold text-[#17324D]">
            Encuentra el espacio que realmente necesitas.
          </h2>
          <p className="text-xs text-[#6C7A89]">
            Busca por dimensiones útiles reales y radio geoespacial (máx. 10 por lote · RN-10).
          </p>
        </div>
        {compararIds.length === 2 && (
          <button
            onClick={onIrAComparar}
            className="flex items-center gap-1.5 rounded-lg bg-[#17324D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1f4266]"
          >
            <Scale className="h-4 w-4 text-[#20A69A]" />
            Ir al Comparador (2)
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <aside className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:col-span-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-[#17324D]">
              <SlidersHorizontal className="h-4 w-4 text-[#20A69A]" />
              Filtros dimensionales
            </span>
            <button
              onClick={onReiniciarFiltros}
              className="text-[11px] font-semibold text-[#20A69A] hover:underline"
            >
              Reiniciar
            </button>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#6C7A89]">
              Tipo de Inmueble
            </label>
            <select
              value={tipoFiltro}
              onChange={(e) => onCambiarTipo(e.target.value as TipoInmueble | "TODOS")}
              className="w-full rounded-lg border border-slate-200 bg-[#F5F7FA] px-2.5 py-2 text-xs text-[#17324D]"
            >
              <option value="TODOS">Todos</option>
              <option value="COMERCIAL">Comercial (Local)</option>
              <option value="VIVIENDA">Vivienda</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#6C7A89]">
                Ancho mín (m)
              </label>
              <input
                type="number"
                min={1}
                value={anchoMinimo}
                onChange={(e) => onCambiarAnchoMinimo(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 bg-[#F5F7FA] px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#6C7A89]">
                Largo mín (m)
              </label>
              <input
                type="number"
                min={1}
                value={largoMinimo}
                onChange={(e) => onCambiarLargoMinimo(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 bg-[#F5F7FA] px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 flex justify-between text-[11px] font-semibold text-[#6C7A89]">
              <span>Área mínima</span>
              <strong className="text-[#17324D]">{areaMinima} m²</strong>
            </label>
            <input
              type="range"
              min={20}
              max={100}
              step={5}
              value={areaMinima}
              onChange={(e) => onCambiarAreaMinima(Number(e.target.value))}
              className="w-full accent-[#20A69A]"
            />
          </div>

          <div>
            <label className="mb-1 flex justify-between text-[11px] font-semibold text-[#6C7A89]">
              <span>Canon mensual máx</span>
              <strong className="text-[#20A69A]">${precioMaximo}</strong>
            </label>
            <input
              type="range"
              min={300}
              max={1000}
              step={25}
              value={precioMaximo}
              onChange={(e) => onCambiarPrecioMaximo(Number(e.target.value))}
              className="w-full accent-[#20A69A]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#6C7A89]">
              Radio desde La Carolina
            </label>
            <select
              value={radioMetros}
              onChange={(e) => onCambiarRadioMetros(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 bg-[#F5F7FA] px-2.5 py-2 text-xs"
            >
              <option value={1000}>1 km</option>
              <option value={3000}>3 km</option>
              <option value={5000}>5 km</option>
              <option value={15000}>15 km</option>
            </select>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3 text-xs text-[#17324D]">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={soloBanoPropio}
                onChange={(e) => onCambiarSoloBanoPropio(e.target.checked)}
                className="accent-[#20A69A]"
              />
              Baño propio indispensable
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={soloVerificados}
                onChange={(e) => onCambiarSoloVerificados(e.target.checked)}
                className="accent-[#20A69A]"
              />
              Solo sello VERIFICADO
            </label>
          </div>
        </aside>

        <div className="lg:col-span-9">
          <p className="mb-3 text-xs font-semibold text-[#6C7A89]">
            <strong>{resultadoBusqueda.totalCoincidencias}</strong> espacios cumplen tus dimensiones
          </p>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {resultadoBusqueda.inmuebles.map(({ inmueble, distanciaMetros }) => {
              const enComparador = compararIds.includes(inmueble.id);
              const dim = inmueble.dimensionReferencial;

              return (
                <article
                  key={inmueble.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md"
                >
                  <div className="relative flex h-28 flex-col justify-between bg-gradient-to-br from-[#17324D] to-[#234d75] p-3 text-white">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold text-[#17324D]">
                        Croquis 2D
                      </span>
                      {inmueble.estadoPublicacion === "VERIFICADO" ? (
                        <span className="flex items-center gap-1 rounded-full bg-[#20A69A] px-2 py-0.5 text-[10px] font-bold text-white">
                          <ShieldCheck className="h-3 w-3" /> VERIFICADO
                        </span>
                      ) : (
                        <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold text-white">
                          {inmueble.estadoPublicacion}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-200">
                      <span>{inmueble.tipoInmueble}</span>
                      <span>QR: {inmueble.codigoQR.token}</span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold leading-snug text-[#17324D]">
                          {inmueble.titulo}
                        </h3>
                        <button
                          onClick={() => onAbrirFicha(inmueble.id)}
                          className="rounded-full p-1 text-[#17324D] hover:bg-[#F5F7FA]"
                          aria-label="Abrir ficha"
                        >
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-2 flex items-center justify-between text-xs text-[#6C7A89]">
                        <span>
                          {dim?.largoM} × {dim?.anchoM} m
                        </span>
                        <span className="font-semibold text-[#17324D]">
                          {dim?.areaUtilM2} m² útiles
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="flex items-center gap-1 text-[11px] text-[#6C7A89]">
                        <MapPin className="h-3.5 w-3.5 text-[#20A69A]" />
                        {inmueble.sector} ({distanciaMetros}m)
                      </span>
                      <span className="text-sm font-bold text-[#20A69A]">
                        ${inmueble.canonMensualUsd}
                        <span className="text-[11px] font-normal text-[#6C7A89]">/mes</span>
                      </span>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => onAbrirFicha(inmueble.id)}
                        className="flex-1 rounded-lg bg-[#17324D] py-1.5 text-xs font-semibold text-white hover:bg-[#1f4266]"
                      >
                        Ver Ficha
                      </button>
                      <button
                        onClick={() => onToggleComparar(inmueble.id)}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                          enComparador
                            ? "bg-[#20A69A] text-white"
                            : "bg-[#F5F7FA] text-[#17324D] hover:bg-slate-200"
                        }`}
                      >
                        {enComparador ? "✓" : "+"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
