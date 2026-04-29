# AGENTS.md

Guia de ejecucion para agentes (humanos o IA) antes y durante cambios de codigo en este repositorio.

Este archivo define como trabajar de forma coherente con [SPEC.md](SPEC.md) y [ARCHITECTURE.md](ARCHITECTURE.md).

## 1. Orden de lectura antes de tocar codigo
1. Leer [SPEC.md](SPEC.md).
2. Leer [ARCHITECTURE.md](ARCHITECTURE.md).
3. Leer este archivo [AGENTS.md](AGENTS.md).
4. Leer [.github/copilot-instructions.md](.github/copilot-instructions.md) si existe.

Checklist minimo previo:
- Confirmar alcance MVP y fuera de alcance.
- Confirmar contratos de evento/alerta y canales SSE.
- Confirmar restricciones de negocio y seguridad (RBAC, auditoria).
- Definir que pruebas validan el cambio antes de implementarlo.

## 2. Convivencia con .github/copilot-instructions.md
Este archivo convive con [.github/copilot-instructions.md](.github/copilot-instructions.md), no lo reemplaza.

Regla de aplicacion:
- [.github/copilot-instructions.md](.github/copilot-instructions.md): reglas globales de asistente y estilo de colaboracion.
- [AGENTS.md](AGENTS.md): reglas tecnicas y operativas de este repo.
- Si aparece un AGENTS.md anidado en subdirectorio, aplica para ese subarbol y complementa al de raiz.

En caso de conflicto:
- Priorizar la regla mas estricta.
- Si persiste ambiguedad, seguir la arquitectura definida en [ARCHITECTURE.md](ARCHITECTURE.md).

## 3. Como construir, testear y validar

Nota: el repo puede estar en etapa inicial. Si falta algun script, crearlo en el PR y documentar su uso.

Comandos base esperados (Node.js + TypeScript):
- Instalar dependencias: `npm ci`
- Desarrollo local: `npm run dev`
- Build: `npm run build`
- Lint: `npm run lint`
- Typecheck: `npm run typecheck`
- Unit tests: `npm test`
- Integracion/e2e: `npm run test:e2e`
- Validacion completa: `npm run validate` (agrega lint + typecheck + test)

Criterio minimo de validacion por cambio:
1. El codigo compila sin errores.
2. Lint y typecheck en verde.
3. Pruebas del area modificada en verde.
4. Si se tocan contratos (eventos/alertas/API), agregar o actualizar pruebas de contrato.

## 4. Convenciones de codigo y estilo

Reglas generales:
- TypeScript estricto en frontend y backend.
- Evitar `any` salvo excepcion justificada en comentario corto.
- Funciones pequenas, cohesion alta, acoplamiento bajo.
- Errores con contexto: codigo, causa y accion sugerida.
- Logs estructurados (JSON) en backend.
- Nombres claros por dominio (event, alert, rule, device).

Naming:
- Archivos: `kebab-case`.
- Variables y funciones: `camelCase`.
- Tipos/interfaces/clases: `PascalCase`.
- Constantes: `UPPER_SNAKE_CASE`.

SSE/API:
- No romper contratos existentes sin versionado.
- Mantener payloads pequenos y estables.
- Incluir `event_id`/`alert_id`, timestamps y `schema_version`.

## 5. Comandos utiles y estructura

Comandos utiles de diagnostico:
- Buscar texto: `rg "texto" .`
- Listar archivos: `rg --files`
- Ejecutar una prueba: `npm test -- nombre.test.ts`
- Revisar tipos: `npm run typecheck`

Estructura objetivo recomendada:
- `apps/frontend/` -> Dashboard React + SSE client
- `apps/backend/` -> API + SSE delivery + servicios de dominio
- `packages/contracts/` -> Schemas y tipos compartidos (eventos/alertas)
- `packages/shared/` -> utilidades comunes
- `infra/` -> compose, manifests, provisioning
- `docs/` -> documentacion tecnica adicional

Si la estructura real cambia, mantener actualizado este archivo.

## 6. Reglas especificas por area

### 6.1 Frontend (dashboard reactivo)
- Toda vista en tiempo real debe declarar su canal SSE (`metrics`, `status`, `alerts`).
- Manejar estados de conexion: connected, reconnecting, disconnected.
- No codificar reglas de alerta en UI; la UI solo representa estado.
- Filtros de UI deben mapear 1:1 a parametros de API/stream.

### 6.2 Backend API
- Validar autenticacion y RBAC en endpoints de comando.
- Respuestas consistentes con codigos HTTP correctos.
- Cambios de estado de alertas siempre con auditoria.
- Mantener idempotencia en operaciones sensibles cuando aplique.

### 6.3 SSE Delivery
- Enviar heartbeats periodicos.
- Soportar reconexion de cliente sin duplicar efectos de negocio.
- Aislar canales por permisos de usuario/rol.
- Evitar bloquear el stream por eventos malformados.

### 6.4 Ingestion y streaming
- Validar schema al ingreso.
- Publicar solo eventos normalizados.
- Preservar metadatos minimos: origen, tipo, timestamps, version.
- Asumir semantica at-least-once y manejar deduplicacion aguas abajo.

### 6.5 Rules Engine y alertas
- Reglas versionadas y testeables.
- Deduplicacion configurable por `dedup_key` y ventana temporal.
- Transiciones validas de estado: new -> acknowledged -> resolved, con opcion silenced.
- Toda alerta debe ser trazable desde evento origen.

### 6.6 Persistencia
- Separar entidades transaccionales de almacenamiento de eventos.
- Aplicar politicas de retencion/TTL cuando corresponda.
- Indices en campos de consulta frecuente (status, severity, device_id, occurred_at).

### 6.7 Seguridad y observabilidad
- No registrar secretos ni datos sensibles en logs.
- Trazas correlables por `trace_id`/`event_id`.
- Exponer metricas minimas: latencia, errores, throughput, conexiones SSE activas.

## 7. Definicion de terminado (DoD)
Un cambio se considera terminado si:
1. Cumple alcance funcional definido en [SPEC.md](SPEC.md).
2. Respeta decisiones y contratos de [ARCHITECTURE.md](ARCHITECTURE.md).
3. Pasa build, lint, typecheck y pruebas relevantes.
4. Incluye pruebas nuevas/actualizadas si cambia comportamiento.
5. Actualiza documentacion afectada (incluyendo este archivo si aplica).

## 8. Reglas para AGENTS.md anidados
Si se crea un AGENTS.md en un subdirectorio:
- Debe enfocarse solo en ese dominio/subsistema.
- No debe contradecir reglas globales de seguridad y contratos.
- Debe incluir comandos locales del submodulo y pruebas especificas.
- Debe enlazar al AGENTS de raiz para contexto general.
