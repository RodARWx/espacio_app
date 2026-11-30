import { describe, expect, it } from "vitest";
import { AgendaRepository } from "@/domain/agendamiento-visitas/AgendaRepository";
import { FranjaHoraria } from "@/domain/agendamiento-visitas/FranjaHoraria";
import { SolicitudVisita } from "@/domain/agendamiento-visitas/SolicitudVisita";
import { InMemoryAgendaRepository } from "@/infrastructure/repositories/InMemoryAgendaRepository";

function crearFranjaEjemplo(id: string, inmuebleId = "inm-ejemplo"): FranjaHoraria {
  return new FranjaHoraria({
    id,
    inmuebleId,
    fechaIso: "2026-12-10",
    horaInicio: "10:00",
    horaFin: "11:00",
    bloqueada: false,
  });
}

function crearSolicitudEjemplo(id: string, franjaHorariaId: string): SolicitudVisita {
  return new SolicitudVisita({
    id,
    inmuebleId: "inm-ejemplo",
    arrendatarioId: "arr-ejemplo",
    arrendatarioNombre: "Lucía Ejemplo",
    propietarioId: "prop-ejemplo",
    franjaHorariaId,
    estado: "SOLICITADA",
    creadaEnIso: "2026-12-01T08:00:00Z",
  });
}

describe("InMemoryAgendaRepository (EAS-15)", () => {
  it("inicializa franjas y solicitudes desde los datos semilla oficiales", () => {
    const repositorio: AgendaRepository = new InMemoryAgendaRepository();

    const franjas = repositorio.obtenerTodasLasFranjas();
    expect(franjas.map((franja) => franja.id)).toEqual(
      expect.arrayContaining(["fr-101", "fr-102", "fr-201", "fr-301"])
    );
    expect(repositorio.obtenerFranjasPorInmueble("inm-carolina-01")).toHaveLength(2);
    expect(repositorio.obtenerFranjaPorId("fr-102")?.horaInicio).toBe("15:00");
    expect(repositorio.obtenerFranjaPorId("fr-inexistente")).toBeUndefined();

    expect(repositorio.obtenerTodasLasSolicitudes().map((solicitud) => solicitud.id)).toEqual(
      expect.arrayContaining(["sol-demo-1"])
    );
    expect(repositorio.obtenerSolicitudPorId("sol-demo-1")?.estado).toBe("SOLICITADA");
    expect(repositorio.obtenerSolicitudPorId("sol-inexistente")).toBeUndefined();
  });

  it("guarda y reemplaza franjas y solicitudes por identificador", () => {
    const repositorio = new InMemoryAgendaRepository([], []);
    expect(repositorio.obtenerTodasLasFranjas()).toHaveLength(0);
    expect(repositorio.obtenerTodasLasSolicitudes()).toHaveLength(0);

    repositorio.guardarFranja(crearFranjaEjemplo("fr-nueva"));
    expect(repositorio.obtenerFranjaPorId("fr-nueva")?.bloqueada).toBe(false);

    repositorio.guardarFranja(
      new FranjaHoraria({
        id: "fr-nueva",
        inmuebleId: "inm-ejemplo",
        fechaIso: "2026-12-10",
        horaInicio: "10:00",
        horaFin: "11:00",
        bloqueada: true,
      })
    );
    expect(repositorio.obtenerTodasLasFranjas()).toHaveLength(1);
    expect(repositorio.obtenerFranjaPorId("fr-nueva")?.bloqueada).toBe(true);

    repositorio.guardarSolicitud(crearSolicitudEjemplo("sol-nueva", "fr-nueva"));
    expect(repositorio.obtenerSolicitudPorId("sol-nueva")?.estado).toBe("SOLICITADA");

    repositorio.guardarSolicitud(
      new SolicitudVisita({
        id: "sol-nueva",
        inmuebleId: "inm-ejemplo",
        arrendatarioId: "arr-ejemplo",
        arrendatarioNombre: "Lucía Ejemplo",
        propietarioId: "prop-ejemplo",
        franjaHorariaId: "fr-nueva",
        estado: "CANCELADA",
        creadaEnIso: "2026-12-01T08:00:00Z",
      })
    );
    expect(repositorio.obtenerTodasLasSolicitudes()).toHaveLength(1);
    expect(repositorio.obtenerSolicitudPorId("sol-nueva")?.estado).toBe("CANCELADA");
  });

  it("acepta colecciones iniciales personalizadas sin depender de los datos semilla", () => {
    const franja = crearFranjaEjemplo("fr-personalizada", "inm-personalizado");
    const solicitud = crearSolicitudEjemplo("sol-personalizada", "fr-personalizada");
    const repositorio = new InMemoryAgendaRepository([franja], [solicitud]);

    expect(repositorio.obtenerTodasLasFranjas()).toEqual([franja]);
    expect(repositorio.obtenerFranjasPorInmueble("inm-carolina-01")).toHaveLength(0);
    expect(repositorio.obtenerTodasLasSolicitudes()).toEqual([solicitud]);
  });
});
