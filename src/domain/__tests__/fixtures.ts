import { CroquisReferencial } from "@/domain/gestion-verificacion/CroquisReferencial";
import { DimensionReferencial } from "@/domain/gestion-verificacion/DimensionReferencial";
import { Inmueble } from "@/domain/gestion-verificacion/Inmueble";

export function crearDimensionEjemplo(): DimensionReferencial {
  return new DimensionReferencial({
    areaUtilM2: 58,
    largoM: 10,
    anchoM: 5.8,
    ambientes: [
      { nombre: "Área principal", largoM: 7.5, anchoM: 5.8, areaM2: 43.5 },
      { nombre: "Baño privado", largoM: 2.5, anchoM: 2.0, areaM2: 5.0 },
    ],
  });
}

export function crearCroquisEjemplo(): CroquisReferencial {
  return new CroquisReferencial({
    descripcionDistribucion: "Planta libre con recepción frontal y baño privado al fondo.",
    zonas: [
      {
        etiqueta: "Área de atención",
        xPorcentaje: 5,
        yPorcentaje: 10,
        anchoPorcentaje: 65,
        altoPorcentaje: 80,
        medidaTexto: "7.5m × 5.8m",
      },
      {
        etiqueta: "Baño",
        xPorcentaje: 72,
        yPorcentaje: 10,
        anchoPorcentaje: 23,
        altoPorcentaje: 35,
        medidaTexto: "2.5m × 2.0m",
      },
    ],
  });
}

export function crearInmuebleBase(
  overrides: Partial<ConstructorParameters<typeof Inmueble>[0]> = {}
): Inmueble {
  return new Inmueble({
    id: "inm-test-1",
    titulo: "Local comercial La Carolina",
    descripcion: "Ideal para peluquería o estudio",
    tipoInmueble: "COMERCIAL",
    canonMensualUsd: 550,
    sector: "La Carolina, Quito",
    direccion: "Av. Amazonas y República",
    coordenadas: { latitud: -0.180653, longitud: -78.484942 },
    propietarioId: "prop-1",
    contactoPropietario: {
      nombreCompleto: "Carlos Mendoza",
      telefono: "0991234567",
      correoElectronico: "carlos@espacio.ec",
    },
    banoPropio: true,
    amenidades: ["Agua potable", "Medidor independiente"],
    imagenesUrl: [],
    dimensionReferencial: crearDimensionEjemplo(),
    croquisReferencial: crearCroquisEjemplo(),
    verificacionAnunciante: {
      propietarioId: "prop-1",
      documentoIdentidad: "1712345678",
      identidadComprobada: true,
      esPublicidadComercialExterna: false,
    },
    estadoPublicacion: "BORRADOR",
    codigoQR: {
      token: "QR-TEST-01",
      urlDirecta: "/?inmueble=inm-test-1",
    },
    ...overrides,
  });
}
