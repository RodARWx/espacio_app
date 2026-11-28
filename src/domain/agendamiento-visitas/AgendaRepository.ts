import { FranjaHoraria } from "./FranjaHoraria";
import { SolicitudVisita } from "./SolicitudVisita";

/**
 * Puerto de repositorio del contexto de Agendamiento y Visitas.
 * Desacopla el servicio de dominio AgendaService de la persistencia concreta en infraestructura.
 */
export interface AgendaRepository {
  obtenerFranjasPorInmueble(inmuebleId: string): FranjaHoraria[];
  obtenerTodasLasFranjas(): FranjaHoraria[];
  obtenerFranjaPorId(id: string): FranjaHoraria | undefined;
  obtenerTodasLasSolicitudes(): SolicitudVisita[];
  obtenerSolicitudPorId(id: string): SolicitudVisita | undefined;
  guardarSolicitud(solicitud: SolicitudVisita): void;
  guardarFranja(franja: FranjaHoraria): void;
}
