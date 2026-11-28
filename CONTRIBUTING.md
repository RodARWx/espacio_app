# Guía de Commits, Ramas y Buenas Prácticas — ESPACIO

Este documento define el estándar único de trabajo en GitHub para todo el equipo de **ESPACIO** (Arquitectura de Software · UCE). Cumplirlo garantiza trazabilidad limpia con **Jira (`EAS`)**, **Confluence** y la puntuación completa en los criterios de **Flujo de GitHub**, **Aporte Individual**, **Arquitectura** y **DDD**.

---

## 1. Reglas de Oro del Repositorio

1. **Cero commits directos a `main`:** La rama `main` solo recibe cambios mediante **Pull Request (PR) aprobado desde `dev`**.
2. **Todo nace de `dev`:** Cada tarea atómica de Jira (`EAS-*`) se desarrolla en su propia rama creada desde `dev` y se integra de vuelta a **`dev`** mediante un PR revisado.
3. **Trabajo individual visible (`git shortlog`):** Todos los integrantes deben subir commits con **contenido real** (código, pruebas, infraestructura, ADRs o documentación técnica — no solo cambios de espacios/formato) y **aprobar al menos 1–2 PRs** de compañeros.
4. **Enlace obligatorio a Jira en cada PR:** Todo PR debe incluir en su descripción el enlace directo a su tarea en Jira (ej. `https://sistemas-uce.atlassian.net/browse/EAS-5`), qué cambia y cómo se probó (el repositorio ya incluye `.github/PULL_REQUEST_TEMPLATE.md` para autocompletarlo).

---

## 2. Convención para Nombres de Ramas

Usa siempre minúsculas, guiones medios y el código del ticket de Jira:

```text
<tipo>/EAS-<numero>-<descripcion-corta>
```

| Tipo | Cuándo usar | Ejemplo real del proyecto |
| :--- | :--- | :--- |
| `feat` | Nueva funcionalidad, agregado, evento, repositorio o caso de uso | `feat/EAS-5-eventos-inmueble` |
| `fix` | Corrección de un error o regla rota | `fix/EAS-14-validacion-rn09` |
| `refactor` | Reestructuración sin cambiar comportamiento (ej. desacoplar UI) | `refactor/EAS-7-ui-busqueda-usecase` |
| `test` | Pruebas unitarias de dominio o aplicación (`RN-01`..`RN-10`) | `test/EAS-8-eventos-y-bordes` |
| `docs` | `README.md`, ADRs en `docs/adr/`, `context-map.md`, guías | `docs/EAS-11-adr` |

---

## 3. Formato Único de Commits (Conventional Commits)

Todo commit debe seguir estrictamente esta estructura:

```text
<tipo>(<alcance>): <descripción clara en imperativo y minúsculas>

[Cuerpo opcional: explica QUÉ regla (RN-XX) o decisión justifica el cambio y referencia EAS-XX]
```

### Tipos permitidos (`<tipo>`)
* **`feat`**: Nuevo componente de dominio, caso de uso, repositorio, evento o pantalla.
* **`fix`**: Corrección de bug o ajuste de invariante (`RN-XX`).
* **`test`**: Creación o ampliación de pruebas en Vitest (`invariantes.test.ts` o `application/__tests__/`).
* **`refactor`**: Mejora interna de estructura/capas sin alterar la lógica externa.
* **`docs`**: Documentación técnica (`README.md`, `CONTRIBUTING.md`, `docs/adr/`, `docs/context-map.md`).
* **`style`**: Ajustes visuales CSS/Tailwind alineados a Figma que no cambian lógica.
* **`chore`**: Configuración de dependencias, scripts o mantenimiento menor.

### Alcances oficiales (`<alcance>`)
Usa alcances coherentes con los **Contextos Delimitados** y **capas** del proyecto:
* **Por capa:** `domain`, `application`, `infra`, `ui`, `tests`, `docs`, `adr`, `repo`
* **Por contexto:** `busqueda`, `agenda`, `gestion`

### Ejemplos Correctos vs. Incorrectos

| ❌ Prohibido (Baja nota en rúbrica) | ✅ Correcto (Conventional Commits) |
| :--- | :--- |
| `avance` / `subiendo cambios` | `feat(gestion): emitir eventos de dominio en agregado Inmueble (EAS-5)` |
| `arreglado` / `fix bug` | `fix(busqueda): validar tamanoLote maximo 10 en BusquedaGeoespacialService (RN-10)` |
| `pruebas` | `test(agenda): agregar cobertura de antisolapamiento y eventos RN-01 (EAS-8)` |
| `actualice readme` | `docs(repo): agregar enlaces publicos, ejecucion y declaracion de IA (EAS-9)` |
| `cambio en la pagina` | `refactor(ui): conectar comparador de page.tsx a CompararInmueblesUseCase (EAS-7)` |

> **Regla de redacción:** Escribe el título en **imperativo** (*"crear"*, *"emitir"*, *"agregar"*, *"conectar"*, no *"creando"* ni *"creé"*), en **50–72 caracteres** máximo y sin punto final.

---

## 4. Checklist Técnico Obligatorio Antes de Hacer `git push`

### A. Arquitectura por Capas (Criterio 1)
* `src/domain/` **NO** puede importar `react`, `next`, `lucide-react`, `src/infrastructure/`, `src/application/` ni `src/app/`.
* `src/application/` **NO** puede importar `react`, `next` ni implementaciones concretas de `src/infrastructure/` (solo usa interfaces de `src/domain/`).
* `src/app/` y `src/components/` solo consumen **Casos de Uso** de `src/application/` (no importan `datosIniciales` ni reglas de negocio directas).

### B. Lenguaje Ubicuo DDD (Criterio 2)
Usa en nombres de clases, variables, commits y UI exactamente los términos oficiales del glosario:
* **Sí:** `Inmueble`, `SolicitudVisita`, `FranjaHoraria`, `DimensionReferencial`, `CroquisReferencial`, `VerificacionAnunciante`, `FiltroGeoespacial`, `CodigoQR`, `Arrendatario`, `Propietario`, `Administrador`.
* **Prohibido:** `Property`, `Listing`, `Booking`, `Appointment`, `Slot`, `Casa`, `Depa`, `Cita`, `Turno`.

### C. Pruebas y Build en Verde (Criterio 3)
Antes de subir tu rama, ejecuta siempre:

```bash
npm test
npm run build
```

* Si agregas o tocas una regla de negocio, el nombre del test debe incluir su código (`RN-01`..`RN-10`).
* Nunca subas código que rompa TypeScript o `next build`.

---

## 5. Flujo Paso a Paso para Cada Tarea en GitHub

```bash
# 1. Asegúrate de partir siempre desde la última versión de dev
git checkout dev
git pull origin dev

# 2. Crea la rama de tu tarea Jira (ejemplo: EAS-5)
git checkout -b feat/EAS-5-eventos-inmueble

# 3. Trabaja, verifica pruebas y compilación
npm test
npm run build

# 4. Revisa tus cambios y haz commit con Conventional Commits
git status
git add <archivos-de-tu-tarea>
git commit -m "feat(gestion): emitir eventos de dominio en agregado Inmueble (EAS-5)"

# 5. Sube tu rama a GitHub
git push -u origin feat/EAS-5-eventos-inmueble
```

### Al abrir el Pull Request (PR)
1. En GitHub, selecciona **base: `dev`** ← **compare: `tu-rama`**.
2. Usa como título del PR el mismo formato Conventional Commit (ej. `feat(gestion): emitir eventos de dominio en Inmueble (EAS-5)`).
3. En la descripción (que se autocompleta desde `.github/PULL_REQUEST_TEMPLATE.md`), **pega obligatoriamente el enlace completo de la tarea en Jira**: `https://sistemas-uce.atlassian.net/browse/EAS-<numero>`.
4. Asigna al menos **1 revisor** de tu equipo (según el cruce de roles en Jira).
5. Quien revisa verifica:
   * Que el PR tenga el enlace real de la tarea en Jira.
   * Que los commits sigan esta guía.
   * Que no haya imports prohibidos dentro de `src/domain/` o `src/application/`.
   * Que `npm test` y `npm run build` pasen.
6. Una vez aprobado (**Approve**), fusiona hacia **`dev`** usando **Create a merge commit** (conserva el historial individual de autores para `git shortlog` y `git log --first-parent`).
7. Mueve el ticket en **Jira (`EAS`)** a **Done** y pega el link del PR en la página de Confluence si aplica.

---

## 6. Roles del Equipo, Tareas Atómicas (Jira) y Cruce de Revisiones

Para evitar conflictos en los mismos archivos y asegurar que **los 5 integrantes** tengan commits reales de contenido y revisiones de PR (Criterio 5), trabajamos bajo esta distribución oficial:

| Integrante | Rol en ESPACIO | Carpetas / Áreas bajo su responsabilidad | Tickets Jira (`EAS`) | Revisa PRs de |
| :--- | :--- | :--- | :--- | :--- |
| **Rodrigo Sango** (`RodARWx`) | **Tech Lead / Arquitecto de Capas & Git Flow** | `src/domain/shared/DomainEvent.ts`, puertos `InmuebleRepository` / `AgendaRepository`, `src/application/busqueda-catalogo/`, Confluence `10.1` y `11.1`, integración `dev → main` | `EAS-3`, `EAS-12`, `EAS-10` | Sebastián (`EAS-13`), Jhostin (`EAS-7`), Dayana (`EAS-4`, `EAS-11`) |
| **Jhostin Molina** | **UI/UX & Frontend Lead (Figma + Trazabilidad Visual)** | Prototipo público **Figma**, `src/app/page.tsx`, `src/components/`, Confluence `11.2` | `EAS-2`, `EAS-7`, `EAS-17` | Dayana (`EAS-9`) |
| **Dayana Jácome** | **Documentación DDD, ADRs & Gobernanza** | Acceso público Confluence, `08. Contextos y mapa`, `12. Decisiones (ADR)`, `docs/context-map.md`, `docs/adr/README.md`, `README.md` (con enlaces e IA) | `EAS-1`, `EAS-4`, `EAS-11`, `EAS-9` | Rodrigo (`EAS-3`), Jhostin (`EAS-17`) |
| **Sebastián Escuntar** (`siescuntar`) | **Domain & Infra Engineer (Catálogo y Verificación)** | Eventos en `Inmueble.ts`, `src/infrastructure/repositories/InMemoryInmuebleRepository.ts`, `src/application/gestion-verificacion/`, pruebas `application/` y Confluence `09.1–9.2` / `10.2` | `EAS-5`, `EAS-13`, `EAS-14`, `EAS-18` | Ioshua (`EAS-6`, `EAS-8`, `EAS-16`) |
| **Ioshua Rosero** | **Domain & QA Engineer (Agendamiento y Calidad)** | Eventos en `SolicitudVisita`/`AgendaService`, `src/infrastructure/repositories/InMemoryAgendaRepository.ts`, `src/application/agendamiento-visitas/`, pruebas `invariantes.test.ts` y Confluence `10.3` | `EAS-6`, `EAS-15`, `EAS-16`, `EAS-8` | Sebastián (`EAS-5`, `EAS-14`, `EAS-18`) |

> **Regla de convivencia en GitHub:** Cada persona abre ramas **solo** sobre sus tickets asignados (`EAS-*`) y **nunca aprueba ni fusiona su propio PR sin revisión de otro integrante**.

