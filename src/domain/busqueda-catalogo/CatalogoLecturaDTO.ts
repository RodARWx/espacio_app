import { CoordenadasGeo, TipoInmueble } from "@/domain/shared/UbicuoTypes";

export interface PuntoGeoJSON {
  readonly type: "Point";
  readonly coordinates: readonly [number, number]; // [longitud, latitud]
}

/**
 * Modelo de lectura desnormalizado (JSON) optimizado para la consulta crítica
 * BuscarInmueblesPorProximidadYDimensiones (PAE 6 / PAE 8).
 * Excluye datos sensibles (contactoPropietario, documentoIdentidad) por RN-05/RN-09.
 */
export interface InmuebleCatalogoLecturaJSON {
  readonly id: string;
  readonly titulo: string;
  readonly tipoInmueble: TipoInmueble;
  readonly sector: string;
  readonly canonMensualUsd: number;
  readonly precioPorM2Util: number;
  readonly areaUtilM2: number;
  readonly largoM: number;
  readonly anchoM: number;
  readonly banoPropio: boolean;
  readonly actividadSugerida?: string;
  readonly estadoPublicacion: "PUBLICADO" | "VERIFICADO";
  readonly codigoQrToken: string;
  readonly ubicacionGeo: PuntoGeoJSON;
  readonly textoIndexado: string;
  readonly actualizadoEnIso: string;
}

export interface InmuebleLecturaConDistancia {
  readonly documento: InmuebleCatalogoLecturaJSON;
  readonly distanciaMetros: number;
}

export interface FiltroCatalogoLectura {
  centro: CoordenadasGeo;
  radioMetros: number;
  tipoInmueble?: TipoInmueble | "TODOS";
  precioMaximoUsd?: number;
  areaMinimaM2?: number;
  largoMinimoM?: number;
  anchoMinimoM?: number;
  soloBanoPropio?: boolean;
  soloVerificados?: boolean;
  textoBusqueda?: string;
  pagina: number;
  tamanoLote: number;
}

export interface ResultadoCatalogoLecturaPaginado {
  readonly items: InmuebleLecturaConDistancia[];
  readonly totalCoincidencias: number;
  readonly paginaActual: number;
  readonly totalPaginas: number;
  readonly tamanoLote: number;
}
