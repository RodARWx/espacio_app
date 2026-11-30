import { AgendaRepository } from "@/domain/agendamiento-visitas/AgendaRepository";
import { AgendaService } from "@/domain/agendamiento-visitas/AgendaService";
import { SolicitudVisita } from "@/domain/agendamiento-visitas/SolicitudVisita";
import { InmuebleRepository } from "@/domain/busqueda-catalogo/InmuebleRepository";
import { DomainRuleViolationException } from "@/domain/shared/DomainRuleViolationException";

export interface SolicitarVisitaInput {
  id: string;
  inmuebleId: string;
  arrendatarioId: string;
  arrendatarioNombre: string;
  franjaHorariaId: string;
  notaArrendatario?: string;
  ahora?: Date;
}

/**
 * Caso de Uso de Aplicación: SolicitarVisita (CU-03 / RN-02, RN-06 y RN-08).
 * Orquesta InmuebleRepository y AgendaRepository con AgendaService, sin acoplar
 * el dominio a la persistencia ni al framework de interfaz.
 */
export class SolicitarVisitaUseCase {
  private readonly agendaService = new AgendaService();

  constructor(
    private readonly inmuebleRepository: InmuebleRepository,
    private readonly agendaRepository: AgendaRepository
  ) {}

  public ejecutar(input: SolicitarVisitaInput): SolicitudVisita {
    const inmueble = this.inmuebleRepository.obtenerPorId(input.inmuebleId);
    if (!inmueble) {
      throw new DomainRuleViolationException(
        "RN-03",
        `No existe Inmueble con identificador ${input.inmuebleId} para solicitar una visita.`
      );
    }

    const franjaHoraria = this.agendaRepository.obtenerFranjaPorId(input.franjaHorariaId);
    if (!franjaHoraria) {
      throw new DomainRuleViolationException(
        "RN-02",
        `No existe FranjaHoraria con identificador ${input.franjaHorariaId} en la agenda.`
      );
    }
    if (franjaHoraria.inmuebleId !== inmueble.id) {
      throw new DomainRuleViolationException(
        "RN-02",
        `La FranjaHoraria ${franjaHoraria.id} no pertenece al Inmueble ${inmueble.id}.`
      );
    }

    const solicitud = this.agendaService.crearSolicitudVisita({
      id: input.id,
      inmueble,
      arrendatarioId: input.arrendatarioId,
      arrendatarioNombre: input.arrendatarioNombre,
      franjaHoraria,
      solicitudesExistentes: this.agendaRepository.obtenerTodasLasSolicitudes(),
      notaArrendatario: input.notaArrendatario,
      ahora: input.ahora,
    });

    this.agendaRepository.guardarSolicitud(solicitud);
    return solicitud;
  }
}
