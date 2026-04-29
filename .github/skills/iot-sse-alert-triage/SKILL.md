---
name: iot-sse-alert-triage
description: Diagnostica problemas de flujo en tiempo real (SSE, ingesta, reglas y alertas) para este MVP IoT.
---

# IoT SSE Alert Triage

Usa esta skill cuando el dashboard no se actualiza, no se generan alertas, o hay dudas sobre reconexion SSE, RBAC y deduplicacion.

## Objetivo

Validar rapidamente el pipeline completo:
1. autenticacion mock,
2. ingesta de eventos,
3. evaluacion de reglas,
4. generacion y ciclo de alertas,
5. emision SSE y estado de conexion.

## Procedimiento

1. Confirmar salud del backend.
- Ejecuta: Invoke-RestMethod -Method GET -Uri http://localhost:3000/api/health | ConvertTo-Json
- Esperado: status ok.

2. Obtener token mock.
- Ejecuta login con operator/operator en POST /api/auth/login.
- Esperado: token JWT y rol operator.

3. Inyectar evento que dispare regla.
- Publica evento temperature.read con payload value > 75 en POST /api/events/ingest.
- Esperado: 202 y evento normalizado.

4. Verificar alerta creada.
- Consulta GET /api/alerts con Bearer token.
- Esperado: alerta con rule_id rule.temp.high@v1 y status new.

5. Verificar RBAC y auditoria.
- Con viewer intenta PATCH /api/alerts/:id/ack.
- Esperado: 403.
- Con operator ejecuta ack/resolve/silence.
- Esperado: transiciones validas y registro de auditoria.

6. Verificar SSE.
- Suscribe GET /api/sse?channels=metrics,status,alerts&token=...
- Esperado: eventos status inicial, heartbeat periodico y frames de alerts/metrics.

## Checklist de salida

- Backend responde health.
- Login mock funciona.
- Ingesta valida y normaliza.
- Rules engine genera alerta cuando aplica.
- Deduplicacion evita ruido dentro de ventana.
- RBAC bloquea viewer y permite operator/admin.
- SSE entrega status, metrics, alerts y heartbeat.

## Si falla algo

- 401: revisar token o expiracion.
- 403: revisar rol del usuario.
- 400 invalid_event: revisar formato datetime ISO y schema_version.
- Sin alertas: revisar umbral de regla y dedup_key en ventana activa.
- Sin SSE: revisar token en query y canales solicitados.
