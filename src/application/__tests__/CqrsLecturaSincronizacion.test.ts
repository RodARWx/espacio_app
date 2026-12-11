import { describe, expect, it } from "vitest";
import { SincronizarCatalogoLecturaHandler } from "@/application/busqueda-catalogo/SincronizarCatalogoLecturaHandler";
import { PublicarInmuebleUseCase } from "@/application/gestion-verificacion/PublicarInmuebleUseCase";
import { VerificarInmuebleUseCase } from "@/application/gestion-verificacion/VerificarInmuebleUseCase";
import { CroquisReferencial } from "@/domain/gestion-verificacion/CroquisReferencial";
import { DimensionReferencial } from "@/domain/gestion-verificacion/DimensionReferencial";
import { DomainRuleViolationException } from "@/domain/shared/DomainRuleViolationException";
import { InMemoryCatalogoLecturaRepository } from "@/infrastructure/repositories/InMemoryCatalogoLecturaRepository";
import { InMemoryInmuebleRepository } from "@/infrastructure/repositories/InMemoryInmuebleRepository";

describe("CQRS Modelo de Lectura y Sincronización por Eventos (PAE 8 / EAS-21)", () => {
  it("Proyecta InmueblePublicado y InmuebleVerificado al Read Store JSON sin datos sensibles (RN-05)", () => {
    const writeRepo = new InMemoryInmuebleRepository([]);
    const readRepo = new InMemoryCatalogoLecturaRepository();
    const publicarUseCase = new PublicarInmuebleUseCase(writeRepo);
    const verificarUseCase = new VerificarInmuebleUseCase(writeRepo);
    const proyector = new SincronizarCatalogoLecturaHandler(writeRepo, readRepo);

    const publicado = publicarUseCase.ejecutar({
      id: "inm-cqrs-1",
      titulo: "Local Peluquería La Carolina",
      descripcion: "3 puestos y baño privado",
      tipoInmueble: "COMERCIAL",
      canonMensualUsd: 550,
      sector: "La Carolina, Quito",
      direccion: "Av. Shyris y Portugal",
      coordenadas: { latitud: -0.1798, longitud: -78.4832 },
      propietarioId: "prop-1",
      contactoPropietario: {
        nombreCompleto: "Elena Vásquez",
        telefono: "0994128890",
        correoElectronico: "elena@espacio.ec",
      },
      banoPropio: true,
      amenidades: ["Baño privado"],
      dimensionReferencial: new DimensionReferencial({
        areaUtilM2: 58,
        largoM: 10,
        anchoM: 5.8,
        ambientes: [{ nombre: "Salón", largoM: 10, anchoM: 5.8, areaM2: 58 }],
      }),
      croquisReferencial: new CroquisReferencial({
        descripcionDistribucion: "Planta abierta",
        zonas: [
          {
            etiqueta: "Salón",
            xPorcentaje: 5,
            yPorcentaje: 5,
            anchoPorcentaje: 90,
            altoPorcentaje: 90,
            medidaTexto: "58 m²",
          },
        ],
      }),
      verificacionAnunciante: {
        propietarioId: "prop-1",
        documentoIdentidad: "1718456920",
        identidadComprobada: true,
        esPublicidadComercialExterna: false,
      },
      codigoQR: { token: "ESP-CQRS-1", urlDirecta: "/?inmueble=inm-cqrs-1" },
    });

    proyector.manejarLote(publicado.pullDomainEvents());

    const docPublicado = readRepo.obtenerPorId("inm-cqrs-1");
    expect(docPublicado).toBeDefined();
    expect(docPublicado?.estadoPublicacion).toBe("PUBLICADO");
    expect(docPublicado?.ubicacionGeo.coordinates).toEqual([-78.4832, -0.1798]);
    expect(JSON.stringify(docPublicado)).not.toContain("0994128890");
    expect(JSON.stringify(docPublicado)).not.toContain("1718456920");

    const verificado = verificarUseCase.ejecutar({
      inmuebleId: "inm-cqrs-1",
      rolEjecutor: "ADMINISTRADOR",
      accion: "VERIFICAR",
    });
    proyector.manejarLote(verificado.pullDomainEvents());

    expect(readRepo.obtenerPorId("inm-cqrs-1")?.estadoPublicacion).toBe("VERIFICADO");
  });

  it("Retira del Read Store al emitir InmueblePausadoPorSpam (RN-09) y respeta límite RN-10", () => {
    const writeRepo = new InMemoryInmuebleRepository([]);
    const readRepo = new InMemoryCatalogoLecturaRepository();
    const publicarUseCase = new PublicarInmuebleUseCase(writeRepo);
    const verificarUseCase = new VerificarInmuebleUseCase(writeRepo);
    const proyector = new SincronizarCatalogoLecturaHandler(writeRepo, readRepo);

    const inm = publicarUseCase.ejecutar({
      id: "inm-cqrs-2",
      titulo: "Local Iñaquito",
      descripcion: "Apto comercio",
      tipoInmueble: "COMERCIAL",
      canonMensualUsd: 500,
      sector: "Iñaquito",
      direccion: "Av. Naciones Unidas",
      coordenadas: { latitud: -0.175, longitud: -78.485 },
      propietarioId: "prop-1",
      contactoPropietario: {
        nombreCompleto: "Carlos",
        telefono: "0990000000",
        correoElectronico: "c@espacio.ec",
      },
      banoPropio: true,
      amenidades: [],
      dimensionReferencial: new DimensionReferencial({
        areaUtilM2: 50,
        largoM: 10,
        anchoM: 5,
        ambientes: [{ nombre: "Local", largoM: 10, anchoM: 5, areaM2: 50 }],
      }),
      croquisReferencial: new CroquisReferencial({
        descripcionDistribucion: "Planta única",
        zonas: [
          {
            etiqueta: "Local",
            xPorcentaje: 10,
            yPorcentaje: 10,
            anchoPorcentaje: 80,
            altoPorcentaje: 80,
            medidaTexto: "50 m²",
          },
        ],
      }),
      verificacionAnunciante: {
        propietarioId: "prop-1",
        documentoIdentidad: "1712345678",
        identidadComprobada: true,
        esPublicidadComercialExterna: false,
      },
      codigoQR: { token: "ESP-CQRS-2", urlDirecta: "/?inmueble=inm-cqrs-2" },
    });
    proyector.manejarLote(inm.pullDomainEvents());

    const resultado = readRepo.buscarPaginado({
      centro: { latitud: -0.18, longitud: -78.484 },
      radioMetros: 3000,
      pagina: 1,
      tamanoLote: 10,
    });
    expect(resultado.totalCoincidencias).toBe(1);

    expect(() =>
      readRepo.buscarPaginado({
        centro: { latitud: -0.18, longitud: -78.484 },
        radioMetros: 3000,
        pagina: 1,
        tamanoLote: 11,
      })
    ).toThrow(DomainRuleViolationException);

    const pausado = verificarUseCase.ejecutar({
      inmuebleId: "inm-cqrs-2",
      rolEjecutor: "ADMINISTRADOR",
      accion: "PAUSAR_SPAM",
      motivo: "Propaganda comercial externa",
    });
    proyector.manejarLote(pausado.pullDomainEvents());

    expect(readRepo.obtenerPorId("inm-cqrs-2")).toBeUndefined();
  });
});
