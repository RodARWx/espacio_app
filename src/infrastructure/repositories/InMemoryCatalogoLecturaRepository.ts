import { BusquedaGeoespacialService } from "@/domain/busqueda-catalogo/BusquedaGeoespacialService";
import {
  FiltroCatalogoLectura,
  InmuebleCatalogoLecturaJSON,
  ResultadoCatalogoLecturaPaginado,
} from "@/domain/busqueda-catalogo/CatalogoLecturaDTO";
import { CatalogoLecturaRepository } from "@/domain/busqueda-catalogo/CatalogoLecturaRepository";
import { DomainRuleViolationException } from "@/domain/shared/DomainRuleViolationException";

/**
 * Implementación en memoria del Read Store desnormalizado (simula colección MongoDB con índice 2dsphere).
 * Aplica la invariante RN-10 (máximo 10 documentos por lote y radio de proximidad).
 */
export class InMemoryCatalogoLecturaRepository implements CatalogoLecturaRepository {
  private readonly documentos = new Map<string, InmuebleCatalogoLecturaJSON>();
  private readonly geoHelper = new BusquedaGeoespacialService();

  constructor(iniciales: InmuebleCatalogoLecturaJSON[] = []) {
    for (const doc of iniciales) {
      this.documentos.set(doc.id, doc);
    }
  }

  public obtenerPorId(id: string): InmuebleCatalogoLecturaJSON | undefined {
    return this.documentos.get(id);
  }

  public upsertTarjeta(documento: InmuebleCatalogoLecturaJSON): void {
    this.documentos.set(documento.id, documento);
  }

  public eliminarPorId(id: string): void {
    this.documentos.delete(id);
  }

  public buscarPaginado(filtro: FiltroCatalogoLectura): ResultadoCatalogoLecturaPaginado {
    if (
      filtro.tamanoLote <= 0 ||
      filtro.tamanoLote > BusquedaGeoespacialService.MAX_INMUEBLES_POR_LOTE
    ) {
      throw new DomainRuleViolationException(
        "RN-10",
        `La consulta del catálogo no puede despachar más de ${BusquedaGeoespacialService.MAX_INMUEBLES_POR_LOTE} Inmueble por lote (solicitado: ${filtro.tamanoLote}).`
      );
    }

    if (filtro.radioMetros <= 0) {
      throw new DomainRuleViolationException(
        "RN-10",
        "El FiltroGeoespacial requiere un radio de proximidad métrica mayor a 0."
      );
    }

    const texto = filtro.textoBusqueda?.trim().toLowerCase();

    const coincidencias = Array.from(this.documentos.values())
      .map((documento) => ({
        documento,
        distanciaMetros: this.geoHelper.calcularDistanciaMetros(filtro.centro, {
          longitud: documento.ubicacionGeo.coordinates[0],
          latitud: documento.ubicacionGeo.coordinates[1],
        }),
      }))
      .filter(({ documento, distanciaMetros }) => {
        if (distanciaMetros > filtro.radioMetros) return false;
        if (
          filtro.tipoInmueble &&
          filtro.tipoInmueble !== "TODOS" &&
          documento.tipoInmueble !== filtro.tipoInmueble
        ) {
          return false;
        }
        if (
          filtro.precioMaximoUsd !== undefined &&
          documento.canonMensualUsd > filtro.precioMaximoUsd
        ) {
          return false;
        }
        if (filtro.areaMinimaM2 !== undefined && documento.areaUtilM2 < filtro.areaMinimaM2) {
          return false;
        }
        if (filtro.largoMinimoM !== undefined && documento.largoM < filtro.largoMinimoM) {
          return false;
        }
        if (filtro.anchoMinimoM !== undefined && documento.anchoM < filtro.anchoMinimoM) {
          return false;
        }
        if (filtro.soloBanoPropio && !documento.banoPropio) return false;
        if (filtro.soloVerificados && documento.estadoPublicacion !== "VERIFICADO") {
          return false;
        }
        if (texto && !documento.textoIndexado.includes(texto)) return false;
        return true;
      })
      .sort((a, b) => a.distanciaMetros - b.distanciaMetros);

    const totalCoincidencias = coincidencias.length;
    const totalPaginas = Math.max(1, Math.ceil(totalCoincidencias / filtro.tamanoLote));
    const paginaSegura = Math.min(Math.max(1, filtro.pagina), totalPaginas);
    const inicio = (paginaSegura - 1) * filtro.tamanoLote;

    return {
      items: coincidencias.slice(inicio, inicio + filtro.tamanoLote),
      totalCoincidencias,
      paginaActual: paginaSegura,
      totalPaginas,
      tamanoLote: filtro.tamanoLote,
    };
  }
}
