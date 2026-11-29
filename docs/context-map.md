# Mapa de Contextos (Context Map — DDD) · ESPACIO

> **Tarea Jira:** [EAS-4](https://sistemas-uce.atlassian.net/browse/EAS-4)  
> **Responsable:** Dayana Jácome (Documentación DDD, ADRs & Gobernanza)  
> **Confluence espejo:** `08. Contextos y mapa` (Espacio `EA`)

---

## 1. Visión Estratégica y Clasificación de Subdominios

ESPACIO aplica **Domain-Driven Design (DDD)** dividiendo el dominio del negocio en **3 Contextos Delimitados** desacoplados, apoyados por un **Shared Kernel** en `src/domain/shared/` y separados estrictamente por capas (`domain`, `application`, `infrastructure`, `app`):

| Contexto Delimitado | Tipo de Subdominio | Carpeta en `src/domain/` | Responsabilidad central | Reglas de negocio (`RN`) |
| :--- | :--- | :--- | :--- | :--- |
| **Búsqueda y Catálogo** (`busqueda-catalogo`) | **Core** | `src/domain/busqueda-catalogo/` | Búsqueda geoespacial por radio métrico (`FiltroGeoespacial`), carga paginada (máx. 10 `Inmueble` por lote) y comparación técnica lado a lado. | `RN-03`, `RN-10` |
| **Agendamiento de Visitas** (`agendamiento-visitas`) | **Soporte** | `src/domain/agendamiento-visitas/` | Gestión de `FranjaHoraria`, ciclo de vida de `SolicitudVisita`, control antisolapamiento, límite de solicitudes activas y liberación condicionada de `ContactoDirecto`. | `RN-01`, `RN-02`, `RN-05`, `RN-06`, `RN-08` |
| **Gestión y Verificación** (`gestion-verificacion`) | **Genérico / Base de Oferta** | `src/domain/gestion-verificacion/` | Ciclo de publicación del agregado `Inmueble`, integridad de `DimensionReferencial` y `CroquisReferencial`, `VerificacionAnunciante`, auditoría del `Administrador` y `CodigoQR`. | `RN-03`, `RN-04`, `RN-07`, `RN-09` |
| **Núcleo Compartido** (`Shared Kernel`) | **Shared Kernel** | `src/domain/shared/` | Contrato `DomainEvent` (`crearDomainEvent`), excepciones `DomainRuleViolationException` y tipos del lenguaje ubicuo (`UbicuoTypes`). | Transversal (`RN-01`..`RN-10`) |

---

## 2. Diagrama del Context Map (Upstream / Downstream)

```mermaid
flowchart LR
    SK["Shared Kernel<br/>(src/domain/shared/)<br/>DomainEvent · UbicuoTypes · DomainRuleViolationException"]

    GV["Gestión y Verificación (U)<br/>gestion-verificacion<br/>Agregado: Inmueble<br/>VOs: DimensionReferencial, CroquisReferencial"]
    BC["Búsqueda y Catálogo (D · Core)<br/>busqueda-catalogo<br/>Servicios: BusquedaGeoespacialService, ComparadorEspacialService<br/>Puerto: InmuebleRepository"]
    AV["Agendamiento de Visitas (D · Soporte)<br/>agendamiento-visitas<br/>Agregado: SolicitudVisita · Entidad: FranjaHoraria<br/>Servicio: AgendaService · Puerto: AgendaRepository"]

    GV -->|"Customer-Supplier / Published Language<br/>Lee Inmueble (PUBLICADO / VERIFICADO)<br/>Eventos: InmueblePublicado, InmuebleVerificado, InmueblePausadoPorSpam"| BC
    GV -->|"Customer-Supplier<br/>Consulta propietarioId y contactoPropietario (RN-05, RN-06)<br/>Inmueble recibe booleano en RN-04 sin acoplamiento circular"| AV
    BC -.-|"Separate Ways en dominio<br/>Enlace por inmuebleId desde Application / UI"| AV

    SK -.->|"Tipos y eventos base"| GV
    SK -.->|"Excepciones y tipos"| BC
    SK -.->|"Excepciones y tipos"| AV
```

---

## 3. Relaciones e Integración entre Contextos

| Relación | Upstream (U) | Downstream (D) | Patrón DDD | Mecanismo real en el código |
| :--- | :--- | :--- | :--- | :--- |
| **1. Catálogo alimentado por Gestión** | `gestion-verificacion` | `busqueda-catalogo` | **Customer-Supplier** + **Published Language** | `BusquedaGeoespacialService` y `ComparadorEspacialService` consumen `Inmueble` mediante el puerto `InmuebleRepository`, filtrando solo estados `"PUBLICADO"` o `"VERIFICADO"`. `Inmueble` emite `InmueblePublicado`, `InmuebleVerificado` e `InmueblePausadoPorSpam`. |
| **2. Visitas sobre oferta verificada** | `gestion-verificacion` | `agendamiento-visitas` | **Customer-Supplier** | `AgendaService` consulta `inmueble.id`, `inmueble.propietarioId` (`RN-06`) e `inmueble.contactoPropietario` (`RN-05`). Para `RN-04`, `Inmueble.actualizarEspecificacionesEspaciales()` recibe `tieneVisitasConfirmadasPendientes: boolean` sin importar `SolicitudVisita`, evitando dependencias circulares. |
| **3. Navegación hacia agenda** | `busqueda-catalogo` | `agendamiento-visitas` | **Separate Ways** | No hay `import` directo entre ambos contextos en `src/domain/`. El `Arrendatario` selecciona un `Inmueble` en el catálogo y el caso de uso / UI inicia `SolicitudVisita` usando `inmuebleId`. |
| **4. Núcleo común de dominio** | `shared` | Los 3 contextos | **Shared Kernel** | `UbicuoTypes.ts`, `DomainEvent.ts` y `DomainRuleViolationException.ts` definen el contrato compartido de actores, estados, códigos `RN-XX` y eventos. |

---

## 4. Fronteras de Capas y Puertos (Arquitectura Limpia)

* **`src/domain/`**: Contiene exclusivamente agregados, entidades, value objects, servicios de dominio y puertos (`InmuebleRepository`, `AgendaRepository`). **Sin dependencias** de `react`, `next`, `lucide-react`, `src/application/` ni `src/infrastructure/`.
* **`src/application/`**: Orquesta los casos de uso (`BuscarInmueblesUseCase`, `CompararInmueblesUseCase` en `busqueda-catalogo/`, junto con sus pruebas en `__tests__/BuscarYCompararUseCase.test.ts`, además de los casos de uso de gestión y agendamiento) consumiendo únicamente interfaces de `src/domain/`.
* **`src/infrastructure/`**: Implementa puertos del dominio en memoria (`repositories/InMemoryInmuebleRepository.ts` para `InmuebleRepository`) y provee datos semilla (`seed/datosIniciales.ts`: `crearCatalogoInicial`, `crearFranjasIniciales`, `crearSolicitudesIniciales`).
* **`src/app/` y `src/components/`**: Capa UI que invoca casos de uso de `src/application/` (`ComparadorModal.tsx`, `CroquisInteractivo.tsx`, `page.tsx`).

---

## 5. Lenguaje Ubicuo Oficial (Glosario por Contexto)

| Término oficial | Contexto / Rol | Definición en el dominio |
| :--- | :--- | :--- |
| **`Inmueble`** | `gestion-verificacion` (Agregado Raíz) | Unidad física ofertada (`VIVIENDA` o `COMERCIAL`) con ciclo `BORRADOR -> EN_REVISION -> PUBLICADO -> VERIFICADO / PAUSADO`. |
| **`DimensionReferencial`** | `gestion-verificacion` (Value Object) | Mediciones verificables: `areaUtilM2`, `largoM`, `anchoM` y desglose de `ambientes` (`RN-03`). |
| **`CroquisReferencial`** | `gestion-verificacion` (Value Object) | Esquema visual simplificado con `descripcionDistribucion`, `zonas` trazadas y `urlPlanoOpcional` (`RN-03`). |
| **`VerificacionAnunciante`** | `gestion-verificacion` (Value Object) | Respaldo de identidad del `Propietario`, control anti-spam (`esPublicidadComercialExterna`) y auditoría (`RN-07`, `RN-09`). |
| **`CodigoQR`** | `gestion-verificacion` (Value Object) | Identificador directo (`token`, `urlDirecta`) vinculado al `Inmueble`. |
| **`FiltroGeoespacial`** | `busqueda-catalogo` (Objeto de consulta) | Parámetros de proximidad (`centro`, `radioMetros`), filtros dimensionales/precio y paginación (`tamanoLote <= 10`, `RN-10`). |
| **`SolicitudVisita`** | `agendamiento-visitas` (Agregado Raíz) | Petición de visita presencial (`SOLICITADA`, `CONFIRMADA`, `CANCELADA`, `REALIZADA`) entre `Arrendatario` y `Propietario` (`RN-01`, `RN-05`, `RN-06`, `RN-08`). |
| **`FranjaHoraria`** | `agendamiento-visitas` (Entidad) | Intervalo (`fechaIso`, `horaInicio`, `horaFin`, `bloqueada`) con validación de anticipación mínima de 2 horas (`RN-02`) y antisolapamiento (`RN-01`). |
| **`Arrendatario` / `Propietario` / `Administrador`** | `shared` (`RolActor`) | Actores oficiales del sistema: quien busca/visita, quien oferta el `Inmueble` y quien verifica/audita publicaciones. |

---

## 6. Eventos de Dominio e Invariantes Protegidas

* **Eventos emitidos actualmente en `Inmueble` (`src/domain/gestion-verificacion/Inmueble.ts`):**
  * `InmueblePublicado` (`RN-03`, `RN-09`)
  * `InmuebleVerificado` (`RN-07`, `RN-03`, `RN-09`)
  * `InmueblePausadoPorSpam` (`RN-07`, `RN-09`)
* **Invariantes (`RN-01`..`RN-10`) distribuidas por contexto:**
  * `busqueda-catalogo`: `RN-03` (comparación entre 2 `Inmueble` distintos), `RN-10` (radio métrico > 0 y máximo 10 `Inmueble` por lote).
  * `agendamiento-visitas`: `RN-01` (antisolapamiento y bloqueo de `FranjaHoraria`), `RN-02` (≥ 2 horas de anticipación), `RN-05` (contacto directo solo tras `CONFIRMADA` / `REALIZADA`), `RN-06` (no autoagendamiento del `Propietario`), `RN-08` (máximo 3 `SolicitudVisita` activas en `SOLICITADA` por `Arrendatario`).
  * `gestion-verificacion`: `RN-03` (`DimensionReferencial` y `CroquisReferencial` obligatorios al publicar), `RN-04` (bloqueo de cambios de dimensiones/dirección con visitas `CONFIRMADA` pendientes), `RN-07` (verificación y pausa exclusiva del `Administrador`), `RN-09` (identidad comprobada y cero publicidad comercial externa).
