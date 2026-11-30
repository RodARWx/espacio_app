import { AgendaRepository } from "@/domain/agendamiento-visitas/AgendaRepository";
import { AgendaService } from "@/domain/agendamiento-visitas/AgendaService";
import { SolicitudVisita } from "@/domain/agendamiento-visitas/SolicitudVisita";
import { DomainRuleViolationException } from "@/domain/shared/DomainRuleViolationException";

export interface ConfirmarVisitaInput {
  solicitudId: string;
}

/**
 * Caso de Uso de Aplicación: ConfirmarVisita (CU-03 / RN-01, RN-04 y RN-05).
 * Recupera la SolicitudVisita y su FranjaHoraria del repositorio, aplica el
 * servicio de dominio y persiste ambos agregados tras superar RN-01.
 */
export class ConfirmarVisitaUseCase {
  private readonly agendaService = new AgendaService();

  constructor(private readonly agendaRepository: AgendaRepository) {}

  public ejecutar(input: ConfirmarVisitaInput): SolicitudVisita {
    const solicitud = this.agendaRepository.obtenerSolicitudPorId(input.solicitudId);
    if (!solicitud) {
      throw new DomainRuleViolationException(
        "RN-01",
        `No existe SolicitudVisita con identificador ${input.solicitudId} para confirmar.`
      );
    }

    const franjaHoraria = this.agendaRepository.obtenerFranjaPorId(solicitud.franjaHorariaId);
    if (!franjaHoraria) {
      throw new DomainRuleViolationException(
        "RN-01",
        `No existe FranjaHoraria con identificador ${solicitud.franjaHorariaId} para la SolicitudVisita ${solicitud.id}.`
      );
    }
    if (franjaHoraria.inmuebleId !== solicitud.inmuebleId) {
      throw new DomainRuleViolationException(
        "RN-01",
        `La FranjaHoraria ${franjaHoraria.id} no pertenece al Inmueble de la SolicitudVisita ${solicitud.id}.`
      );
    }

    this.agendaService.confirmarSolicitudVisita({
      solicitudObjetivo: solicitud,
      franjaObjetivo: franjaHoraria,
      todasLasSolicitudes: this.agendaRepository.obtenerTodasLasSolicitudes(),
      todasLasFranjas: this.agendaRepository.obtenerTodasLasFranjas(),
    });

    this.agendaRepository.guardarSolicitud(solicitud);
    this.agendaRepository.guardarFranja(franjaHoraria);
    return solicitud;
  }
}
