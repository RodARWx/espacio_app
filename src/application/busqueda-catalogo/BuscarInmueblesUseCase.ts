import {
  BusquedaGeoespacialService,
  FiltroGeoespacial,
  ResultadoCargaPaginada,
} from "@/domain/busqueda-catalogo/BusquedaGeoespacialService";
import { InmuebleRepository } from "@/domain/busqueda-catalogo/InmuebleRepository";

export interface BuscarInmueblesInput extends FiltroGeoespacial {
  largoMinimoM?: number;
  anchoMinimoM?: number;
}

/**
 * Caso de Uso de Aplicación: Búsqueda geoespacial y dimensional de Inmueble (CU-02 / RN-10).
 * Orquesta el repositorio de inmuebles y el servicio de dominio sin acoplarse al framework UI.
 */
export class BuscarInmueblesUseCase {
  private readonly busquedaService = new BusquedaGeoespacialService();

  constructor(private readonly inmuebleRepository: InmuebleRepository) {}

  public ejecutar(input: BuscarInmueblesInput): ResultadoCargaPaginada {
    const catalogo = this.inmuebleRepository.obtenerTodos();
    const resultadoGeo = this.busquedaService.buscar(catalogo, input);

    if (input.largoMinimoM === undefined && input.anchoMinimoM === undefined) {
      return resultadoGeo;
    }

    const filtradosDimensionales = resultadoGeo.inmuebles.filter(({ inmueble }) => {
      const dim = inmueble.dimensionReferencial;
      if (!dim) return false;
      const cumpleLargo =
        input.largoMinimoM === undefined || dim.largoM >= input.largoMinimoM;
      const cumpleAncho =
        input.anchoMinimoM === undefined || dim.anchoM >= input.anchoMinimoM;
      return cumpleLargo && cumpleAncho;
    });

    return {
      ...resultadoGeo,
      inmuebles: filtradosDimensionales,
      totalCoincidencias: filtradosDimensionales.length,
    };
  }
}
