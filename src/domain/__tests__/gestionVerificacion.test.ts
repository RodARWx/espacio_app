import { describe, expect, it } from "vitest";
import { DomainRuleViolationException } from "@/domain/shared/DomainRuleViolationException";
import { crearInmuebleBase } from "./fixtures";

describe("Dominio Gestión y Verificación (RN-03, RN-04, RN-07, RN-09)", () => {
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

  it("RN-07: Solo un Administrador puede asignar el estado VERIFICADO", () => {
    const inmueble = crearInmuebleBase({ estadoPublicacion: "EN_REVISION" });
    expect(() => inmueble.verificarPorAdministrador("PROPIETARIO")).toThrow(
      DomainRuleViolationException
    );
    inmueble.verificarPorAdministrador("ADMINISTRADOR");
    expect(inmueble.estadoPublicacion).toBe("VERIFICADO");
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
});
