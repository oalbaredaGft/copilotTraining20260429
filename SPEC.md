# SPEC - Plataforma Reactiva de Monitoreo y Alertas IoT

## 1. Qué hace el producto y para quién

### 1.1 Descripción del producto
La plataforma permite monitorear eventos en tiempo real provenientes de dispositivos IoT y sistemas conectados, visualizar su estado en un dashboard reactivo y gestionar alertas operativas de forma continua.

El sistema expone eventos al frontend mediante SSE (Server-Sent Events), para que la interfaz se actualice automáticamente sin recargar página.

### 1.2 Público objetivo
- Operadores de monitoreo: supervisan estado de dispositivos, métricas y alertas activas.
- Responsables de operaciones: priorizan y gestionan incidentes críticos.
- Equipos técnicos de soporte: investigan patrones de fallos y seguimiento de eventos.
- Product owner/negocio: validan salud operacional y tiempos de respuesta.

---

## 2. Qué problema resuelve

### 2.1 Problema actual
En escenarios con múltiples dispositivos/eventos:
- La información llega de forma fragmentada.
- Las alertas críticas pueden detectarse tarde.
- La operación depende de revisiones manuales o tableros no reactivos.
- Se dificulta el seguimiento del ciclo de vida de una alerta (nueva, reconocida, resuelta).

### 2.2 Solución propuesta
La plataforma centraliza el flujo de eventos y ofrece:
- Visualización en tiempo real del estado operacional.
- Detección y notificación de alertas basada en reglas.
- Seguimiento de alertas y acciones operativas desde una única interfaz.
- Base para una operación más proactiva y con menor tiempo de reacción.

---

## 3. Casos de uso principales

### UC-01 - Ver dashboard en tiempo real
Actor principal: Operador de monitoreo

Precondiciones:
- Usuario autenticado con acceso al dashboard.
- Fuente de eventos activa.

Flujo principal:
1. El operador abre el dashboard.
2. El frontend establece conexión SSE con el backend.
3. Se reciben eventos de métricas/estado en streaming.
4. El dashboard actualiza tarjetas, indicadores y listas en vivo.

Resultado esperado:
- El operador visualiza el estado actualizado sin refrescar manualmente.

### UC-02 - Generar alerta por condición IoT
Actor principal: Sistema de reglas de alertas

Precondiciones:
- Existe una regla activa (ejemplo: temperatura > umbral).

Flujo principal:
1. Llega evento de sensor en streaming.
2. El motor de reglas evalúa la condición.
3. Si se cumple, se genera alerta con severidad.
4. La alerta se publica al dashboard en tiempo real.

Resultado esperado:
- La alerta aparece en la vista de alertas activas.

### UC-03 - Reconocer y gestionar una alerta
Actor principal: Operador de monitoreo

Precondiciones:
- Existe al menos una alerta activa.

Flujo principal:
1. El operador selecciona una alerta.
2. Cambia estado a reconocida (acknowledged) o resuelta.
3. El sistema registra usuario, timestamp y nuevo estado.
4. La lista de alertas se actualiza en tiempo real.

Resultado esperado:
- Queda trazabilidad de la gestión operativa de la alerta.

### UC-04 - Filtrar eventos y alertas por contexto
Actor principal: Operador de monitoreo

Precondiciones:
- Existen eventos/alertas de distintos dispositivos o tipos.

Flujo principal:
1. El operador aplica filtros (dispositivo, severidad, tipo, ventana temporal).
2. El backend devuelve/streaming ajustado al filtro.
3. El dashboard refleja únicamente elementos relevantes.

Resultado esperado:
- El operador reduce ruido y prioriza incidentes críticos.

### UC-05 - Mantener continuidad ante reconexión SSE
Actor principal: Frontend de dashboard

Precondiciones:
- Sesión activa de usuario.

Flujo principal:
1. Se interrumpe temporalmente la conexión SSE.
2. El cliente intenta reconectar automáticamente.
3. Se reanuda recepción de eventos.
4. El dashboard recupera estado operativo vigente.

Resultado esperado:
- Impacto mínimo en la operación durante fallos transitorios de red.

---

## 4. Criterios de aceptación

### 4.1 Dashboard y SSE
- CA-01: Al abrir el dashboard, la conexión SSE se establece correctamente y el estado de conexión es visible para el usuario.
- CA-02: Cuando llega un evento válido, la vista correspondiente se actualiza sin refresco manual.
- CA-03: Si la conexión SSE cae, el cliente inicia reconexión automática y notifica estado de reconectando/conectado.
- CA-04: El sistema soporta suscripción a al menos los canales lógicos de métricas, estado y alertas.

### 4.2 Alertas IoT
- CA-05: Dada una regla activa, si un evento cumple la condición, se crea una alerta con severidad y timestamp.
- CA-06: La alerta creada aparece en el dashboard de alertas activas en tiempo real.
- CA-07: Un operador autorizado puede reconocer o resolver una alerta, quedando registro de usuario y fecha/hora.
- CA-08: Alertas duplicadas dentro de una misma ventana operativa deben consolidarse o marcarse para evitar ruido excesivo (regla de deduplicación configurable).

### 4.3 Eventos en streaming
- CA-09: El backend recibe y procesa eventos entrantes de múltiples dispositivos/fuentes.
- CA-10: Cada evento procesado conserva identificador, timestamp, origen y tipo.
- CA-11: El sistema distribuye eventos al dashboard respetando filtros aplicados por el usuario.

### 4.4 Criterios TBD (a definir en iteración posterior)
- CA-12: Objetivo de latencia extremo a extremo (TBD).
- CA-13: Throughput esperado de eventos por segundo (TBD).
- CA-14: Disponibilidad mínima del servicio en operación (TBD).

---

## 5. Restricciones de negocio

- RB-01: La primera versión debe entregarse como MVP funcional para validación operativa temprana.
- RB-02: El alcance se limita a monitoreo en tiempo real, alertas y streaming; quedan fuera análisis predictivo avanzado y automatizaciones complejas.
- RB-03: Debe existir trazabilidad básica de gestión de alertas (quién, cuándo, estado).
- RB-04: El acceso a operaciones sensibles (reconocer/resolver/silenciar alertas) debe estar restringido por rol.
- RB-05: El diseño de la solución debe mantenerse agnóstico de stack en esta fase de definición.
- RB-06: Cualquier objetivo numérico de rendimiento (latencia, volumen, SLA) queda temporalmente como TBD hasta validación con stakeholders.
- RB-07: El producto debe priorizar claridad operacional y tiempo de reacción sobre complejidad funcional en el MVP.

---

## 6. Fuera de alcance (MVP)

- Modelos de predicción con ML para alertas inteligentes.
- Integraciones avanzadas multicanal (SMS, telefonía, escalado externo).
- Arquitectura de despliegue productivo detallada multi-región.
- Analítica histórica profunda y reportes ejecutivos complejos.

---

## 7. Supuestos

- Las fuentes de eventos entregan datos con formato acordado e identificadores de origen.
- El usuario final dispone de conectividad estable para operar dashboard en tiempo real.
- Se definirá en una fase posterior la matriz exacta de roles/permisos y métricas SLA/SLO.
