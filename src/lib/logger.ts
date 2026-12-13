/** Logger minimo de la demo: solo consola, sin servicios de monitoreo externos. */
type LogFields = Record<string, unknown>;
export function initErrorMonitoring() { /* demo: sin monitoreo externo */ }
export function setLoggerUser(_userId: string | null) { /* demo */ }
export function logEvent(event: string, fields: LogFields = {}) {
  if (import.meta.env?.DEV) console.debug('[evento]', event, fields);
}
export function logError(event: string, error: unknown, fields: LogFields = {}) {
  console.error('[error]', event, error, fields);
}
