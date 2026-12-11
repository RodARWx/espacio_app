import { CatalogoLecturaRepository } from "@/domain/busqueda-catalogo/CatalogoLecturaRepository";
import { InmuebleCatalogoLecturaJSON } from "@/domain/busqueda-catalogo/CatalogoLecturaDTO";
import { InmuebleRepository } from "@/domain/busqueda-catalogo/InmuebleRepository";
import { Inmueble } from "@/domain/gestion-verificacion/Inmueble";
import { DomainEvent } from "@/domain/shared/DomainEvent";

/**
 * Proyector / Event Handler de Aplicación (PAE 8):
 * Sincroniza de forma idempotente el Read Store desnormalizado a partir de los
 * Eventos de Dominio emitidos por el agregado Inmueble en el Write Store.
 */
export class SincronizarCatalogoLecturaHandler {
  constructor(
    private readonly inmuebleWriteRepository: InmuebleRepository,
    private readonly catalogoReadRepository: CatalogoLecturaRepository
  ) {}

  public manejar(evento: DomainEvent): void {
    if (evento.eventName === "InmueblePausadoPorSpam") {
      this.catalogoReadRepository.eliminarPorId(evento.aggregateId);
      return;
    }

    if (
      evento.eventName === "InmueblePublicado" ||
      evento.eventName === "InmuebleVerificado"
    ) {
      const inmueble = this.inmuebleWriteRepository.obtenerPorId(evento.aggregateId);
      if (!inmueble || !inmueble.dimensionReferencial) {
        return;
      }
      if (
        inmueble.estadoPublicacion !== "PUBLICADO" &&
        inmueble.estadoPublicacion !== "VERIFICADO"
      ) {
        this.catalogoReadRepository.eliminarPorId(inmueble.id);
        return;
      }

      const documento = this.proyectarADocumentoJSON(inmueble, evento.occurredOnIso);
      this.catalogoReadRepository.upsertTarjeta(documento);
    }
  }

  public manejarLote(eventos: DomainEvent[]): void {
    for (const evento of eventos) {
      this.manejar(evento);
    }
  }

  private proyectarADocumentoJSON(
    inmueble: Inmueble,
    actualizadoEnIso: string
  ): InmuebleCatalogoLecturaJSON {
    const dim = inmueble.dimensionReferencial!;
    const estado =
      inmueble.estadoPublicacion === "VERIFICADO" ? "VERIFICADO" : "PUBLICADO";

    return {
      id: inmueble.id,
      titulo: inmueble.titulo,
      tipoInmueble: inmueble.tipoInmueble,
      sector: inmueble.sector,
      canonMensualUsd: inmueble.canonMensualUsd,
      precioPorM2Util: inmueble.precioPorM2Util,
      areaUtilM2: dim.areaUtilM2,
      largoM: dim.largoM,
      anchoM: dim.anchoM,
      banoPropio: inmueble.banoPropio,
      actividadSugerida: inmueble.actividadSugerida,
      estadoPublicacion: estado,
      codigoQrToken: inmueble.codigoQR.token,
      ubicacionGeo: {
        type: "Point",
        coordinates: [inmueble.coordenadas.longitud, inmueble.coordenadas.latitud],
      },
      textoIndexado: `${inmueble.titulo} ${inmueble.sector} ${inmueble.descripcion} ${
        inmueble.actividadSugerida ?? ""
      }`.toLowerCase(),
      actualizadoEnIso,
    };
  }
}
