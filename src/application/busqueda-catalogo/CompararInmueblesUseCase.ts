import {
  ComparadorEspacialService,
  ResultadoComparacionEspacial,
} from "@/domain/busqueda-catalogo/ComparadorEspacialService";
import { InmuebleRepository } from "@/domain/busqueda-catalogo/InmuebleRepository";
import { DomainRuleViolationException } from "@/domain/shared/DomainRuleViolationException";

/**
 * Caso de Uso de Aplicación: Comparación espacial lado a lado entre dos Inmueble (CU-02).
 */
export class CompararInmueblesUseCase {
  private readonly comparadorService = new ComparadorEspacialService();

  constructor(private readonly inmuebleRepository: InmuebleRepository) {}

  public ejecutar(inmuebleAId: string, inmuebleBId: string): ResultadoComparacionEspacial {
    const inmuebleA = this.inmuebleRepository.obtenerPorId(inmuebleAId);
    const inmuebleB = this.inmuebleRepository.obtenerPorId(inmuebleBId);

    if (!inmuebleA || !inmuebleB) {
      throw new DomainRuleViolationException(
        "RN-03",
        "Ambos Inmueble deben existir en el catálogo para ejecutar la comparación técnica."
      );
    }

    return this.comparadorService.comparar(inmuebleA, inmuebleB);
  }
}
