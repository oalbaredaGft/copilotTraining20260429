# IoT Monitoring Platform - MVP

Plataforma reactiva de monitoreo y alertas IoT. Implementación MVP siguiendo [SPEC.md](SPEC.md), [ARCHITECTURE.md](ARCHITECTURE.md) y [AGENTS.md](AGENTS.md).

> Todos los sistemas externos están **mockeados** para ejecución 100% local sin dependencias.

## Stack

- Backend: Node.js 20 + TypeScript estricto + **NestJS 10** + SSE nativo.
- Frontend: React 18 + TypeScript + Vite + cliente `EventSource` con reconexión.
- Contratos: paquete `@iot/contracts` con esquemas **zod** versionados (`schema_version: v1`).
- Persistencia MVP: **repositorios en memoria** (`InMemoryAlertRepository`, `InMemoryEventRepository`, `AuditService`).
- Event bus: `InMemoryEventBus` por defecto (puerto `EventBusPort`, adapter Redis Streams sustituible).
- Auth: **mock JWT local** (`MockAuthProvider`) con RBAC `viewer | operator | admin`.
- Fuentes IoT: simulador CLI ([apps/backend/src/cli/simulate-events.ts](apps/backend/src/cli/simulate-events.ts)).

## Estructura

```
apps/
  backend/   NestJS API + SSE + rules engine + mocks
  frontend/  Dashboard React + SSE
packages/
  contracts/ Schemas y tipos compartidos (zod)
```

## Comandos

Instalación:

```powershell
npm install
```

Desarrollo (backend + frontend en paralelo):

```powershell
npm run dev
```

- Backend: http://localhost:3000/api
- Frontend: http://localhost:5173

Validación:

```powershell
npm run typecheck
npm run test
npm run validate
```

Simular eventos IoT (en una tercera terminal, con backend corriendo):

```powershell
npm run simulate:events
```

## Usuarios mock

| usuario  | password | rol      |
|----------|----------|----------|
| viewer   | viewer   | viewer   |
| operator | operator | operator |
| admin    | admin    | admin    |

## Endpoints principales

- `POST /api/auth/login` (público)
- `GET  /api/health` (público)
- `POST /api/events/ingest` (autenticado)
- `GET  /api/events/history?from=&to=&device_id=&event_type=`
- `GET  /api/alerts?status=&severity=&device_id=`
- `PATCH /api/alerts/:id/ack` (operator/admin)
- `PATCH /api/alerts/:id/resolve` (operator/admin)
- `PATCH /api/alerts/:id/silence` (operator/admin)
- `GET  /api/sse?channels=metrics,status,alerts&token=...` (autenticado)

## Mocks vs sistemas reales

| Componente         | Implementación MVP             | Reemplazo futuro                            |
|--------------------|--------------------------------|---------------------------------------------|
| Auth provider      | `MockAuthProvider` (JWT local) | OIDC real implementando `AuthProviderPort`  |
| Event bus          | `InMemoryEventBus`             | `RedisStreamsEventBus` vía `EVENT_BUS_DRIVER=redis` |
| Persistencia       | Repos en memoria               | PostgreSQL + repos persistentes             |
| Notificaciones     | No-op (logger)                 | Adapter email/chat/incident                 |
| Fuentes IoT        | CLI `simulate-events`          | Adaptadores HTTP/MQTT reales                |

## Casos de uso cubiertos

- UC-01 / CA-01..04: dashboard con SSE, estado de conexión visible y reconexión automática.
- UC-02 / CA-05..06: rules engine genera alertas en vivo a partir de eventos.
- UC-03 / CA-07: ack/resolve/silence con auditoría (`user_id`, timestamp, transición).
- UC-04 / CA-11: filtros UI mapean 1:1 a parámetros backend.
- UC-05 / CA-03: cliente SSE reintenta con backoff exponencial.
- CA-08: deduplicación por `dedup_key` y ventana `DEDUP_WINDOW_MS`.

## Pruebas incluidas

- `packages/contracts`: contrato de schemas (event, alert, transiciones).
- `apps/backend`: unit + integración (rules engine, dedup, RBAC, auth obligatoria).

## Notas

- Esta versión sigue D-04 (monolito modular). Los puertos (`EventBusPort`, repos, `MockAuthProvider`) permiten extraer servicios sin reescribir dominio.
- `schema_version: v1` es obligatorio en todos los payloads (no romper contratos sin versionado).
