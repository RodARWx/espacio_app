import { describe, expect, it } from "vitest";
import { ConfirmarVisitaUseCase } from "@/application/agendamiento-visitas/ConfirmarVisitaUseCase";
import { SolicitarVisitaUseCase } from "@/application/agendamiento-visitas/SolicitarVisitaUseCase";
import { AgendaRepository } from "@/domain/agendamiento-visitas/AgendaRepository";
import { AgendaService } from "@/domain/agendamiento-visitas/AgendaService";
import { FranjaHoraria } from "@/domain/agendamiento-visitas/FranjaHoraria";
import { SolicitudVisita } from "@/domain/agendamiento-visitas/SolicitudVisita";
import { InmuebleRepository } from "@/domain/busqueda-catalogo/InmuebleRepository";
import { DomainRuleViolationException } from "@/domain/shared/DomainRuleViolationException";
import { Inmueble } from "@/domain/gestion-verificacion/Inmueble";
import {
  crearCatalogoInicial,
  crearFranjasIniciales,
  crearSolicitudesIniciales,
} from "@/infrastructure/seed/datosIniciales";

class StubInmuebleRepository implements InmuebleRepository {
  constructor(private readonly items: Inmueble[]) {}

  obtenerTodos(): Inmueble[] {
    return [...this.items];
  }

  obtenerPorId(id: string): Inmueble | undefined {
    return this.items.find((inmueble) => inmueble.id === id);
  }

  guardar(inmueble: Inmueble): void {
    const indice = this.items.findIndex((item) => item.id === inmueble.id);
    if (indice >= 0) this.items[indice] = inmueble;
    else this.items.push(inmueble);
  }
}

class StubAgendaRepository implements AgendaRepository {
  constructor(
    private readonly franjas: FranjaHoraria[],
    private readonly solicitudes: SolicitudVisita[]
  ) {}

  obtenerFranjasPorInmueble(inmuebleId: string): FranjaHoraria[] {
    return this.franjas.filter((franja) => franja.inmuebleId === inmuebleId);
  }

  obtenerTodasLasFranjas(): FranjaHoraria[] {
    return [...this.franjas];
  }

  obtenerFranjaPorId(id: string): FranjaHoraria | undefined {
    return this.franjas.find((franja) => franja.id === id);
  }

  obtenerTodasLasSolicitudes(): SolicitudVisita[] {
    return [...this.solicitudes];
  }

  obtenerSolicitudPorId(id: string): SolicitudVisita | undefined {
    return this.solicitudes.find((solicitud) => solicitud.id === id);
  }

  guardarSolicitud(solicitud: SolicitudVisita): void {
    const indice = this.solicitudes.findIndex((item) => item.id === solicitud.id);
    if (indice >= 0) this.solicitudes[indice] = solicitud;
    else this.solicitudes.push(solicitud);
  }

  guardarFranja(franja: FranjaHoraria): void {
    const indice = this.franjas.findIndex((item) => item.id === franja.id);
    if (indice >= 0) this.franjas[indice] = franja;
    else this.franjas.push(franja);
  }
}

function crearSolicitudActiva(id: string, arrendatarioId: string): SolicitudVisita {
  return new SolicitudVisita({
    id,
    inmuebleId: "inm-carolina-01",
    arrendatarioId,
    arrendatarioNombre: "Arrendatario de prueba",
    propietarioId: "prop-demo",
    franjaHorariaId: "fr-101",
    estado: "SOLICITADA",
    creadaEnIso: "2026-11-27T09:00:00Z",
  });
}

describe("Casos de Uso de Aplicación - Agendamiento de Visitas (CU-03)", () => {
  it("SolicitarVisitaUseCase persiste la solicitud y respeta RN-02, RN-06 y RN-08", () => {
    const inmueble = crearCatalogoInicial()[0];
    const inmuebleRepository = new StubInmuebleRepository([inmueble]);
    const agendaRepository = new StubAgendaRepository(crearFranjasIniciales(), []);
    const useCase = new SolicitarVisitaUseCase(inmuebleRepository, agendaRepository);
    const ahora = new Date("2026-11-28T06:00:00Z");

    const solicitud = useCase.ejecutar({
      id: "sol-usecase-1",
      inmuebleId: inmueble.id,
      arrendatarioId: "arr-nuevo",
      arrendatarioNombre: "Lucía Verificado",
      franjaHorariaId: "fr-101",
      notaArrendatario: "Visita para medir el local.",
      ahora,
    });

    expect(solicitud.estado).toBe("SOLICITADA");
    expect(solicitud.franjaHorariaId).toBe("fr-101");
    expect(solicitud.creadaEnIso).toBe(ahora.toISOString());
    expect(agendaRepository.obtenerSolicitudPorId("sol-usecase-1")).toBe(solicitud);

    expect(() =>
      useCase.ejecutar({
        id: "sol-propietario",
        inmuebleId: inmueble.id,
        arrendatarioId: inmueble.propietarioId,
        arrendatarioNombre: "Propietario",
        franjaHorariaId: "fr-101",
        ahora,
      })
    ).toThrow(DomainRuleViolationException);

    expect(() =>
      useCase.ejecutar({
        id: "sol-tardia",
        inmuebleId: inmueble.id,
        arrendatarioId: "arr-nuevo",
        arrendatarioNombre: "Lucía Verificado",
        franjaHorariaId: "fr-101",
        ahora: new Date("2026-11-28T13:30:00Z"),
      })
    ).toThrow(DomainRuleViolationException);

    const lleno = new StubAgendaRepository(crearFranjasIniciales(), [
      crearSolicitudActiva("sol-a", "arr-nuevo"),
      crearSolicitudActiva("sol-b", "arr-nuevo"),
      crearSolicitudActiva("sol-c", "arr-nuevo"),
    ]);
    expect(() =>
      new SolicitarVisitaUseCase(inmuebleRepository, lleno).ejecutar({
        id: "sol-cuarta",
        inmuebleId: inmueble.id,
        arrendatarioId: "arr-nuevo",
        arrendatarioNombre: "Lucía Verificado",
        franjaHorariaId: "fr-101",
        ahora,
      })
    ).toThrow(DomainRuleViolationException);
  });

  it("ConfirmarVisitaUseCase confirma, bloquea la franja y habilita el contacto (RN-01/RN-04/RN-05)", () => {
    const inmueble = crearCatalogoInicial()[0];
    const franjas = crearFranjasIniciales();
    const solicitudes = crearSolicitudesIniciales();
    const agendaRepository = new StubAgendaRepository(franjas, solicitudes);
    const useCase = new ConfirmarVisitaUseCase(agendaRepository);

    const confirmada = useCase.ejecutar({ solicitudId: "sol-demo-1" });

    expect(confirmada.estado).toBe("CONFIRMADA");
    expect(agendaRepository.obtenerSolicitudPorId("sol-demo-1")?.estado).toBe("CONFIRMADA");
    expect(agendaRepository.obtenerFranjaPorId("fr-102")?.bloqueada).toBe(true);
    expect(new AgendaService().obtenerContactoSiConfirmada(confirmada, inmueble)).toEqual(
      inmueble.contactoPropietario
    );

    expect(() => useCase.ejecutar({ solicitudId: "sol-inexistente" })).toThrow(
      DomainRuleViolationException
    );
  });

  it("ConfirmarVisitaUseCase rechaza un solapamiento RN-01 sin persistir la transición", () => {
    const franjaConfirmada = new FranjaHoraria({
      id: "fr-confirmada-usecase",
      inmuebleId: "inm-carolina-01",
      fechaIso: "2026-11-29",
      horaInicio: "10:00",
      horaFin: "11:00",
      bloqueada: false,
    });
    const franjaSolapada = new FranjaHoraria({
      id: "fr-solapada-usecase",
      inmuebleId: "inm-carolina-01",
      fechaIso: "2026-11-29",
      horaInicio: "10:30",
      horaFin: "11:30",
      bloqueada: false,
    });
    const otraSolicitud = new SolicitudVisita({
      id: "sol-otra-confirmada",
      inmuebleId: "inm-carolina-01",
      arrendatarioId: "arr-otro",
      arrendatarioNombre: "Otro arrendatario",
      propietarioId: "prop-demo",
      franjaHorariaId: franjaConfirmada.id,
      estado: "CONFIRMADA",
      creadaEnIso: "2026-11-27T09:00:00Z",
    });
    const objetivo = new SolicitudVisita({
      id: "sol-objetivo-usecase",
      inmuebleId: "inm-carolina-01",
      arrendatarioId: "arr-nuevo",
      arrendatarioNombre: "Lucía Verificado",
      propietarioId: "prop-demo",
      franjaHorariaId: franjaSolapada.id,
      estado: "SOLICITADA",
      creadaEnIso: "2026-11-27T09:30:00Z",
    });
    const agendaRepository = new StubAgendaRepository(
      [franjaConfirmada, franjaSolapada],
      [otraSolicitud, objetivo]
    );

    let error: unknown;
    try {
      new ConfirmarVisitaUseCase(agendaRepository).ejecutar({ solicitudId: objetivo.id });
    } catch (lanzado) {
      error = lanzado;
    }

    expect(error).toBeInstanceOf(DomainRuleViolationException);
    expect((error as DomainRuleViolationException).codigoRegla).toBe("RN-01");
    expect(objetivo.estado).toBe("SOLICITADA");
    expect(franjaSolapada.bloqueada).toBe(false);
    expect(agendaRepository.obtenerSolicitudPorId(objetivo.id)).toBe(objetivo);
  });
});
