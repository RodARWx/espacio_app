# ESPACIO — Plataforma de Búsqueda, Evaluación y Agendamiento de Inmuebles

> *No busques solamente un inmueble. Encuentra el espacio que realmente necesitas.*

Proyecto de **Arquitectura de Software** (Séptimo Semestre · Ingeniería en Sistemas de Información · Universidad Central del Ecuador). Plataforma web Mobile-First desarrollada en **Next.js 15**, **React 19** y **TypeScript (`strict: true`)**, organizada como un **Monolito Modular orientado a DDD (Domain-Driven Design)** y **Arquitectura Limpia / Hexagonal**.

---

## 1. Enlaces Públicos del Proyecto

- **Repositorio GitHub:** https://github.com/RodARWx/espacio_app
- **Diseño UI/UX en Figma:** https://www.figma.com/make/NzPtJFaIDtlQUoWuJVoRqR/App-inmobiliaria-ESPACIO-Ecuador?p=f
- **Documentación en Confluence (Espacio EA):** https://dayanajacome47.atlassian.net/wiki/spaces/EA/pages/10813451/12.+Decisiones+ADR

---

## 2. Arquitectura y Lenguaje Ubicuo (DDD)

ESPACIO separa sus responsabilidades en **Contextos Delimitados** y **4 capas** con regla de dependencia estricta hacia el dominio (`infrastructure` y `app/components` → `application` → `domain`, sin importar React, Next.js ni infraestructura concreta dentro de `src/domain/` o `src/application/`):

- **Subdominio Core (`src/domain/busqueda-catalogo/`):** Búsqueda geoespacial por radio con cálculo de Haversine, paginación estricta de máximo 10 `Inmueble` por lote (`RN-10`) y comparador técnico (`ComparadorEspacialService`).
- **Subdominio de Soporte (`src/domain/agendamiento-visitas/`):** Gestión concurrente de `SolicitudVisita` y `FranjaHoraria` sin solapamientos (`RN-01`, `RN-02`, `RN-05`, `RN-06`, `RN-08`).
- **Gestión y Verificación (`src/domain/gestion-verificacion/`):** Agregado `Inmueble`, `DimensionReferencial`, `CroquisReferencial`, `VerificacionAnunciante` y auditoría administrativa (`RN-03`, `RN-04`, `RN-07`, `RN-09`).
- **Núcleo Compartido (`src/domain/shared/`):** `DomainEvent`, `DomainRuleViolationException` y tipos del Lenguaje Ubicuo.
- **Casos de Uso (`src/application/`):** `BuscarInmueblesUseCase`, `CompararInmueblesUseCase`, `PublicarInmuebleUseCase`, `VerificarInmuebleUseCase`, `SolicitarVisitaUseCase` y `ConfirmarVisitaUseCase`.
- **Infraestructura (`src/infrastructure/`):** `InMemoryInmuebleRepository`, `InMemoryAgendaRepository` y semilla `datosIniciales.ts`.
- **Presentación (`src/app/` y `src/components/`):** Interfaz Mobile-First en Next.js 15 y Tailwind CSS.

---

## 3. Instalación, Ejecución y Pruebas

```bash
# 1. Instalar dependencias
npm install

# 2. Ejecutar servidor de desarrollo
npm run dev

# 3. Ejecutar pruebas unitarias y de casos de uso (Vitest)
npm test

# 4. Verificar compilación de producción
npm run build