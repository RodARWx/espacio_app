import { describe, expect, it } from "vitest";
import { AgendaService } from "@/domain/agendamiento-visitas/AgendaService";
import { FranjaHoraria } from "@/domain/agendamiento-visitas/FranjaHoraria";
import { SolicitudVisita } from "@/domain/agendamiento-visitas/SolicitudVisita";
import { DomainRuleViolationException } from "@/domain/shared/DomainRuleViolationException";
import { crearInmuebleBase } from "./fixtures";

describe("Dominio Agendamiento y Visitas (RN-01, RN-02, RN-05, RN-06, RN-08)", () => {
  it("RN-01: No permite confirmar dos SolicitudVisita que compartan o solapen la misma FranjaHoraria", () => {
    const agenda = new AgendaService();
    const franjaA = new FranjaHoraria({
      id: "fr-1",
      inmuebleId: "inm-1",
      fechaIso: "2026-12-01",
      horaInicio: "10:00",
      horaFin: "11:00",
      bloqueada: false,
    });
    const franjaSolapada = new FranjaHoraria({
      id: "fr-2",
      inmuebleId: "inm-1",
      fechaIso: "2026-12-01",
      horaInicio: "10:30",
      horaFin: "11:30",
      bloqueada: false,
    });

    const sol1 = new SolicitudVisita({
      id: "sol-1",
      inmuebleId: "inm-1",
      arrendatarioId: "arr-1",
      arrendatarioNombre: "Lucía",
      propietarioId: "prop-1",
      franjaHorariaId: "fr-1",
      estado: "CONFIRMADA",
      creadaEnIso: "2026-11-30T10:00:00Z",
    });

    const sol2 = new SolicitudVisita({
      id: "sol-2",
      inmuebleId: "inm-1",
      arrendatarioId: "arr-2",
      arrendatarioNombre: "Mateo",
      propietarioId: "prop-1",
      franjaHorariaId: "fr-2",
      estado: "SOLICITADA",
      creadaEnIso: "2026-11-30T11:00:00Z",
    });

    expect(() =>
      agenda.confirmarSolicitudVisita({
        solicitudObjetivo: sol2,
        franjaObjetivo: franjaSolapada,
        todasLasSolicitudes: [sol1, sol2],
        todasLasFranjas: [franjaA, franjaSolapada],
      })
    ).toThrow(DomainRuleViolationException);
  });

  it("RN-02: Impide agendar una SolicitudVisita con menos de 2 horas de anticipación", () => {
    const agenda = new AgendaService();
    const inmueble = crearInmuebleBase({ estadoPublicacion: "VERIFICADO" });
    const ahora = new Date("2026-12-01T09:00:00");
    const franjaCercana = new FranjaHoraria({
      id: "fr-cercana",
      inmuebleId: inmueble.id,
      fechaIso: "2026-12-01",
      horaInicio: "10:30",
      horaFin: "11:30",
      bloqueada: false,
    });

    expect(() =>
      agenda.crearSolicitudVisita({
        id: "sol-rn02",
        inmueble,
        arrendatarioId: "arr-1",
        arrendatarioNombre: "Lucía",
        franjaHoraria: franjaCercana,
        solicitudesExistentes: [],
        ahora,
      })
    ).toThrow(DomainRuleViolationException);
  });

  it("RN-05: Solo revela datos de contacto cuando SolicitudVisita pasa a CONFIRMADA", () => {
    const agenda = new AgendaService();
    const inmueble = crearInmuebleBase({ estadoPublicacion: "VERIFICADO" });
    const solicitud = new SolicitudVisita({
      id: "sol-rn05",
      inmuebleId: inmueble.id,
      arrendatarioId: "arr-1",
      arrendatarioNombre: "Lucía",
      propietarioId: inmueble.propietarioId,
      franjaHorariaId: "fr-1",
      estado: "SOLICITADA",
      creadaEnIso: "2026-11-30T10:00:00Z",
    });

    expect(agenda.obtenerContactoSiConfirmada(solicitud, inmueble)).toBeNull();
    solicitud.confirmar();
    expect(agenda.obtenerContactoSiConfirmada(solicitud, inmueble)).toEqual(
      inmueble.contactoPropietario
    );
  });

  it("RN-06: Impide que el Propietario solicite visita sobre su propio Inmueble", () => {
    expect(
      () =>
        new SolicitudVisita({
          id: "sol-rn06",
          inmuebleId: "inm-1",
          arrendatarioId: "prop-1",
          arrendatarioNombre: "Carlos",
          propietarioId: "prop-1",
          franjaHorariaId: "fr-1",
          estado: "SOLICITADA",
          creadaEnIso: "2026-11-30T10:00:00Z",
        })
    ).toThrow(DomainRuleViolationException);
  });

  it("RN-08: Impide a un Arrendatario mantener más de 3 SolicitudVisita en estado SOLICITADA", () => {
    const agenda = new AgendaService();
    const inmueble = crearInmuebleBase({ estadoPublicacion: "VERIFICADO" });
    const ahora = new Date("2026-12-01T06:00:00");
    const franja = new FranjaHoraria({
      id: "fr-4",
      inmuebleId: inmueble.id,
      fechaIso: "2026-12-01",
      horaInicio: "14:00",
      horaFin: "15:00",
      bloqueada: false,
    });

    const activas = [1, 2, 3].map(
      (n) =>
        new SolicitudVisita({
          id: `sol-${n}`,
          inmuebleId: `inm-${n}`,
          arrendatarioId: "arr-1",
          arrendatarioNombre: "Lucía",
          propietarioId: "prop-otro",
          franjaHorariaId: `fr-${n}`,
          estado: "SOLICITADA",
          creadaEnIso: ahora.toISOString(),
        })
    );

    expect(() =>
      agenda.crearSolicitudVisita({
        id: "sol-4",
        inmueble,
        arrendatarioId: "arr-1",
        arrendatarioNombre: "Lucía",
        franjaHoraria: franja,
        solicitudesExistentes: activas,
        ahora,
      })
    ).toThrow(DomainRuleViolationException);
  });

  it("SolicitudVisitaCreada: se emite tras superar RN-02, RN-06 y RN-08", () => {
    const agenda = new AgendaService();
    const inmueble = crearInmuebleBase({ estadoPublicacion: "VERIFICADO" });
    const ahora = new Date("2026-12-01T06:00:00");
    const franja = new FranjaHoraria({
      id: "fr-creada",
      inmuebleId: inmueble.id,
      fechaIso: "2026-12-01",
      horaInicio: "10:00",
      horaFin: "11:00",
      bloqueada: false,
    });

    const solicitud = agenda.crearSolicitudVisita({
      id: "sol-creada",
      inmueble,
      arrendatarioId: "arr-eventos",
      arrendatarioNombre: "Lucía",
      franjaHoraria: franja,
      solicitudesExistentes: [],
      ahora,
    });

    const eventos = solicitud.pullDomainEvents();
    expect(eventos).toHaveLength(1);
    expect(eventos[0]).toMatchObject({
      eventName: "SolicitudVisitaCreada",
      contexto: "agendamiento-visitas",
      aggregateId: solicitud.id,
    });
    expect(eventos[0].payload).toMatchObject({
      inmuebleId: inmueble.id,
      arrendatarioId: "arr-eventos",
      propietarioId: inmueble.propietarioId,
      franjaHorariaId: franja.id,
      estado: "SOLICITADA",
      creadaEnIso: ahora.toISOString(),
    });
    expect(solicitud.pullDomainEvents()).toHaveLength(0);
  });

  it("RN-01/RN-05: SolicitudVisitaConfirmada solo se emite tras superar el antisolapamiento", () => {
    const agenda = new AgendaService();
    const inmueble = crearInmuebleBase({ estadoPublicacion: "VERIFICADO" });
    const franjaConfirmada = new FranjaHoraria({
      id: "fr-confirmada",
      inmuebleId: inmueble.id,
      fechaIso: "2026-12-02",
      horaInicio: "10:00",
      horaFin: "11:00",
      bloqueada: false,
    });
    const franjaSolapada = new FranjaHoraria({
      id: "fr-solapada",
      inmuebleId: inmueble.id,
      fechaIso: "2026-12-02",
      horaInicio: "10:30",
      horaFin: "11:30",
      bloqueada: false,
    });
    const franjaLibre = new FranjaHoraria({
      id: "fr-libre",
      inmuebleId: inmueble.id,
      fechaIso: "2026-12-02",
      horaInicio: "12:00",
      horaFin: "13:00",
      bloqueada: false,
    });

    const visitaConfirmada = new SolicitudVisita({
      id: "sol-confirmada",
      inmuebleId: inmueble.id,
      arrendatarioId: "arr-a",
      arrendatarioNombre: "Ana",
      propietarioId: inmueble.propietarioId,
      franjaHorariaId: franjaConfirmada.id,
      estado: "CONFIRMADA",
      creadaEnIso: "2026-12-01T08:00:00Z",
    });
    const objetivo = new SolicitudVisita({
      id: "sol-objetivo",
      inmuebleId: inmueble.id,
      arrendatarioId: "arr-b",
      arrendatarioNombre: "Luis",
      propietarioId: inmueble.propietarioId,
      franjaHorariaId: franjaLibre.id,
      estado: "SOLICITADA",
      creadaEnIso: "2026-12-01T08:30:00Z",
    });
    visitaConfirmada.pullDomainEvents();
    objetivo.pullDomainEvents();

    expect(() =>
      agenda.confirmarSolicitudVisita({
        solicitudObjetivo: objetivo,
        franjaObjetivo: franjaSolapada,
        todasLasSolicitudes: [visitaConfirmada, objetivo],
        todasLasFranjas: [franjaConfirmada, franjaSolapada],
      })
    ).toThrow(DomainRuleViolationException);
    expect(objetivo.estado).toBe("SOLICITADA");
    expect(objetivo.pullDomainEvents()).toHaveLength(0);

    agenda.confirmarSolicitudVisita({
      solicitudObjetivo: objetivo,
      franjaObjetivo: franjaLibre,
      todasLasSolicitudes: [visitaConfirmada, objetivo],
      todasLasFranjas: [franjaConfirmada, franjaLibre],
    });

    const eventos = objetivo.pullDomainEvents();
    expect(eventos).toHaveLength(1);
    expect(eventos[0].eventName).toBe("SolicitudVisitaConfirmada");
    expect(eventos[0].payload).toMatchObject({
      inmuebleId: inmueble.id,
      franjaHorariaId: franjaLibre.id,
      estado: "CONFIRMADA",
    });
    expect(franjaLibre.bloqueada).toBe(true);
    expect(agenda.obtenerContactoSiConfirmada(objetivo, inmueble)).toEqual(
      inmueble.contactoPropietario
    );
  });

  it("SolicitudVisitaCancelada: se emite solo cuando la transición es válida", () => {
    const solicitud = new SolicitudVisita({
      id: "sol-cancelada",
      inmuebleId: "inm-eventos",
      arrendatarioId: "arr-eventos",
      arrendatarioNombre: "Lucía",
      propietarioId: "prop-eventos",
      franjaHorariaId: "fr-cancelada",
      estado: "SOLICITADA",
      creadaEnIso: "2026-12-01T08:00:00Z",
    });
    solicitud.pullDomainEvents();

    solicitud.cancelar();
    const [evento] = solicitud.pullDomainEvents();
    expect(evento.eventName).toBe("SolicitudVisitaCancelada");
    expect(evento.payload).toMatchObject({
      inmuebleId: "inm-eventos",
      franjaHorariaId: "fr-cancelada",
      estado: "CANCELADA",
      estadoAnterior: "SOLICITADA",
    });

    const realizada = new SolicitudVisita({
      id: "sol-realizada",
      inmuebleId: "inm-eventos",
      arrendatarioId: "arr-eventos",
      arrendatarioNombre: "Lucía",
      propietarioId: "prop-eventos",
      franjaHorariaId: "fr-realizada",
      estado: "REALIZADA",
      creadaEnIso: "2026-12-01T08:00:00Z",
    });
    realizada.pullDomainEvents();
    expect(() => realizada.cancelar()).toThrow(DomainRuleViolationException);
    expect(realizada.pullDomainEvents()).toHaveLength(0);
  });

  it("AgendaService recoge los eventos pendientes de las SolicitudVisita que gestiona", () => {
    const agenda = new AgendaService();
    const primera = new SolicitudVisita({
      id: "sol-a",
      inmuebleId: "inm-eventos",
      arrendatarioId: "arr-a",
      arrendatarioNombre: "Ana",
      propietarioId: "prop-eventos",
      franjaHorariaId: "fr-a",
      estado: "SOLICITADA",
      creadaEnIso: "2026-12-01T08:00:00Z",
    });
    const segunda = new SolicitudVisita({
      id: "sol-b",
      inmuebleId: "inm-eventos",
      arrendatarioId: "arr-b",
      arrendatarioNombre: "Luis",
      propietarioId: "prop-eventos",
      franjaHorariaId: "fr-b",
      estado: "SOLICITADA",
      creadaEnIso: "2026-12-01T08:30:00Z",
    });

    primera.cancelar();
    expect(agenda.pullDomainEvents([primera, segunda]).map((evento) => evento.eventName)).toEqual([
      "SolicitudVisitaCreada",
      "SolicitudVisitaCancelada",
      "SolicitudVisitaCreada",
    ]);
    expect(agenda.pullDomainEvents([primera, segunda])).toHaveLength(0);
  });
});
