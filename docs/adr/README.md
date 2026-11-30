# Registro de Decisiones Arquitectónicas (ADRs) · ESPACIO

> **Tarea Jira:** [EAS-11](https://sistemas-uce.atlassian.net/browse/EAS-11)  
> **Responsable:** Dayana Jácome (Documentación DDD, ADRs & Gobernanza) · **Revisión técnica:** Rodrigo Sango (`RodARWx`)  
> **Confluence espejo:** `12. Decisiones (ADR)` (Espacio `EA`)

---

## Índice de Decisiones

| Código | Título | Estado | Reglas / Criterio vinculado |
| :--- | :--- | :--- | :--- |
| [ADR-01](#adr-01-arquitectura-modular-por-contextos-y-capas-limpias-en-nextjs--typescript) | Arquitectura Modular por Contextos y Capas Limpias en Next.js / TypeScript | Aceptado | Criterio 1 · Capas y DDD |
| [ADR-02](#adr-02-dominio-puro-sin-framework-y-puertos-de-repositorio) | Dominio Puro Sin Framework y Puertos de Repositorio | Aceptado | Criterio 1 y 3 · Puertos y Testabilidad |
| [ADR-03](#adr-03-búsqueda-geoespacial-por-radio-y-paginación-estricta-de-10-inmuebles-rn-10) | Búsqueda Geoespacial por Radio y Paginación Estricta de 10 Inmuebles (`RN-10`) | Aceptado | `RN-10` · Rendimiento móvil |
| [ADR-04](#adr-04-verificación-previa-del-anunciante-y-máquina-de-estados-anti-publicidad-rn-09--rn-07) | Verificación Previa del Anunciante y Máquina de Estados Anti-Publicidad (`RN-09` / `RN-07`) | Aceptado | `RN-03`, `RN-07`, `RN-09` |

---

## ADR-01: Arquitectura Modular por Contextos y Capas Limpias en Next.js / TypeScript

* **Estado:** Aceptado
* **Contexto:** ESPACIO gestiona tres dominios con reglas de negocio estrictas (`RN-01`..`RN-10`): búsqueda geoespacial y comparación técnica (`busqueda-catalogo`), agendamiento de visitas (`agendamiento-visitas`) y publicación/verificación de `Inmueble` (`gestion-verificacion`), desarrollados por un equipo de 5 integrantes en Next.js 15, React 19 y TypeScript (`strict: true`). Se requiere mantener fronteras claras entre UI, casos de uso, dominio y persistencia sin introducir sobrecarga operativa innecesaria.
* **Decisión:** Adoptar un **Monolito Modular orientado a DDD** dividido por **Contextos Delimitados** y **4 capas limpias**:
  1. `src/domain/` (`busqueda-catalogo/`, `agendamiento-visitas/`, `gestion-verificacion/` y núcleo `shared/`).
  2. `src/application/` (casos de uso como `BuscarInmueblesUseCase`, `CompararInmueblesUseCase`, `PublicarInmuebleUseCase` y `VerificarInmuebleUseCase`).
  3. `src/infrastructure/` (implementaciones de repositorios y datos semilla `datosIniciales.ts`).
  4. `src/app/` y `src/components/` (presentación Next.js / Tailwind CSS).
* **Alternativas descartadas:**
  * *Arquitectura de microservicios independientes:* añadiría latencia de red, coordinación distribuida, múltiples repositorios y despliegue complejo injustificado para la escala actual y el tamaño del equipo.
  * *CRUD acoplado en componentes Next.js:* mezclaría lógica de negocio (`RN-01`..`RN-10`) dentro de `page.tsx`, impidiendo reutilización, pruebas unitarias puras y separación de responsabilidades por integrante.
* **Consecuencias:**
  * *Positivas:* Desarrollo paralelo sin conflictos entre integrantes por carpeta/contexto, trazabilidad directa de cada regla `RN-XX`, bajo costo de despliegue en Next.js y posibilidad futura de extraer cualquier contexto si el tráfico crece.
  * *Negativas / Trade-offs:* Requiere disciplina continua en revisiones de Pull Requests (`CONTRIBUTING.md`) para impedir imports cruzados entre capas o contextos.

---

## ADR-02: Dominio Puro Sin Framework y Puertos de Repositorio

* **Estado:** Aceptado
* **Contexto:** Las invariantes críticas del negocio (antisolapamiento de `FranjaHoraria`, límites de `SolicitudVisita`, cálculo dimensional de `Inmueble`, reglas `RN-01`..`RN-10`) deben permanecer estables aunque cambie la interfaz en React/Next.js o el mecanismo de almacenamiento (actualmente en memoria y a futuro una base de datos relacional o API). Además, las pruebas unitarias deben ejecutarse rápido sin levantar un navegador ni un servidor web.
* **Decisión:** Mantener `src/domain/` **100 % puro en TypeScript**, sin importar `react`, `next`, `lucide-react` ni `src/infrastructure/`, y definir **puertos de repositorio** dentro del dominio (`InmuebleRepository` en `src/domain/busqueda-catalogo/` y `AgendaRepository` en `src/domain/agendamiento-visitas/`). La capa `src/application/` depende únicamente de estas interfaces, mientras `src/infrastructure/repositories/` provee los adaptadores concretos (`InMemoryInmuebleRepository`, `InMemoryAgendaRepository`).
* **Alternativas descartadas:**
  * *Acoplar el dominio y casos de uso directamente a `datosIniciales.ts` o al estado de React (`useState`):* bloquearía la migración a base de datos real y obligaría a montar componentes UI para probar reglas de negocio.
  * *Introducir un ORM o SDK de base de datos dentro de `src/domain/`:* filtraría detalles de infraestructura al modelo de dominio y rompería la portabilidad.
* **Consecuencias:**
  * *Positivas:* Vitest (`vitest.config.ts`) ejecuta pruebas de dominio (`invariantes.test.ts`), aplicación (`BuscarYCompararUseCase.test.ts`, `GestionYAgendaUseCase.test.ts` con stubs) e infraestructura (`InMemoryAgendaRepository.test.ts`) en entorno `node` puro en milisegundos; sustituir la persistencia en memoria por SQL/REST solo requiere crear nuevos adaptadores de `InmuebleRepository` y `AgendaRepository`.
  * *Negativas / Trade-offs:* Mayor cantidad de interfaces y DTOs de mapeo entre capas en comparación con acceder directamente a arrays o arreglos globales.

---

## ADR-03: Búsqueda Geoespacial por Radio y Paginación Estricta de 10 Inmuebles (`RN-10`)

* **Estado:** Aceptado
* **Contexto:** En ESPACIO el flujo principal del `Arrendatario` es Mobile-First: busca un `Inmueble` cercano a un punto de interés (`CoordenadasGeo`), aplica filtros dimensionales/precio (`FiltroGeoespacial`) y revisa detalles técnicos (`DimensionReferencial`, `CroquisReferencial`). Devolver todo el catálogo completo en cada consulta degradaría el rendimiento móvil, aumentaría el consumo de red y saturaría el renderizado de tarjetas.
* **Decisión:** Implementar en `BusquedaGeoespacialService` el cálculo de distancia métrica sobre la esfera terrestre mediante la **fórmula de Haversine** (`calcularDistanciaMetros`, radio `R = 6371000` m), exigir `radioMetros > 0`, ordenar resultados por proximidad ascendente y aplicar paginación obligatoria limitada por `MAX_INMUEBLES_POR_LOTE = 10` (`tamanoLote` válido entre `1` y `10`, lanzando `DomainRuleViolationException("RN-10", ...)` si se excede).
* **Alternativas descartadas:**
  * *Carga ilimitada del catálogo completo en cliente:* penaliza memoria, tiempo de renderizado en dispositivos móviles y consumo de ancho de banda conforme crece la oferta.
  * *Motor geoespacial externo dedicado (PostGIS / Elasticsearch) desde el inicio:* sobredimensiona la infraestructura para el alcance actual del catálogo en memoria, aunque el puerto `InmuebleRepository` permite delegarlo a SQL geoespacial en fases posteriores.
* **Consecuencias:**
  * *Positivas:* Respuesta acotada y predecible (máximo 10 `Inmueble` por lote), latencia mínima en cliente móvil, ordenamiento geográfico exacto en metros y protección explícita de `RN-10` tanto en dominio como en `BuscarInmueblesUseCase`.
  * *Negativas / Trade-offs:* Requiere paginación en la UI (`paginaActual`, `totalPaginas`, `totalCoincidencias`) y, si el catálogo escala a miles de registros, convendrá mover el filtrado espacial al adaptador de base de datos manteniendo la misma firma de `FiltroGeoespacial`.

---

## ADR-04: Verificación Previa del Anunciante y Máquina de Estados Anti-Publicidad (`RN-09` / `RN-07`)

* **Estado:** Aceptado
* **Contexto:** Las plataformas de arriendo suelen degradarse por anuncios duplicados, publicidad comercial externa sin relación con un espacio real o fichas con medidas inexistentes que generan visitas presenciales inútiles. ESPACIO necesita garantizar confianza técnica y transparencia antes de que un `Inmueble` sea visible para el `Arrendatario`.
* **Decisión:** Modelar en el agregado `Inmueble` una **máquina de estados explícita** (`EstadoPublicacion`: `BORRADOR` → `EN_REVISION` → `PUBLICADO` → `VERIFICADO` / `PAUSADO`) respaldada por dos compuertas obligatorias:
  1. **Al publicar (`Inmueble.publicar()`, `RN-03` y `RN-09`):** exige `VerificacionAnunciante` con `identidadComprobada === true` y `esPublicidadComercialExterna === false`, además de `DimensionReferencial` (`areaUtilM2 > 0` con ambientes) y `CroquisReferencial` válido, emitiendo el evento `InmueblePublicado`.
  2. **Moderación administrativa (`verificarPorAdministrador` y `pausarPorSpam`, `RN-07` y `RN-09`):** restringe la asignación de `VERIFICADO` y la pausa por spam a `RolActor === "ADMINISTRADOR"` (orquestado por `VerificarInmuebleUseCase`), emitiendo `InmuebleVerificado` o `InmueblePausadoPorSpam`. Solo los estados `PUBLICADO` y `VERIFICADO` son visibles en `BusquedaGeoespacialService`.
* **Alternativas descartadas:**
  * *Publicación directa sin validación previa ni control de rol:* permitiría spam comercial, suplantación del `Propietario` y fichas sin `DimensionReferencial` ni `CroquisReferencial`, invalidando la comparación técnica.
  * *Validación exclusiva en formularios de UI:* fácilmente evadible y sin garantías ante llamadas directas a casos de uso o APIs futuras.
* **Consecuencias:**
  * *Positivas:* Catálogo depurado de spam, trazabilidad por eventos de dominio, diferenciación clara entre `PUBLICADO` y `VERIFICADO` por el `Administrador`, y reglas `RN-03`, `RN-07` y `RN-09` blindadas en el agregado raíz.
  * *Negativas / Trade-offs:* Introduce fricción controlada en el flujo de alta del `Propietario` (debe completar identidad, dimensiones y croquis antes de pasar de `BORRADOR` / `EN_REVISION` a `PUBLICADO`) y requiere capacidad operativa del `Administrador` para auditar y verificar.
