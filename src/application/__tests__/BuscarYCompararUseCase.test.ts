import { describe, expect, it } from "vitest";
import { BuscarInmueblesUseCase } from "@/application/busqueda-catalogo/BuscarInmueblesUseCase";
import { CompararInmueblesUseCase } from "@/application/busqueda-catalogo/CompararInmueblesUseCase";
import { InmuebleRepository } from "@/domain/busqueda-catalogo/InmuebleRepository";
import { CroquisReferencial } from "@/domain/gestion-verificacion/CroquisReferencial";
import { DimensionReferencial } from "@/domain/gestion-verificacion/DimensionReferencial";
import { Inmueble } from "@/domain/gestion-verificacion/Inmueble";
import { DomainRuleViolationException } from "@/domain/shared/DomainRuleViolationException";

class StubInmuebleRepository implements InmuebleRepository {
  constructor(private readonly items: Inmueble[]) {}

  obtenerTodos(): Inmueble[] {
    return [...this.items];
  }

  obtenerPorId(id: string): Inmueble | undefined {
    return this.items.find((item) => item.id === id);
  }

  guardar(inmueble: Inmueble): void {
    const idx = this.items.findIndex((item) => item.id === inmueble.id);
    if (idx >= 0) {
      this.items[idx] = inmueble;
    } else {
      this.items.push(inmueble);
    }
  }
}

function crearInmuebleStub(params: {
  id: string;
  canonMensualUsd: number;
  largoM: number;
  anchoM: number;
}): Inmueble {
  const area = Number((params.largoM * params.anchoM).toFixed(2));
  return new Inmueble({
    id: params.id,
    titulo: `Inmueble ${params.id}`,
    descripcion: "Espacio de prueba para capa de aplicación",
    tipoInmueble: "COMERCIAL",
    canonMensualUsd: params.canonMensualUsd,
    sector: "La Carolina, Quito",
    direccion: "Av. Shyris",
    coordenadas: { latitud: -0.1806, longitud: -78.4849 },
    propietarioId: "prop-1",
    contactoPropietario: {
      nombreCompleto: "Elena Vásquez",
      telefono: "0990001122",
      correoElectronico: "elena@espacio.ec",
    },
    banoPropio: true,
    amenidades: ["Baño propio"],
    imagenesUrl: [],
    dimensionReferencial: new DimensionReferencial({
      areaUtilM2: area,
      largoM: params.largoM,
      anchoM: params.anchoM,
      ambientes: [{ nombre: "Salón", largoM: params.largoM, anchoM: params.anchoM, areaM2: area }],
    }),
    croquisReferencial: new CroquisReferencial({
      descripcionDistribucion: "Planta única verificable.",
      zonas: [
        {
          etiqueta: "Salón",
          xPorcentaje: 5,
          yPorcentaje: 5,
          anchoPorcentaje: 90,
          altoPorcentaje: 90,
          medidaTexto: `${params.largoM}m × ${params.anchoM}m`,
        },
      ],
    }),
    verificacionAnunciante: {
      propietarioId: "prop-1",
      documentoIdentidad: "1712345678",
      identidadComprobada: true,
      esPublicidadComercialExterna: false,
    },
    estadoPublicacion: "VERIFICADO",
    codigoQR: {
      token: `QR-${params.id}`,
      urlDirecta: `/?inmueble=${params.id}`,
    },
  });
}

describe("Casos de Uso de Aplicación - Búsqueda y Comparación (CU-02 / RN-10)", () => {
  it("BuscarInmueblesUseCase filtra por dimensiones mínimas y respeta RN-10", () => {
    const pequeno = crearInmuebleStub({ id: "inm-1", canonMensualUsd: 400, largoM: 5, anchoM: 4 });
    const amplio = crearInmuebleStub({ id: "inm-2", canonMensualUsd: 600, largoM: 10, anchoM: 6 });
    const repo = new StubInmuebleRepository([pequeno, amplio]);
    const useCase = new BuscarInmueblesUseCase(repo);

    const res = useCase.ejecutar({
      centro: { latitud: -0.1806, longitud: -78.4849 },
      radioMetros: 3000,
      pagina: 1,
      tamanoLote: 10,
      largoMinimoM: 8,
      anchoMinimoM: 5,
    });

    expect(res.totalCoincidencias).toBe(1);
    expect(res.inmuebles[0].inmueble.id).toBe("inm-2");

    expect(() =>
      useCase.ejecutar({
        centro: { latitud: -0.1806, longitud: -78.4849 },
        radioMetros: 3000,
        pagina: 1,
        tamanoLote: 15,
      })
    ).toThrow(DomainRuleViolationException);
  });

  it("CompararInmueblesUseCase contrasta dos Inmueble del repositorio y valida existencia", () => {
    const a = crearInmuebleStub({ id: "inm-a", canonMensualUsd: 500, largoM: 10, anchoM: 5 });
    const b = crearInmuebleStub({ id: "inm-b", canonMensualUsd: 700, largoM: 10, anchoM: 7 });
    const repo = new StubInmuebleRepository([a, b]);
    const useCase = new CompararInmueblesUseCase(repo);

    const resultado = useCase.ejecutar("inm-a", "inm-b");
    expect(resultado.precioPorM2A).toBe(10);
    expect(resultado.precioPorM2B).toBe(10);
    expect(resultado.mayorSuperficieUtilId).toBe("inm-b");

    expect(() => useCase.ejecutar("inm-a", "no-existe")).toThrow(DomainRuleViolationException);
  });
});
