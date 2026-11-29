import { AgendaRepository } from "@/domain/agendamiento-visitas/AgendaRepository";
import { FranjaHoraria } from "@/domain/agendamiento-visitas/FranjaHoraria";
import { SolicitudVisita } from "@/domain/agendamiento-visitas/SolicitudVisita";
import {
  crearFranjasIniciales,
  crearSolicitudesIniciales,
} from "@/infrastructure/seed/datosIniciales";

/**
 * Implementación en memoria del puerto AgendaRepository (Capa de Infraestructura).
 * Inicializa el calendario de FranjaHoraria y las SolicitudVisita con los datos
 * semilla oficiales de ESPACIO, sin acoplar el dominio a esta persistencia concreta.
 */
export class InMemoryAgendaRepository implements AgendaRepository {
  private readonly franjas: Map<string, FranjaHoraria>;
  private readonly solicitudes: Map<string, SolicitudVisita>;

  constructor(
    franjasIniciales: FranjaHoraria[] = crearFranjasIniciales(),
    solicitudesIniciales: SolicitudVisita[] = crearSolicitudesIniciales()
  ) {
    this.franjas = new Map(franjasIniciales.map((franja) => [franja.id, franja]));
    this.solicitudes = new Map(
      solicitudesIniciales.map((solicitud) => [solicitud.id, solicitud])
    );
  }

  public obtenerFranjasPorInmueble(inmuebleId: string): FranjaHoraria[] {
    return Array.from(this.franjas.values()).filter((franja) => franja.inmuebleId === inmuebleId);
  }

  public obtenerTodasLasFranjas(): FranjaHoraria[] {
    return Array.from(this.franjas.values());
  }

  public obtenerFranjaPorId(id: string): FranjaHoraria | undefined {
    return this.franjas.get(id);
  }

  public obtenerTodasLasSolicitudes(): SolicitudVisita[] {
    return Array.from(this.solicitudes.values());
  }

  public obtenerSolicitudPorId(id: string): SolicitudVisita | undefined {
    return this.solicitudes.get(id);
  }

  public guardarSolicitud(solicitud: SolicitudVisita): void {
    this.solicitudes.set(solicitud.id, solicitud);
  }

  public guardarFranja(franja: FranjaHoraria): void {
    this.franjas.set(franja.id, franja);
  }
}
