import { InmuebleRepository } from "@/domain/busqueda-catalogo/InmuebleRepository";
import { Inmueble } from "@/domain/gestion-verificacion/Inmueble";
import { DomainRuleViolationException } from "@/domain/shared/DomainRuleViolationException";
import { RolActor } from "@/domain/shared/UbicuoTypes";

export interface VerificarInmuebleInput {
  inmuebleId: string;
  rolEjecutor: RolActor;
  accion: "VERIFICAR" | "PAUSAR_SPAM";
  motivo?: string;
}

/**
 * Caso de Uso de Aplicación: Moderación y asignación de estado VERIFICADO o PAUSADO (CU-04).
 * Protege las invariantes RN-07 y RN-09 a través del agregado Inmueble.
 */
export class VerificarInmuebleUseCase {
  constructor(private readonly inmuebleRepository: InmuebleRepository) {}

  public ejecutar(input: VerificarInmuebleInput): Inmueble {
    const inmueble = this.inmuebleRepository.obtenerPorId(input.inmuebleId);
    if (!inmueble) {
      throw new DomainRuleViolationException(
        "RN-07",
        `No existe un Inmueble registrado con identificador "${input.inmuebleId}".`
      );
    }

    if (input.accion === "VERIFICAR") {
      inmueble.verificarPorAdministrador(input.rolEjecutor);
    } else {
      inmueble.pausarPorSpam(
        input.rolEjecutor,
        input.motivo ?? "Publicidad comercial externa detectada en auditoría."
      );
    }

    this.inmuebleRepository.guardar(inmueble);
    return inmueble;
  }
}
