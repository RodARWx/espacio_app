# PAE 8 — Modelo de Lectura Desnormalizado y Sincronización CQRS (ESPACIO)

> **Proyecto:** ESPACIO — Plataforma de Búsqueda, Evaluación y Agendamiento de Inmuebles  
> **Consulta Crítica (PAE 6):** `BuscarInmueblesPorProximidadYDimensiones` (`HU-02` / `CU-02` · Subdominio Core `busqueda-catalogo`)  
> **Ticket Jira:** [EAS-21](https://sistemas-uce.atlassian.net/browse/EAS-21)

---

## 1. Modelo de Lectura Desnormalizado (JSON) para la Consulta Crítica

En el **PAE 6** (`docs/comandos-consultas.md`) se identificó que **`BuscarInmueblesPorProximidadYDimensiones`** es la consulta más frecuente y costosa del sistema: se ejecuta en cada interacción de filtrado del `Arrendatario` (radio geoespacial, área útil, largo/ancho, canon máximo, baño propio, sello `VERIFICADO` y texto) y debe respetar estrictamente la invariante **`RN-10`** (máximo **10 `Inmueble` por lote**).

Para evitar `JOIN`s costosos entre inmuebles, dimensiones, ambientes, croquis y auditoría, el modelo de lectura desnormalizado aplana únicamente los campos que necesita la pantalla **`01 Búsqueda`** (`InmuebleCatalogoCardDTO`), indexando la ubicación en formato GeoJSON (`Point`) y **excluyendo datos sensibles** como `contactoPropietario` (`RN-05`) y `documentoIdentidad` (`RN-09`):

```json
{
  "id": "inm-carolina-01",
  "titulo": "Local Esquinero Iluminado · Ideal Peluquería o Estudio",
  "tipoInmueble": "COMERCIAL",
  "sector": "La Carolina, Quito",
  "canonMensualUsd": 550,
  "precioPorM2Util": 9.48,
  "areaUtilM2": 58,
  "largoM": 10.0,
  "anchoM": 5.8,
  "banoPropio": true,
  "actividadSugerida": "Peluquería / Barbería / Estética",
  "estadoPublicacion": "VERIFICADO",
  "codigoQrToken": "ESP-CAR-01",
  "ubicacionGeo": {
    "type": "Point",
    "coordinates": [-78.4832, -0.1798]
  },
  "textoIndexado": "local esquinero iluminado ideal peluqueria o estudio la carolina quito peluqueria barberia estetica",
  "actualizadoEnIso": "2026-12-11T12:00:00.000Z"
}
```

### Decisiones de desnormalización aplicadas
1. **`precioPorM2Util` precalculado:** Se calcula al proyectar (`canonMensualUsd / areaUtilM2`) evitando divisiones repetidas en tiempo de consulta.
2. **Coordenadas GeoJSON `[longitud, latitud]`:** Listas para índice espacial **`2dsphere`** sin transformar grados en cada lectura.
3. **Sin colecciones pesadas ni datos privados:** No almacena el arreglo completo de `ambientes`, `zonas` del `CroquisReferencial`, `documentoIdentidad` ni `contactoPropietario` (que se protege por `RN-05`).
4. **Solo estados visibles:** El proyector únicamente mantiene documentos en estado `PUBLICADO` o `VERIFICADO`; si un inmueble pasa a `PAUSADO` o `BORRADOR`, se retira del Read Store.

---

## 2. Elección y Justificación Tecnológica (Write Store vs. Read Store)

| Dimensión | Lado de Comandos (Write Store) | Lado de Consultas (Read Store) |
| :--- | :--- | :--- |
| **Tecnología elegida** | **PostgreSQL 16 + PostGIS** | **MongoDB 7** (índice `2dsphere` + índices compuestos) |
| **Modelo de datos** | Relacional normalizado (`inmuebles`, `dimensiones`, `ambientes`, `franjas_horarias`, `solicitudes_visita`, `outbox_events`) | Documentos JSON desnormalizados en colección `catalogo_lectura` |
| **Por qué se elige** | Garantiza **transacciones ACID**, integridad referencial y bloqueos optimistas/pesimistas imprescindibles para proteger `RN-01` (cero solapamiento de `FranjaHoraria`), `RN-04` (inmutabilidad con visitas confirmadas) y `RN-08` (máx. 3 solicitudes activas). | Optimizado para **lecturas de baja latencia Mobile-First** (`RN-10`): un solo índice geoespacial `$geoNear` + filtros (`tipoInmueble`, `canonMensualUsd`, `areaUtilM2`, `estadoPublicacion`) devuelve el lote de máximo **10 tarjetas** sin `JOIN`s. |
| **Escalamiento** | Escalamiento vertical / particionado por integridad transaccional en escrituras concurrentes de agenda y verificación. | Réplicas de lectura horizontales para absorber picos de búsqueda simultánea en sectores de alta demanda (ej. La Carolina, Iñaquito). |

---

## 3. Método de Sincronización Elegido

### Decisión: **Sincronización Eventual basada en Eventos de Dominio (*Transactional Outbox + Event Bus*)**

#### ¿Cómo funciona?
1. Cuando un **Comando** (`PublicarInmuebleUseCase`, `VerificarInmuebleUseCase`, `Inmueble.actualizarEspecificacionesEspaciales()`) supera sus invariantes (`RN-03`, `RN-04`, `RN-07`, `RN-09`), persiste el agregado en **PostgreSQL** y guarda en la misma transacción ACID los `DomainEvent` obtenidos mediante `inmueble.pullDomainEvents()` en una tabla `outbox_events`.
2. Un *Worker / Relay* publica los eventos pendientes (`InmueblePublicado`, `InmuebleVerificado`, `InmueblePausadoPorSpam`) hacia el bus de eventos.
3. **`SincronizarCatalogoLecturaHandler`** consume el evento de forma idempotente y actualiza la colección desnormalizada en **MongoDB**:
   - `InmueblePublicado` → inserta/actualiza (upsert) la tarjeta con `estadoPublicacion: "PUBLICADO"`.
   - `InmuebleVerificado` → actualiza la tarjeta con `estadoPublicacion: "VERIFICADO"`.
   - `InmueblePausadoPorSpam` → elimina la tarjeta del catálogo público de lectura.

#### Justificación según el negocio de ESPACIO
- **¿Por qué Eventual y no Inmediata (2PC / síncrona)?** En el negocio inmobiliario, si un propietario publica o un administrador verifica un inmueble y tarda **100–500 ms** en aparecer en el buscador del catálogo, no afecta ninguna invariante crítica ni genera pérdida financiera. En cambio, acoplar PostgreSQL y MongoDB en una transacción distribuida síncrona penalizaría la disponibilidad y latencia de escritura.
- **¿Por qué Eventual y no Programada (batch cada hora)?** Una sincronización por lotes lentos dejaría anuncios marcados como spam (`RN-09`) visibles durante minutos u horas, afectando la confianza de ESPACIO. La sincronización eventual por eventos retira el spam en subsegundos.
- **Frontera estricta de consistencia:** Las invariantes críticas de concurrencia (`RN-01` solapamiento de `FranjaHoraria`, `RN-05` contacto solo al confirmar, `RN-08` máx. 3 solicitudes) **nunca leen del Read Store eventual**, sino siempre del **Write Store ACID**.

---

## 4. Diagrama CQRS del Proyecto (Ambos Almacenes y Sincronización)

```mermaid
flowchart LR
    UI["UI Mobile-First (Next.js)"]

    subgraph WRITE["Lado de Comandos (Write Side - ACID)"]
        CMD["PublicarInmuebleUseCase / VerificarInmuebleUseCase"]
        AGG["Agregado Raiz Inmueble (RN-03, RN-04, RN-07, RN-09)"]
        PG[("PostgreSQL 16 + PostGIS\n(Write Store + outbox_events)")]
        CMD --> AGG --> PG
    end

    subgraph SYNC["Sincronizacion Eventual (Outbox + Eventos)"]
        BUS["Event Bus / Worker\nInmueblePublicado | InmuebleVerificado | InmueblePausadoPorSpam"]
        PROJ["SincronizarCatalogoLecturaHandler\n(Proyector Idempotente)"]
        PG -. "1. Lee outbox_events" .-> BUS
        BUS -- "2. Despacha evento" --> PROJ
    end

    subgraph READ["Lado de Consultas (Read Side - Alta Velocidad)"]
        MONGO[("MongoDB 7\n(catalogo_lectura + indice 2dsphere)")]
        QRY["BuscarInmueblesPorProximidadYDimensiones\n(RN-10: max. 10 InmuebleCatalogoCardDTO)"]
        PROJ -- "3. Upsert / Delete JSON" --> MONGO
        MONGO --> QRY
    end

    UI -- "Comandos (CU-01, CU-04)" --> CMD
    UI -- "Consultas (CU-02)" --> QRY
```

---

## 5. Implementación Modular en el Repositorio (`src/`)

Para mantener la separación estricta de responsabilidades por capas (sin archivos monolíticos):

| Capa | Archivo | Responsabilidad |
| :--- | :--- | :--- |
| **Domain** | `src/domain/busqueda-catalogo/CatalogoLecturaDTO.ts` | Contrato JSON del modelo desnormalizado y paginación `RN-10`. |
| **Domain** | `src/domain/busqueda-catalogo/CatalogoLecturaRepository.ts` | Puerto del Read Store (`buscarPaginado`, `upsertTarjeta`, `eliminarPorId`). |
| **Application** | `src/application/busqueda-catalogo/SincronizarCatalogoLecturaHandler.ts` | Proyector que sincroniza `InmueblePublicado`, `InmuebleVerificado` e `InmueblePausadoPorSpam`. |
| **Infrastructure** | `src/infrastructure/repositories/InMemoryCatalogoLecturaRepository.ts` | Implementación en memoria del Read Store con filtro geoespacial y tope `RN-10`. |
| **Tests** | `src/application/__tests__/CqrsLecturaSincronizacion.test.ts` | Pruebas de proyección JSON, privacidad (`RN-05`), sincronización eventual y `RN-10`. |
