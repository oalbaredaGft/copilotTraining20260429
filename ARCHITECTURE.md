# ARCHITECTURE - Plataforma Reactiva de Monitoreo y Alertas IoT

## 1. Propósito de este documento
Este documento define la arquitectura técnica que una IA (y el equipo) debe seguir para construir piezas coherentes entre sí.

Objetivos:
- Garantizar consistencia entre frontend, backend, streaming y alertas.
- Establecer contratos de datos y de integración.
- Reducir ambigüedad al generar nuevas funcionalidades.
- Hacer explícitas las decisiones de diseño y sus trade-offs.

Alcance:
- MVP alineado con SPEC.
- Monitoreo en tiempo real, alertas IoT y eventos en streaming.
- Stack tecnológico recomendado, con alternativas.

---

## 2. Principios de arquitectura
- Reactividad primero: los cambios en estado operativo deben propagarse en tiempo real al dashboard.
- Contratos estables: eventos y alertas se rigen por esquemas versionados.
- Acoplamiento débil: módulos conectados por eventos y APIs claras.
- Evolución incremental: diseño orientado a MVP, escalable en fases posteriores.
- Observabilidad por defecto: trazas, logs y métricas desde el inicio.

---

## 3. Componentes del sistema

## 3.1 Vista de alto nivel
1. Frontend Dashboard
2. API Gateway / Backend API
3. SSE Delivery Service
4. Event Ingestion Service
5. Event Stream Broker
6. Alert Rules Engine
7. Alert Management Service
8. Persistence Layer
9. AuthN/AuthZ Provider
10. Observability Stack

## 3.2 Definición de componentes

### 1) Frontend Dashboard
Responsabilidad:
- Mostrar métricas, estado y alertas en tiempo real.
- Gestionar conexión SSE, reconexión y estado de canal.
- Ejecutar acciones de operador (ack/resolver/silenciar según rol).

Entradas:
- Eventos SSE de métricas, estado y alertas.
- Respuestas REST para consultas puntuales (histórico, catálogos, filtros).

Salidas:
- Comandos de operación (ack/resolver/silenciar alertas).
- Parámetros de filtro y contexto de visualización.

### 2) API Gateway / Backend API
Responsabilidad:
- Exponer endpoints REST para operaciones de consulta y comando.
- Validar autenticación/autorización.
- Enrutar solicitudes hacia servicios internos.

Entradas:
- Requests frontend y sistemas autorizados.

Salidas:
- Respuestas API normalizadas.
- Eventos de auditoría de acciones de usuario.

### 3) SSE Delivery Service
Responsabilidad:
- Mantener conexiones SSE activas por usuario/sesión.
- Filtrar y despachar eventos por canal lógico.
- Gestionar heartbeat y reconexión.

Entradas:
- Eventos ya procesados desde el broker.
- Contexto de permisos y filtros del usuario.

Salidas:
- Stream SSE al dashboard.

### 4) Event Ingestion Service
Responsabilidad:
- Recibir eventos desde dispositivos IoT/integraciones.
- Validar esquema y normalizar payload.
- Publicar eventos validados al broker.

Entradas:
- Mensajes de fuentes IoT (adaptadores HTTP/MQTT/etc.).

Salidas:
- Eventos normalizados en canales del broker.
- Rechazos de validación con motivos.

### 5) Event Stream Broker
Responsabilidad:
- Desacoplar productores y consumidores.
- Garantizar buffering y distribución de eventos.
- Permitir consumo paralelo por dominios (métricas, estado, alertas).

Entradas:
- Eventos de ingestión.

Salidas:
- Eventos para reglas, persistencia y SSE delivery.

### 6) Alert Rules Engine
Responsabilidad:
- Evaluar reglas de negocio sobre eventos entrantes.
- Generar alertas con severidad y contexto.
- Aplicar deduplicación y ventanas operativas.

Entradas:
- Eventos desde broker.
- Reglas activas de alertamiento.

Salidas:
- Alertas nuevas/actualizadas hacia Alert Management y SSE.

### 7) Alert Management Service
Responsabilidad:
- Gestionar ciclo de vida de alertas (nueva, reconocida, resuelta, silenciada).
- Registrar trazabilidad operativa.
- Exponer consultas de alertas activas e históricas.

Entradas:
- Alertas generadas por Rules Engine.
- Comandos de usuario desde API.

Salidas:
- Estado de alertas persistido.
- Eventos de cambio de estado de alerta.

### 8) Persistence Layer
Responsabilidad:
- Persistir eventos relevantes y alertas.
- Servir consultas históricas para UI y auditoría.

Subcomponentes:
- Base transaccional (alertas, usuarios, reglas, auditoría).
- Almacenamiento de series/eventos (según volumen objetivo en fase posterior).

### 9) AuthN/AuthZ Provider
Responsabilidad:
- Autenticación de usuarios.
- Emisión/validación de tokens.
- Resolución de roles y permisos.

### 10) Observability Stack
Responsabilidad:
- Métricas técnicas y de negocio.
- Logs estructurados y trazas distribuidas.
- Alertas de salud del sistema.

---

## 4. Flujos de datos e integraciones

## 4.1 Flujo A - Ingesta de eventos IoT
1. Dispositivo o adaptador publica evento en endpoint/protocolo soportado.
2. Event Ingestion valida estructura y metadatos mínimos.
3. Evento normalizado se publica en Event Stream Broker.
4. Consumidores internos procesan el evento (reglas, persistencia, SSE pipeline).

Resultado:
- Evento disponible para visualización y evaluación de alertas.

## 4.2 Flujo B - Generación de alerta
1. Alert Rules Engine consume evento del broker.
2. Evalúa reglas por tipo de evento/dispositivo.
3. Si se cumple condición, crea alerta con severidad.
4. Alert Management persiste y publica cambio de estado.
5. SSE Delivery entrega alerta en vivo al dashboard.

Resultado:
- Operador recibe alerta operable en tiempo real.

## 4.3 Flujo C - Operación de alertas por usuario
1. Usuario ejecuta acción (ack/resolver/silenciar) desde UI.
2. API valida token y permisos por rol.
3. Alert Management aplica transición de estado.
4. Cambio se guarda en auditoría.
5. Evento de cambio se emite a SSE para reflejo inmediato.

Resultado:
- Estado sincronizado entre backend y frontend con trazabilidad.

## 4.4 Flujo D - Reconexión SSE
1. Frontend detecta interrupción de stream.
2. Cliente inicia estrategia de reconexión.
3. Backend reestablece canal y reanuda emisión.
4. Dashboard refresca estado de conexión y datos corrientes.

Resultado:
- Continuidad operativa ante fallos transitorios de red.

## 4.5 Integraciones externas previstas
- Fuentes IoT: adaptadores para HTTP y/o MQTT (definición final en fase técnica).
- Identidad: proveedor OAuth2/OIDC corporativo o equivalente.
- Notificaciones (fase posterior): email/chat/incident management.

---

## 5. Stack tecnológico

## 5.1 Stack seleccionado para MVP (implementación actual)
Frontend:
- React 18 + TypeScript (Vite)
- Cliente SSE nativo (`EventSource`) con manejo de estado de conexión
- Estado local por dominio (sin librería externa pesada en MVP)

Backend:
- Node.js 20 LTS + TypeScript estricto
- NestJS 10 (HTTP + DI + Guards + Pipes)
- SSE nativo HTTP para canales de dashboard

Streaming / Event Bus:
- Implementación por puertos (`EventBusPort`)
- Adapter por defecto: `InMemoryEventBus` (mock)
- Adapter alternativo: `RedisStreamsEventBus` (activable por `EVENT_BUS_DRIVER=redis`)

Persistencia (MVP):
- Repositorios en memoria (`InMemoryAlertRepository`, `InMemoryEventRepository`, `InMemoryAuditRepository`)
- Pensados para ser reemplazados por PostgreSQL en fase de crecimiento sin cambiar dominio

Seguridad:
- JWT mock local emitido por `MockAuthProvider` (HS256, secret de entorno)
- RBAC en backend con guard NestJS (`viewer`, `operator`, `admin`)
- Reemplazable por OAuth2/OIDC real implementando `AuthProviderPort`

Sistemas externos mockeados:
- Auth provider (mock JWT local).
- Event Bus / Broker (in-memory por defecto).
- Repositorios / Persistencia (in-memory).
- Notificaciones externas (`MockNotificationAdapter`, no-op + log).
- Fuentes IoT (CLI/endpoint `MockIoTIngestionProducer` que genera eventos sintéticos).

Observabilidad (MVP):
- Logger estructurado JSON (interno)
- Hooks listos para OpenTelemetry / Prometheus en fase posterior

## 5.2 Stack alternativo (si se prioriza alto volumen desde inicio)
- Broker: Kafka desde día 1
- Procesamiento de stream: Kafka Streams/Flink (según complejidad de reglas)
- Almacenamiento de series: TimescaleDB o ClickHouse

---

## 6. Decisiones de diseño y trade-offs

### D-01 - SSE para dashboard en tiempo real (MVP)
Decisión:
- Usar SSE para envío unidireccional backend a frontend.

Ventajas:
- Simplicidad de implementación y operación.
- Reconexion automática en cliente.
- Menor complejidad frente a WebSocket cuando no se requiere full duplex.

Trade-off:
- Menos flexible para interacciones bidireccionales complejas.
- Limitaciones prácticas de concurrencia por conexión según infraestructura.

### D-02 - Arquitectura modular desacoplada por broker
Decisión:
- Separar ingestión, reglas, alertas y entrega SSE con mensajería interna.

Ventajas:
- Facilita escalado por componente.
- Reduce impacto de cambios en un módulo sobre otro.

Trade-off:
- Mayor complejidad operacional que un backend totalmente monolítico.
- Requiere estrategia clara de observabilidad end-to-end.

### D-03 - Consistencia eventual para vistas en tiempo real
Decisión:
- Priorizar disponibilidad y reactividad; aceptar pequeñas ventanas de consistencia eventual.

Ventajas:
- Mejor experiencia operativa en tiempo real.
- Menor acoplamiento transaccional entre servicios.

Trade-off:
- Puede existir desfase corto entre estado persistido y estado mostrado.

### D-04 - Monolito modular como punto de partida
Decisión:
- Implementar servicios lógicos en una base de código modular al inicio.

Ventajas:
- Menor costo de arranque para MVP.
- Despliegue y debugging más simples en etapa temprana.

Trade-off:
- Escalado independiente limitado frente a microservicios puros.
- Posible necesidad de extracción de servicios en fase de crecimiento.

### D-05 - Semántica de entrega
Decisión:
- At-least-once en pipeline de eventos, con deduplicación funcional en alertas.

Ventajas:
- Más robusto ante fallos transitorios de red/procesamiento.

Trade-off:
- Posibles duplicados que deben manejarse aguas abajo.
- Exactly-once eleva significativamente la complejidad para MVP.

### D-06 - Metas de performance como TBD en esta fase
Decisión:
- Mantener latencia, throughput y SLA como objetivos por definir con stakeholders.

Ventajas:
- Permite avanzar diseño sin suposiciones no validadas.

Trade-off:
- Sin números finales no se puede cerrar capacity planning productivo.

---

## 7. Contratos técnicos para construcción coherente por IA

## 7.1 Convenciones de dominio
- device_id: identificador único de origen de evento.
- event_type: categoría funcional del evento.
- severity: info, warning, critical.
- alert_status: new, acknowledged, resolved, silenced.
- occurred_at: timestamp de ocurrencia en origen.
- processed_at: timestamp de procesamiento en plataforma.

## 7.2 Esquema canónico de evento (JSON)
```json
{
  "event_id": "uuid",
  "device_id": "string",
  "event_type": "string",
  "source": "string",
  "payload": {},
  "occurred_at": "2026-04-29T12:00:00Z",
  "received_at": "2026-04-29T12:00:01Z",
  "schema_version": "v1"
}
```

## 7.3 Esquema canónico de alerta (JSON)
```json
{
  "alert_id": "uuid",
  "device_id": "string",
  "rule_id": "string",
  "severity": "critical",
  "status": "new",
  "title": "string",
  "description": "string",
  "dedup_key": "string",
  "occurred_at": "2026-04-29T12:00:01Z",
  "updated_at": "2026-04-29T12:00:02Z",
  "schema_version": "v1"
}
```

## 7.4 Contratos de interfaz mínimos
API REST:
- GET /api/alerts?status=&severity=&device_id=
- PATCH /api/alerts/{id}/ack
- PATCH /api/alerts/{id}/resolve
- PATCH /api/alerts/{id}/silence
- GET /api/events/history?from=&to=&device_id=&event_type=

SSE:
- GET /api/sse?channels=metrics,status,alerts
- Evento SSE con campos: id, event, data, retry

Canales lógicos SSE:
- metrics
- status
- alerts

## 7.5 Reglas para generación asistida por IA
- No crear nuevos campos de evento/alerta sin versionar schema.
- Toda acción de cambio de estado en alertas debe registrar auditoría.
- Toda operación sensible debe validar RBAC.
- Toda nueva vista de UI en tiempo real debe consumir un canal SSE definido.
- Evitar acoplar reglas de alertas al frontend.

---

## 8. Seguridad y cumplimiento técnico
- Autenticación obligatoria para APIs y canal SSE.
- Autorización RBAC para acciones de operador.
- Logs sin datos sensibles en texto plano.
- Trazabilidad de cambios de alerta como requisito mínimo de auditoría.
- TLS en tránsito para todas las integraciones.

---

## 9. Escalabilidad y evolución

Fase MVP:
- Monolito modular + broker liviano.
- Optimización para entrega rápida y validación de negocio.

Fase crecimiento:
- Extraer servicios con mayor carga (ingesta, rules engine, SSE delivery).
- Migrar broker a Kafka si volumen/retención lo requiere.
- Incorporar particionamiento y políticas de retención por dominio.

Fase avanzada:
- Procesamiento de stream complejo.
- Analítica histórica avanzada.
- Integraciones de escalado y notificación externas.

---

## 10. Riesgos técnicos y mitigaciones
- Riesgo: saturación de conexiones SSE.
  Mitigación: balanceo horizontal, heartbeat, límites por tenant/usuario.

- Riesgo: duplicados de eventos/alertas.
  Mitigación: dedup_key, ventanas de deduplicación y control idempotente.

- Riesgo: crecimiento de histórico sin estrategia de retención.
  Mitigación: políticas de TTL/particionado y archivado por etapas.

- Riesgo: ambigüedad en reglas de negocio.
  Mitigación: catálogo de reglas versionado y pruebas de contrato.

---

## 11. Open points (TBD)
- Objetivo de latencia extremo a extremo.
- Throughput objetivo de eventos por segundo.
- SLA/SLO productivo.
- Protocolo IoT definitivo por tipo de dispositivo.
- Estrategia exacta de retención histórica por dominio.
