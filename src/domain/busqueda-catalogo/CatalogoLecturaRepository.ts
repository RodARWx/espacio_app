import {
  FiltroCatalogoLectura,
  InmuebleCatalogoLecturaJSON,
  ResultadoCatalogoLecturaPaginado,
} from "./CatalogoLecturaDTO";

/**
 * Puerto CQRS del Lado de Lectura (Read Store).
 * Separado de InmuebleRepository (Write Store) para optimizar consultas geoespaciales (RN-10).
 */
export interface CatalogoLecturaRepository {
  buscarPaginado(filtro: FiltroCatalogoLectura): ResultadoCatalogoLecturaPaginado;
  obtenerPorId(id: string): InmuebleCatalogoLecturaJSON | undefined;
  upsertTarjeta(documento: InmuebleCatalogoLecturaJSON): void;
  eliminarPorId(id: string): void;
}
