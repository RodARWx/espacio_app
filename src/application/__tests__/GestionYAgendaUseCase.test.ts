import { describe, expect, it } from "vitest";
import { PublicarInmuebleUseCase } from "@/application/gestion-verificacion/PublicarInmuebleUseCase";
import { VerificarInmuebleUseCase } from "@/application/gestion-verificacion/VerificarInmuebleUseCase";
import { AgendaRepository } from "@/domain/agendamiento-visitas/AgendaRepository";
import { AgendaService } from "@/domain/agendamiento-visitas/AgendaService";
import { FranjaHoraria } from "@/domain/agendamiento-visitas/FranjaHoraria";
import { SolicitudVisita } from "@/domain/agendamiento-visitas/SolicitudVisita";
import { InmuebleRepository } from "@/domain/busqueda-catalogo/InmuebleRepository";
import { CroquisReferencial } from "@/domain/gestion-verificacion/CroquisReferencial";
import { DimensionReferencial } from "@/domain/gestion-verificacion/DimensionReferencial";
import { Inmueble } from "@/domain/gestion-verificacion/Inmueble";
import { DomainRuleViolationException } from "@/domain/shared/DomainRuleViolationException";

class StubInmuebleRepository implements InmuebleRepository {
  private readonly store = new Map<string, Inmueble>();

  constructor(iniciales: Inmueble[] = []) {
    for (const inm of iniciales) {
      this.store.set(inm.id, inm);
    }
  }

  obtenerTodos(): Inmueble[] {
    return Array.from(this.store.values());
  }

  obtenerPorId(id: string): Inmueble | undefined {
    return this.store.get(id);
  }

  guardar(inmueble: Inmueble): void {
    this.store.set(inmueble.id, inmueble);
  }
}

class StubAgendaRepository implements AgendaRepository {
  private readonly franjas = new Map<string, FranjaHoraria>();
  private readonly solicitudes = new Map<string, SolicitudVisita>();

  constructor(franjas: FranjaHoraria[] = [], solicitudes: SolicitudVisita[] = []) {
    franjas.forEach((f) => this.franjas.set(f.id, f));
    solicitudes.forEach((s) => this.solicitudes.set(s.id, s));
  }

  obtenerFranjasPorInmueble(inmuebleId: string): FranjaHoraria[] {
    return this.obtenerTodasLasFranjas().filter((f) => f.inmuebleId === inmuebleId);
  }

  obtenerTodasLasFranjas(): FranjaHoraria[] {
    return Array.from(this.franjas.values());
  }

  obtenerFranjaPorId(id: string): FranjaHoraria | undefined {
    return this.franjas.get(id);
  }

  obtenerTodasLasSolicitudes(): SolicitudVisita[] {
    return Array.from(this.solicitudes.values());
  }

  obtenerSolicitudPorId(id: string): SolicitudVisita | undefined {
    return this.solicitudes.get(id);
  }

  guardarSolicitud(solicitud: SolicitudVisita): void {
    this.solicitudes.set(solicitud.id, solicitud);
  }

  guardarFranja(franja: FranjaHoraria): void {
    this.franjas.set(franja.id, franja);
  }
}

function crearDimensionStub(): DimensionReferencial {
  return new DimensionReferencial({
    areaUtilM2: 58,
    largoM: 10,
    anchoM: 5.8,
    ambientes: [{ nombre: "Salón principal", largoM: 7.5, anchoM: 5.8, areaM2: 43.5 }],
  });
}

function crearCroquisStub(): CroquisReferencial {
  return new CroquisReferencial({
    descripcionDistribucion: "Planta libre con baño privado.",
    zonas: [
      {
        etiqueta: "Salón",
        xPorcentaje: 5,
        yPorcentaje: 10,
        anchoPorcentaje: 90,
        altoPorcentaje: 80,
        medidaTexto: "58 m²",
      },
    ],
  });
}

describe("Casos de Uso de Aplicación: Gestión y Agenda (EAS-18)", () => {
  it("CU-01 / RN-03 / RN-09: PublicarInmuebleUseCase persiste un Inmueble válido y rechaza spam", () => {
    const repo = new StubInmuebleRepository();
    const useCase = new PublicarInmuebleUseCase(repo);

    const publicado = useCase.ejecutar({
      id: "inm-app-1",
      titulo: "Local Peluquería La Carolina",
      descripcion: "Local con 3 estaciones y baño propio",
      tipoInmueble: "COMERCIAL",
      canonMensualUsd: 550,
      sector: "La Carolina, Quito",
      direccion: "Av. Shyris y Portugal",
      coordenadas: { latitud: -0.18, longitud: -78.48 },
      propietarioId: "prop-1",
      contactoPropietario: {
        nombreCompleto: "Elena Vásquez",
        telefono: "0994128890",
        correoElectronico: "elena@espacio.ec",
      },
      banoPropio: true,
      amenidades: ["Baño privado"],
      dimensionReferencial: crearDimensionStub(),
      croquisReferencial: crearCroquisStub(),
      verificacionAnunciante: {
        propietarioId: "prop-1",
        documentoIdentidad: "1718456920",
        identidadComprobada: true,
        esPublicidadComercialExterna: false,
      },
      codigoQR: { token: "ESP-APP-1", urlDirecta: "/?inmueble=inm-app-1" },
    });

    expect(publicado.estadoPublicacion).toBe("PUBLICADO");
    expect(repo.obtenerPorId("inm-app-1")).toBeDefined();

    expect(() =>
      useCase.ejecutar({
        id: "inm-app-spam",
        titulo: "Propaganda externa",
        descripcion: "Spam comercial",
        tipoInmueble: "COMERCIAL",
        canonMensualUsd: 100,
        sector: "Quito",
        direccion: "Av. 10 de Agosto",
        coordenadas: { latitud: -0.18, longitud: -78.48 },
        propietarioId: "prop-2",
        contactoPropietario: {
          nombreCompleto: "Spam",
          telefono: "0990000000",
          correoElectronico: "spam@espacio.ec",
        },
        banoPropio: false,
        amenidades: [],
        dimensionReferencial: crearDimensionStub(),
        croquisReferencial: crearCroquisStub(),
        verificacionAnunciante: {
          propietarioId: "prop-2",
          documentoIdentidad: "1700000000",
          identidadComprobada: true,
          esPublicidadComercialExterna: true,
        },
        codigoQR: { token: "ESP-SPAM", urlDirecta: "/?inmueble=inm-app-spam" },
      })
    ).toThrow(DomainRuleViolationException);
  });

  it("CU-04 / RN-07: VerificarInmuebleUseCase solo permite verificar o pausar al Administrador", () => {
    const repo = new StubInmuebleRepository();
    const publicar = new PublicarInmuebleUseCase(repo);
    const verificar = new VerificarInmuebleUseCase(repo);

    publicar.ejecutar({
      id: "inm-app-2",
      titulo: "Departamento Iñaquito",
      descripcion: "2 dormitorios con medidas verificables",
      tipoInmueble: "VIVIENDA",
      canonMensualUsd: 490,
      sector: "Iñaquito, Quito",
      direccion: "Av. Naciones Unidas",
      coordenadas: { latitud: -0.174, longitud: -78.486 },
      propietarioId: "prop-1",
      contactoPropietario: {
        nombreCompleto: "Marco Villalba",
        telefono: "0987651122",
        correoElectronico: "marco@espacio.ec",
      },
      banoPropio: true,
      amenidades: ["Parqueadero"],
      dimensionReferencial: crearDimensionStub(),
      croquisReferencial: crearCroquisStub(),
      verificacionAnunciante: {
        propietarioId: "prop-1",
        documentoIdentidad: "1709988776",
        identidadComprobada: true,
        esPublicidadComercialExterna: false,
      },
      codigoQR: { token: "ESP-APP-2", urlDirecta: "/?inmueble=inm-app-2" },
    });

    expect(() =>
      verificar.ejecutar({
        inmuebleId: "inm-app-2",
        rolEjecutor: "PROPIETARIO",
        accion: "VERIFICAR",
      })
    ).toThrow(DomainRuleViolationException);

    const verificado = verificar.ejecutar({
      inmuebleId: "inm-app-2",
      rolEjecutor: "ADMINISTRADOR",
      accion: "VERIFICAR",
    });
    expect(verificado.estadoPublicacion).toBe("VERIFICADO");
  });

  it("CU-03 / RN-01 / RN-05: Flujo de Agenda con AgendaRepository stub bloquea franja y libera contacto al confirmar", () => {
    const inmuebleRepo = new StubInmuebleRepository();
    const publicar = new PublicarInmuebleUseCase(inmuebleRepo);
    const inmueble = publicar.ejecutar({
      id: "inm-agenda-1",
      titulo: "Local La Carolina",
      descripcion: "Ideal peluquería",
      tipoInmueble: "COMERCIAL",
      canonMensualUsd: 550,
      sector: "La Carolina",
      direccion: "Av. Amazonas",
      coordenadas: { latitud: -0.18, longitud: -78.48 },
      propietarioId: "prop-1",
      contactoPropietario: {
        nombreCompleto: "Elena Vásquez",
        telefono: "0994128890",
        correoElectronico: "elena@espacio.ec",
      },
      banoPropio: true,
      amenidades: [],
      dimensionReferencial: crearDimensionStub(),
      croquisReferencial: crearCroquisStub(),
      verificacionAnunciante: {
        propietarioId: "prop-1",
        documentoIdentidad: "1718456920",
        identidadComprobada: true,
        esPublicidadComercialExterna: false,
      },
      codigoQR: { token: "ESP-AG-1", urlDirecta: "/?inmueble=inm-agenda-1" },
    });

    const franja = new FranjaHoraria({
      id: "fr-app-1",
      inmuebleId: inmueble.id,
      fechaIso: "2026-12-01",
      horaInicio: "15:00",
      horaFin: "16:00",
      bloqueada: false,
    });
    const agendaRepo = new StubAgendaRepository([franja]);
    const agendaService = new AgendaService();

    const solicitud = agendaService.crearSolicitudVisita({
      id: "sol-app-1",
      inmueble,
      arrendatarioId: "arr-1",
      arrendatarioNombre: "Lucía",
      franjaHoraria: franja,
      solicitudesExistentes: agendaRepo.obtenerTodasLasSolicitudes(),
      ahora: new Date("2026-12-01T10:00:00"),
    });
    agendaRepo.guardarSolicitud(solicitud);

    expect(agendaService.obtenerContactoSiConfirmada(solicitud, inmueble)).toBeNull();

    agendaService.confirmarSolicitudVisita({
      solicitudObjetivo: solicitud,
      franjaObjetivo: franja,
      todasLasSolicitudes: agendaRepo.obtenerTodasLasSolicitudes(),
      todasLasFranjas: agendaRepo.obtenerTodasLasFranjas(),
    });
    agendaRepo.guardarSolicitud(solicitud);
    agendaRepo.guardarFranja(franja);

    expect(franja.bloqueada).toBe(true);
    expect(agendaService.obtenerContactoSiConfirmada(solicitud, inmueble)).toEqual(
      inmueble.contactoPropietario
    );
  });
});
