import { crearDomainEvent, DomainEvent } from "@/domain/shared/DomainEvent";
import { DomainRuleViolationException } from "@/domain/shared/DomainRuleViolationException";
import { EstadoSolicitudVisita } from "@/domain/shared/UbicuoTypes";

export interface PropiedadesSolicitudVisita {
  id: string;
  inmuebleId: string;
  arrendatarioId: string;
  arrendatarioNombre: string;
  propietarioId: string;
  franjaHorariaId: string;
  estado: EstadoSolicitudVisita;
  creadaEnIso: string;
  notaArrendatario?: string;
}

/**
 * Agregado raíz SolicitudVisita.
 * Protege RN-06 y gestiona el ciclo de vida SOLICITADA -> CONFIRMADA / CANCELADA / REALIZADA.
 * Registra los eventos de dominio SolicitudVisitaCreada, SolicitudVisitaConfirmada
 * y SolicitudVisitaCancelada tras superar sus invariantes (RN-01, RN-04, RN-05 y RN-06).
 */
export class SolicitudVisita {
  public readonly id: string;
  public readonly inmuebleId: string;
  public readonly arrendatarioId: string;
  public readonly arrendatarioNombre: string;
  public readonly propietarioId: string;
  public readonly franjaHorariaId: string;
  public estado: EstadoSolicitudVisita;
  public readonly creadaEnIso: string;
  public readonly notaArrendatario?: string;
  private domainEvents: DomainEvent[] = [];

  constructor(props: PropiedadesSolicitudVisita) {
    if (props.arrendatarioId === props.propietarioId) {
      throw new DomainRuleViolationException(
        "RN-06",
        "Un usuario registrado no puede emitir una SolicitudVisita sobre un Inmueble del cual figure como Propietario titular."
      );
    }

    this.id = props.id;
    this.inmuebleId = props.inmuebleId;
    this.arrendatarioId = props.arrendatarioId;
    this.arrendatarioNombre = props.arrendatarioNombre;
    this.propietarioId = props.propietarioId;
    this.franjaHorariaId = props.franjaHorariaId;
    this.estado = props.estado;
    this.creadaEnIso = props.creadaEnIso;
    this.notaArrendatario = props.notaArrendatario;

    this.domainEvents.push(
      crearDomainEvent({
        eventName: "SolicitudVisitaCreada",
        aggregateId: this.id,
        contexto: "agendamiento-visitas",
        payload: {
          inmuebleId: this.inmuebleId,
          arrendatarioId: this.arrendatarioId,
          arrendatarioNombre: this.arrendatarioNombre,
          propietarioId: this.propietarioId,
          franjaHorariaId: this.franjaHorariaId,
          estado: this.estado,
          creadaEnIso: this.creadaEnIso,
        },
      })
    );
  }

  public confirmar(): void {
    if (this.estado !== "SOLICITADA") {
      throw new DomainRuleViolationException(
        "RN-01",
        `Solo una SolicitudVisita en estado SOLICITADA puede confirmarse (estado actual: ${this.estado}).`
      );
    }
    this.estado = "CONFIRMADA";

    // RN-05: el evento confirma al consumidor que ya puede revelar el contacto directo.
    this.domainEvents.push(
      crearDomainEvent({
        eventName: "SolicitudVisitaConfirmada",
        aggregateId: this.id,
        contexto: "agendamiento-visitas",
        payload: {
          inmuebleId: this.inmuebleId,
          arrendatarioId: this.arrendatarioId,
          propietarioId: this.propietarioId,
          franjaHorariaId: this.franjaHorariaId,
          estado: this.estado,
          confirmadaEnIso: new Date().toISOString(),
        },
      })
    );
  }

  public cancelar(): void {
    if (this.estado === "REALIZADA") {
      throw new DomainRuleViolationException(
        "RN-01",
        "No es posible cancelar una SolicitudVisita que ya fue REALIZADA."
      );
    }
    const estadoAnterior = this.estado;
    this.estado = "CANCELADA";

    // RN-04: el evento permite liberar la restricción de modificaciones sobre el Inmueble.
    this.domainEvents.push(
      crearDomainEvent({
        eventName: "SolicitudVisitaCancelada",
        aggregateId: this.id,
        contexto: "agendamiento-visitas",
        payload: {
          inmuebleId: this.inmuebleId,
          franjaHorariaId: this.franjaHorariaId,
          estado: this.estado,
          estadoAnterior,
          canceladaEnIso: new Date().toISOString(),
        },
      })
    );
  }

  /**
   * Entrega una copia de los eventos pendientes y vacía el búfer del agregado.
   * La capa de aplicación los despacha después de persistir la transición.
   */
  public pullDomainEvents(): DomainEvent[] {
    const eventos = [...this.domainEvents];
    this.domainEvents = [];
    return eventos;
  }
}
