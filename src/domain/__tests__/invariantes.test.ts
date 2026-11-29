import { describe, expect, it } from "vitest";
import { AgendaService } from "@/domain/agendamiento-visitas/AgendaService";
import { FranjaHoraria } from "@/domain/agendamiento-visitas/FranjaHoraria";
import { SolicitudVisita } from "@/domain/agendamiento-visitas/SolicitudVisita";
import { BusquedaGeoespacialService } from "@/domain/busqueda-catalogo/BusquedaGeoespacialService";
import { ComparadorEspacialService } from "@/domain/busqueda-catalogo/ComparadorEspacialService";
import { CroquisReferencial } from "@/domain/gestion-verificacion/CroquisReferencial";
import { DimensionReferencial } from "@/domain/gestion-verificacion/DimensionReferencial";
import { Inmueble } from "@/domain/gestion-verificacion/Inmueble";
import { DomainRuleViolationException } from "@/domain/shared/DomainRuleViolationException";

function crearDimensionEjemplo(): DimensionReferencial {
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

function crearCroquisEjemplo(): CroquisReferencial {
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

function crearInmuebleBase(overrides: Partial<ConstructorParameters<typeof Inmueble>[0]> = {}): Inmueble {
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

describe("Invariantes de Dominio ESPACIO (RN-01 a RN-10)", () => {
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

  it("RN-03: Impide pasar un Inmueble a PUBLICADO sin DimensionReferencial o CroquisReferencial", () => {
    const sinCroquis = crearInmuebleBase({ croquisReferencial: undefined });
    expect(() => sinCroquis.publicar()).toThrow(DomainRuleViolationException);

    const sinDimension = crearInmuebleBase({ dimensionReferencial: undefined });
    expect(() => sinDimension.publicar()).toThrow(DomainRuleViolationException);
  });

  it("RN-04: Impide alterar dimensiones o dirección mientras existan visitas CONFIRMADA pendientes", () => {
    const inmueble = crearInmuebleBase({ estadoPublicacion: "PUBLICADO" });
    expect(() =>
      inmueble.actualizarEspecificacionesEspaciales({
        nuevaDireccion: "Otra dirección 123",
        tieneVisitasConfirmadasPendientes: true,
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

  it("RN-07: Solo un Administrador puede asignar el estado VERIFICADO", () => {
    const inmueble = crearInmuebleBase({ estadoPublicacion: "EN_REVISION" });
    expect(() => inmueble.verificarPorAdministrador("PROPIETARIO")).toThrow(
      DomainRuleViolationException
    );
    inmueble.verificarPorAdministrador("ADMINISTRADOR");
    expect(inmueble.estadoPublicacion).toBe("VERIFICADO");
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

  it("RN-09: Impide publicar publicidad comercial externa o sin identidad comprobada", () => {
    const spam = crearInmuebleBase({
      verificacionAnunciante: {
        propietarioId: "prop-1",
        documentoIdentidad: "1712345678",
        identidadComprobada: true,
        esPublicidadComercialExterna: true,
      },
    });
    expect(() => spam.publicar()).toThrow(DomainRuleViolationException);

    const sinIdentidad = crearInmuebleBase({
      verificacionAnunciante: {
        propietarioId: "prop-1",
        documentoIdentidad: "1712345678",
        identidadComprobada: false,
        esPublicidadComercialExterna: false,
      },
    });
    expect(() => sinIdentidad.publicar()).toThrow(DomainRuleViolationException);
  });

  it("RN-10: Impide despachar más de 10 Inmueble por lote en BusquedaGeoespacialService", () => {
    const busqueda = new BusquedaGeoespacialService();
    const inmueble = crearInmuebleBase({ estadoPublicacion: "VERIFICADO" });

    expect(() =>
      busqueda.buscar([inmueble], {
        centro: { latitud: -0.180653, longitud: -78.484942 },
        radioMetros: 5000,
        pagina: 1,
        tamanoLote: 11,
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

  it("RN-03/RN-09: InmueblePublicado se emite solo tras superar la publicación válida", () => {
    const inmueble = crearInmuebleBase({ estadoPublicacion: "BORRADOR" });
    expect(inmueble.pullDomainEvents()).toHaveLength(0);

    inmueble.publicar();
    const eventos = inmueble.pullDomainEvents();
    expect(eventos).toHaveLength(1);
    expect(eventos[0]).toMatchObject({
      eventName: "InmueblePublicado",
      contexto: "gestion-verificacion",
      aggregateId: inmueble.id,
    });
    expect(eventos[0].payload).toMatchObject({
      propietarioId: "prop-1",
      tipoInmueble: "COMERCIAL",
      canonMensualUsd: 550,
      areaUtilM2: 58,
    });
    expect(inmueble.pullDomainEvents()).toHaveLength(0);

    const sinCroquis = crearInmuebleBase({ croquisReferencial: undefined });
    expect(() => sinCroquis.publicar()).toThrow(DomainRuleViolationException);
    expect(sinCroquis.pullDomainEvents()).toHaveLength(0);
  });

  it("RN-07/RN-03: InmuebleVerificado solo se emite con rol ADMINISTRADOR", () => {
    const inmueble = crearInmuebleBase({ estadoPublicacion: "EN_REVISION" });
    inmueble.pullDomainEvents();

    expect(() => inmueble.verificarPorAdministrador("PROPIETARIO")).toThrow(
      DomainRuleViolationException
    );
    expect(inmueble.pullDomainEvents()).toHaveLength(0);

    inmueble.verificarPorAdministrador("ADMINISTRADOR");
    const eventos = inmueble.pullDomainEvents();
    expect(eventos).toHaveLength(1);
    expect(eventos[0].eventName).toBe("InmuebleVerificado");
    expect(eventos[0].payload).toMatchObject({
      propietarioId: "prop-1",
      sector: "La Carolina, Quito",
    });
  });

  it("RN-07/RN-09: InmueblePausadoPorSpam se emite solo por ADMINISTRADOR", () => {
    const inmueble = crearInmuebleBase({ estadoPublicacion: "PUBLICADO" });
    inmueble.pullDomainEvents();

    expect(() => inmueble.pausarPorSpam("ARRENDATARIO", "Spam detectado")).toThrow(
      DomainRuleViolationException
    );
    expect(inmueble.pullDomainEvents()).toHaveLength(0);

    inmueble.pausarPorSpam("ADMINISTRADOR", "Publicidad externa detectada");
    const eventos = inmueble.pullDomainEvents();
    expect(eventos).toHaveLength(1);
    expect(eventos[0].eventName).toBe("InmueblePausadoPorSpam");
    expect(eventos[0].payload).toMatchObject({ motivo: "Publicidad externa detectada" });
  });

  it("RN-10: paginación con tamanoLote 2 entrega la página 2 y limita páginas", () => {
    const busqueda = new BusquedaGeoespacialService();
    const centro = { latitud: -0.180653, longitud: -78.484942 };
    const inmuebles = [
      crearInmuebleBase({
        id: "inm-pag-1",
        estadoPublicacion: "VERIFICADO",
        coordenadas: centro,
      }),
      crearInmuebleBase({
        id: "inm-pag-2",
        estadoPublicacion: "VERIFICADO",
        coordenadas: { latitud: -0.18075, longitud: -78.485 },
      }),
      crearInmuebleBase({
        id: "inm-pag-3",
        estadoPublicacion: "VERIFICADO",
        coordenadas: { latitud: -0.1809, longitud: -78.4852 },
      }),
    ];

    const filtro = { centro, radioMetros: 5000, pagina: 2, tamanoLote: 2 };
    const pagina2 = busqueda.buscar(inmuebles, filtro);
    expect(pagina2.totalCoincidencias).toBe(3);
    expect(pagina2.totalPaginas).toBe(2);
    expect(pagina2.paginaActual).toBe(2);
    expect(pagina2.tamanoLote).toBe(2);
    expect(pagina2.inmuebles.map(({ inmueble }) => inmueble.id)).toEqual(["inm-pag-3"]);

    const paginaFuera = busqueda.buscar(inmuebles, { ...filtro, pagina: 99 });
    expect(paginaFuera.paginaActual).toBe(2);
    expect(paginaFuera.inmuebles).toHaveLength(1);
  });

  it("RN-10: rechaza radioMetros fuera de rango", () => {
    const busqueda = new BusquedaGeoespacialService();
    const inmueble = crearInmuebleBase({ estadoPublicacion: "VERIFICADO" });

    for (const radioMetros of [0, -100]) {
      expect(() =>
        busqueda.buscar([inmueble], {
          centro: inmueble.coordenadas,
          radioMetros,
          pagina: 1,
          tamanoLote: 2,
        })
      ).toThrow(DomainRuleViolationException);
    }
  });

  it("CU-02: ComparadorEspacialService calcula métricas lado a lado", () => {
    const comparador = new ComparadorEspacialService();
    const a = crearInmuebleBase({ id: "inm-a", canonMensualUsd: 550 });
    const b = crearInmuebleBase({ id: "inm-b", canonMensualUsd: 620 });
    const res = comparador.comparar(a, b);
    expect(res.mejorRelacionPrecioM2Id).toBe("inm-a");
    expect(res.diferenciaPrecioUsd).toBe(70);
  });
});
