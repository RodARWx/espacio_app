# PAE 6 — Comandos y Consultas del Proyecto (ESPACIO)

> **Proyecto:** ESPACIO — Plataforma de Búsqueda, Evaluación y Agendamiento de Inmuebles  
> **Enfoque arquitectónico:** Separación Comando / Consulta (CQS / CQRS ligero) sobre Arquitectura Limpia y DDD  
> **Ticket Jira:** [EAS-19](https://sistemas-uce.atlassian.net/browse/EAS-19)

---

## 1. Historias de Usuario y Casos de Uso Base (Trazabilidad desde PAE 2 / Página 03)

Las operaciones del sistema nacen de **10 Casos de Uso (`CU-01` a `CU-10`)** y **10 Historias de Usuario (`HU-01` a `HU-10`)**, priorizando el contexto **Core** (`busqueda-catalogo`):

| ID | Contexto Delimitado | Historia de Usuario | CU Origen |
| :---: | :--- | :--- | :---: |
| **`HU-01`** | `gestion-verificacion` | **Como** `Propietario` verificado, **quiero** registrar y publicar un `Inmueble` con `DimensionReferencial` y `CroquisReferencial` (sin publicidad externa), **para** atraer prospectos calificados. | `CU-01` |
| **`HU-02`** | `busqueda-catalogo` **(Core)** | **Como** `Arrendatario`, **quiero** buscar `Inmueble` filtrando por radio geoespacial, área útil mínima, largo/ancho y canon máximo en lotes de hasta 10 resultados cercanos, **para** evitar desplazamientos innecesarios y sobrecarga móvil. | `CU-02` |
| **`HU-03`** | `agendamiento-visitas` | **Como** `Arrendatario` y `Propietario`, **quiero** solicitar y confirmar una `SolicitudVisita` en una `FranjaHoraria` disponible sin solapamientos ni exposición prematura de contacto, **para** coordinar visitas presenciales seguras. | `CU-03` |
| **`HU-04`** | `gestion-verificacion` | **Como** `Administrador`, **quiero** auditar publicaciones y asignar el sello `VERIFICADO` tras validar identidad y medidas, **para** generar confianza en la plataforma. | `CU-04` |
| **`HU-05`** | `busqueda-catalogo` **(Core)** | **Como** `Arrendatario`, **quiero** comparar dos `Inmueble` lado a lado (`$/m² útil`, área y ambientes), **para** elegir objetivamente el espacio más conveniente. | `CU-05` |
| **`HU-06`** | `busqueda-catalogo` **(Core)** | **Como** `Arrendatario`, **quiero** consultar la `FichaInmueble` (desde el catálogo o escaneando un `CodigoQR` en el predio), **para** revisar el desglose de medidas y el `CroquisReferencial` antes de visitar. | `CU-06` |
| **`HU-07`** | `busqueda-catalogo` **(Core)** | **Como** `Arrendatario`, **quiero** evaluar el encaje espacial de mi mobiliario o equipos con holgura (*Space-Fit*), **para** comprobar con precisión métrica si caben antes de agendar. | `CU-07` |
| **`HU-08`** | `gestion-verificacion` | **Como** `Propietario`, **quiero** actualizar dimensiones o dirección de mi `Inmueble` cuando no existan visitas `CONFIRMADA` pendientes, **para** mantener la ficha exacta sin engañar a visitantes confirmados. | `CU-08` |
| **`HU-09`** | `gestion-verificacion` | **Como** `Administrador`, **quiero** pausar publicaciones detectadas como propaganda comercial externa o fraude, **para** mantener el catálogo libre de spam. | `CU-09` |
| **`HU-10`** | `agendamiento-visitas` | **Como** `Arrendatario` y `Propietario`, **quiero** consultar franjas, cancelar visitas pendientes y acceder al contacto solo tras la confirmación, **para** gestionar la agenda con privacidad progresiva. | `CU-10` |

---

## 2. Clasificación de Operaciones (Comandos vs. Consultas)

Tomando como base los **10 Casos de Uso / Historias de Usuario (`CU-01`..`CU-10` / `HU-01`..`HU-10`)** y los Contextos Delimitados del sistema (con foco en el contexto **Core** `busqueda-catalogo` y sus contextos colaboradores `gestion-verificacion` y `agendamiento-visitas`), se clasifican las **12 operaciones**:

| # | Operación | Contexto Delimitado | HU / CU Origen | Tipo | Componente en Código (`src/`) |
| :-: | :--- | :--- | :---: | :---: | :--- |
| 1 | `BuscarInmueblesPorProximidadYDimensiones` | `busqueda-catalogo` **(Core)** | `HU-02` / `CU-02` | **Consulta (Query)** | `BuscarInmueblesUseCase` / `BusquedaGeoespacialService` |
| 2 | `CompararInmueblesLadoALado` | `busqueda-catalogo` **(Core)** | `HU-05` / `CU-05` | **Consulta (Query)** | `CompararInmueblesUseCase` / `ComparadorEspacialService` |
| 3 | `ConsultarFichaTecnicaInmueble` (y por `CodigoQR`) | `busqueda-catalogo` **(Core)** | `HU-06` / `CU-06` | **Consulta (Query)** | `InmuebleRepository.obtenerPorId` + UI Ficha |
| 4 | `EvaluarEncajeEspacial` (*Space-Fit*) | `busqueda-catalogo` **(Core)** | `HU-07` / `CU-07` | **Consulta (Query)** | Cálculo de márgenes sobre `DimensionReferencial` |
| 5 | `PublicarInmueble` | `gestion-verificacion` | `HU-01` / `CU-01` | **Comando (Command)** | `PublicarInmuebleUseCase` / `Inmueble.publicar()` |
| 6 | `VerificarInmueble` | `gestion-verificacion` | `HU-04` / `CU-04` | **Comando (Command)** | `VerificarInmuebleUseCase` (`VERIFICAR`) |
| 7 | `PausarInmueblePorSpam` | `gestion-verificacion` | `HU-09` / `CU-09` | **Comando (Command)** | `VerificarInmuebleUseCase` (`PAUSAR_SPAM`) |
| 8 | `ActualizarEspecificacionesEspaciales` | `gestion-verificacion` | `HU-08` / `CU-08` | **Comando (Command)** | `Inmueble.actualizarEspecificacionesEspaciales()` |
| 9 | `SolicitarVisita` | `agendamiento-visitas` | `HU-03` / `CU-03` | **Comando (Command)** | `SolicitarVisitaUseCase` / `AgendaService` |
| 10 | `ConfirmarVisita` | `agendamiento-visitas` | `HU-03` / `CU-03` | **Comando (Command)** | `ConfirmarVisitaUseCase` / `AgendaService` |
| 11 | `CancelarVisita` | `agendamiento-visitas` | `HU-10` / `CU-10` | **Comando (Command)** | `SolicitudVisita.cancelar()` |
| 12 | `ConsultarFranjasYContacto` | `agendamiento-visitas` | `HU-10` / `CU-10` | **Consulta (Query)** | `AgendaRepository` + `AgendaService.obtenerContactoSiConfirmada()` |

---

## 3. Detalle de Comandos (Reglas Validadas y Entidades Modificadas)

Cada **Comando** altera el estado del sistema, protege las invariantes del dominio antes de persistir y emite `DomainEvent` cuando corresponde:

| Comando | Reglas de Dominio Validadas | Entidad / Agregado que Cambia | Cambio de Estado y Evento Emitido |
| :--- | :--- | :--- | :--- |
| **`PublicarInmueble`** | **`RN-03`** (requiere `DimensionReferencial` con `areaUtilM2 > 0` y `CroquisReferencial`) y **`RN-09`** (`identidadComprobada === true` y `esPublicidadComercialExterna === false`). | Agregado **`Inmueble`** (`gestion-verificacion`) | Crea/persiste `Inmueble` con `estadoPublicacion`: `BORRADOR` → `PUBLICADO`. Emite **`InmueblePublicado`**. |
| **`VerificarInmueble`** | **`RN-07`** (solo `ADMINISTRADOR`), **`RN-03`** (medidas + croquis completos) y **`RN-09`** (no es publicidad externa). | Agregado **`Inmueble`** (`gestion-verificacion`) | Cambia `estadoPublicacion` → `VERIFICADO` y `verificacionAnunciante.identidadComprobada = true`. Emite **`InmuebleVerificado`**. |
| **`PausarInmueblePorSpam`** | **`RN-07`** (solo `ADMINISTRADOR`) y **`RN-09`** (detección de publicidad externa / fraude). | Agregado **`Inmueble`** (`gestion-verificacion`) | Cambia `estadoPublicacion` → `PAUSADO`, marca `esPublicidadComercialExterna = true` y guarda `observacionAuditoria`. Emite **`InmueblePausadoPorSpam`**. |
| **`ActualizarEspecificacionesEspaciales`** | **`RN-04`** (prohibido alterar dimensiones o dirección si existen `SolicitudVisita` en estado `CONFIRMADA` pendientes). | Agregado **`Inmueble`** (`gestion-verificacion`) | Actualiza `dimensionReferencial` y/o `direccion` del `Inmueble`. |
| **`SolicitarVisita`** | **`RN-01`** (franja no bloqueada), **`RN-02`** (≥ 2 horas de anticipación), **`RN-06`** (`arrendatarioId !== propietarioId`) y **`RN-08`** (máx. 3 `SOLICITADA` activas por `Arrendatario`). | Agregado **`SolicitudVisita`** (`agendamiento-visitas`) | Crea nueva `SolicitudVisita` en estado `SOLICITADA`. Emite **`SolicitudVisitaCreada`**. |
| **`ConfirmarVisita`** | **`RN-01`** (ninguna otra `SolicitudVisita` `CONFIRMADA` en el mismo inmueble con `FranjaHoraria` solapada) y transición válida desde `SOLICITADA`. | Agregados **`SolicitudVisita`** y **`FranjaHoraria`** | Cambia `SolicitudVisita.estado`: `SOLICITADA` → `CONFIRMADA`; cambia `FranjaHoraria.bloqueada = true`. Emite **`SolicitudVisitaConfirmada`**. |
| **`CancelarVisita`** | Transición válida (`SolicitudVisita.estado !== "REALIZADA"`). | Agregado **`SolicitudVisita`** (`agendamiento-visitas`) | Cambia `SolicitudVisita.estado` → `CANCELADA`. Emite **`SolicitudVisitaCancelada`**. |

---

## 4. Modelos de Lectura (DTOs) para Cada Consulta

Las **Consultas** no modifican estado ni deben exponer el agregado completo con datos sensibles (como `contactoPropietario` o `documentoIdentidad` antes de confirmar visita, respetando `RN-05` y privacidad). Cada pantalla proyecta únicamente los datos que necesita:

### 4.1. `BuscarInmueblesPorProximidadYDimensiones` → Pantalla 01: Catálogo y Filtros
- **Qué necesita la pantalla:** Tarjetas resumidas con medidas generales, precio, sector, distancia en metros al punto de interés, insignia `VERIFICADO` y token QR, más metadatos de paginación.

```ts
export interface InmuebleCatalogoCardDTO {
  id: string;
  titulo: string;
  tipoInmueble: "VIVIENDA" | "COMERCIAL";
  sector: string;
  canonMensualUsd: number;
  areaUtilM2: number;
  largoM: number;
  anchoM: number;
  banoPropio: boolean;
  estadoPublicacion: "PUBLICADO" | "VERIFICADO";
  distanciaMetros: number;
  codigoQrToken: string;
}

export interface ResultadoCatalogoPaginadoDTO {
  items: InmuebleCatalogoCardDTO[]; // Máximo 10 elementos (RN-10)
  totalCoincidencias: number;
  paginaActual: number;
  totalPaginas: number;
  tamanoLote: number;
}
```

### 4.2. `ConsultarFichaTecnicaInmueble` → Pantalla 02: FichaInmueble (y entrada `CodigoQR`)
- **Qué necesita la pantalla:** Información completa espacial, desglose de ambientes, zonas del croquis 2D, relación `$/m²`, amenidades y franjas horarias disponibles del inmueble (sin revelar teléfono/correo del dueño hasta confirmar visita).

```ts
export interface FichaInmuebleDetalleDTO {
  id: string;
  titulo: string;
  descripcion: string;
  tipoInmueble: "VIVIENDA" | "COMERCIAL";
  canonMensualUsd: number;
  precioPorM2Util: number;
  sector: string;
  direccion: string;
  banoPropio: boolean;
  amenidades: string[];
  actividadSugerida?: string;
  estadoPublicacion: string;
  codigoQrToken: string;
  dimensionReferencial: {
    areaUtilM2: number;
    largoM: number;
    anchoM: number;
    ambientes: { nombre: string; largoM: number; anchoM: number; areaM2: number }[];
  };
  croquisReferencial: {
    descripcionDistribucion: string;
    zonas: {
      etiqueta: string;
      xPorcentaje: number;
      yPorcentaje: number;
      anchoPorcentaje: number;
      altoPorcentaje: number;
      medidaTexto: string;
    }[];
  };
}
```

### 4.3. `CompararInmueblesLadoALado` → Pantalla 04: Modal Comparador (`ComparadorModal.tsx`)
- **Qué necesita la pantalla:** Dos resúmenes técnicos comparables lado a lado con indicadores de ganador por `$/m²` y superficie útil.

```ts
export interface ResumenComparacionInmuebleDTO {
  id: string;
  titulo: string;
  tipoInmueble: "VIVIENDA" | "COMERCIAL";
  sector: string;
  canonMensualUsd: number;
  areaUtilM2: number;
  precioPorM2Util: number;
  largoM: number;
  anchoM: number;
  banoPropio: boolean;
  ambientes: { nombre: string; areaM2: number }[];
}

export interface ComparacionEspacialDTO {
  inmuebleA: ResumenComparacionInmuebleDTO;
  inmuebleB: ResumenComparacionInmuebleDTO;
  mejorRelacionPrecioM2Id: string;
  mayorSuperficieUtilId: string;
  diferenciaAreaM2: number;
  diferenciaPrecioUsd: number;
}
```

### 4.4. `EvaluarEncajeEspacial` → Pantalla 03: Encaje Espacial (*Space-Fit*)
- **Qué necesita la pantalla:** Saber si el equipo/mobiliario del usuario (más holgura opcional de `0.5m`) cabe en el `largoM` y `anchoM` del inmueble seleccionado.

```ts
export interface EvaluacionEncajeDTO {
  inmuebleId: string;
  largoRequeridoM: number;
  anchoRequeridoM: number;
  largoDisponibleM: number;
  anchoDisponibleM: number;
  margenLargoM: number;
  margenAnchoM: number;
  encaja: boolean;
}
```

### 4.5. `ConsultarFranjasYContacto` → Agenda de Visitas
- **Qué necesita la pantalla:** Listado de franjas horarias del inmueble y estado de solicitudes, exponiendo `contactoDirecto` **únicamente** cuando `estado` es `CONFIRMADA` o `REALIZADA` (`RN-05`).

```ts
export interface SolicitudVisitaEstadoDTO {
  solicitudId: string;
  inmuebleId: string;
  arrendatarioNombre: string;
  franjaHorariaId: string;
  fechaIso: string;
  horaInicio: string;
  horaFin: string;
  bloqueada: boolean;
  estado: "SOLICITADA" | "CONFIRMADA" | "CANCELADA" | "REALIZADA";
  contactoPropietario: {
    nombreCompleto: string;
    telefono: string;
    correoElectronico: string;
  } | null; // null mientras no esté CONFIRMADA (RN-05)
}
```

---

## 5. Consulta Crítica (Más Frecuente y Costosa)

### Consulta identificada: **`BuscarInmueblesPorProximidadYDimensiones`** (`BuscarInmueblesUseCase` / `BusquedaGeoespacialService`)

#### ¿Por qué es la más frecuente?
1. Es la **pantalla de entrada por defecto** de todo `Arrendatario` al abrir ESPACIO.
2. Se dispara repetidamente en cada interacción de exploración: al escribir texto, mover los sliders de área mínima o canon máximo, cambiar largo/ancho mínimos, ajustar el radio geográfico (`1 km` a `15 km`), activar filtros de baño propio / `VERIFICADO` o cambiar de página.

#### ¿Por qué es la más costosa?
1. **Cálculo geodésico por registro:** Ejecuta la fórmula **Haversine** (`sin`, `cos`, `atan2`, `sqrt`) entre las coordenadas del centro de búsqueda y cada `Inmueble` visible (`PUBLICADO` o `VERIFICADO`).
2. **Evaluación multicriterio y ordenamiento:** Aplica hasta 8 filtros combinados (distancia, tipo, canon, área, largo, ancho, baño, sello, texto) y ordena los resultados por proximidad ascendente ($O(N \log N)$) antes de paginar.
3. **Riesgo de sobrecarga en cliente móvil:** Sin acotamiento, devolvería cientos de fichas completas con arreglos de ambientes, croquis e imágenes, saturando la memoria RAM del navegador/móvil y el ancho de banda.

#### Estrategia de mitigación en ESPACIO
* **Invariante `RN-10`:** Limita estrictamente el radio geoespacial y prohíbe despachar más de **10 `Inmueble` por lote**.
* **Proyección a DTO ligero (`InmuebleCatalogoCardDTO`):** En una futura persistencia PostgreSQL/PostGIS (`ADR-02`), la consulta usará índice espacial (`GIST`) y proyectará directo al DTO de tarjeta sin hidratar croquis ni datos de contacto.
