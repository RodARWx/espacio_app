export type ContextoDelimitado =
  | "busqueda-catalogo"
  | "agendamiento-visitas"
  | "gestion-verificacion";

/**
 * Contrato base para los Eventos de Dominio de ESPACIO (DDD).
 * Permite comunicar transiciones de estado relevantes entre Contextos Delimitados.
 */
export interface DomainEvent {
  readonly eventId: string;
  readonly eventName: string;
  readonly occurredOnIso: string;
  readonly aggregateId: string;
  readonly contexto: ContextoDelimitado;
  readonly payload: Record<string, unknown>;
}

/**
 * Crea una instancia inmutable de DomainEvent con identificador y marca de tiempo.
 */
export function crearDomainEvent(params: {
  eventName: string;
  aggregateId: string;
  contexto: ContextoDelimitado;
  payload?: Record<string, unknown>;
}): DomainEvent {
  return Object.freeze({
    eventId: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    eventName: params.eventName,
    occurredOnIso: new Date().toISOString(),
    aggregateId: params.aggregateId,
    contexto: params.contexto,
    payload: Object.freeze({ ...(params.payload ?? {}) }),
  });
}
