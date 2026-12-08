import { describe, expect, it } from "vitest";
import { BusquedaGeoespacialService } from "@/domain/busqueda-catalogo/BusquedaGeoespacialService";
import { ComparadorEspacialService } from "@/domain/busqueda-catalogo/ComparadorEspacialService";
import { DomainRuleViolationException } from "@/domain/shared/DomainRuleViolationException";
import { crearInmuebleBase } from "./fixtures";

describe("Dominio Búsqueda y Catálogo (RN-10 y CU-02)", () => {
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
