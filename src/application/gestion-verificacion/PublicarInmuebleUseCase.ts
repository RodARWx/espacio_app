import { InmuebleRepository } from "@/domain/busqueda-catalogo/InmuebleRepository";
import { CroquisReferencial } from "@/domain/gestion-verificacion/CroquisReferencial";
import { DimensionReferencial } from "@/domain/gestion-verificacion/DimensionReferencial";
import { Inmueble } from "@/domain/gestion-verificacion/Inmueble";
import {
  CodigoQR,
  ContactoDirecto,
  CoordenadasGeo,
  TipoInmueble,
  VerificacionAnunciante,
} from "@/domain/shared/UbicuoTypes";

export interface PublicarInmuebleInput {
  id: string;
  titulo: string;
  descripcion: string;
  tipoInmueble: TipoInmueble;
  canonMensualUsd: number;
  sector: string;
  direccion: string;
  coordenadas: CoordenadasGeo;
  propietarioId: string;
  contactoPropietario: ContactoDirecto;
  banoPropio: boolean;
  amenidades: string[];
  actividadSugerida?: string;
  imagenesUrl?: string[];
  dimensionReferencial?: DimensionReferencial;
  croquisReferencial?: CroquisReferencial;
  verificacionAnunciante: VerificacionAnunciante;
  codigoQR: CodigoQR;
}

/**
 * Caso de Uso de Aplicación: Publicación de Inmueble con especificación espacial (CU-01).
 * Aplica las invariantes RN-03 y RN-09 dentro del agregado Inmueble antes de persistir.
 */
export class PublicarInmuebleUseCase {
  constructor(private readonly inmuebleRepository: InmuebleRepository) {}

  public ejecutar(input: PublicarInmuebleInput): Inmueble {
    const inmueble = new Inmueble({
      id: input.id,
      titulo: input.titulo,
      descripcion: input.descripcion,
      tipoInmueble: input.tipoInmueble,
      canonMensualUsd: input.canonMensualUsd,
      sector: input.sector,
      direccion: input.direccion,
      coordenadas: input.coordenadas,
      propietarioId: input.propietarioId,
      contactoPropietario: input.contactoPropietario,
      banoPropio: input.banoPropio,
      amenidades: input.amenidades,
      actividadSugerida: input.actividadSugerida,
      imagenesUrl: input.imagenesUrl ?? [],
      dimensionReferencial: input.dimensionReferencial,
      croquisReferencial: input.croquisReferencial,
      verificacionAnunciante: input.verificacionAnunciante,
      estadoPublicacion: "BORRADOR",
      codigoQR: input.codigoQR,
    });

    inmueble.publicar();
    this.inmuebleRepository.guardar(inmueble);
    return inmueble;
  }
}
