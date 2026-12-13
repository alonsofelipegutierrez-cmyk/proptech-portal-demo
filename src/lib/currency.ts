/**
 * Conversión de precio — UF, CLP y USD.
 *
 * Por qué existe:
 * Antes, el precio se mostraba como "CLP 4.095 UF" -- mezclando dos
 * unidades en una sola cifra, ambiguo hasta para un comprador chileno.
 * Ahora se muestra la UF como cifra principal (la unidad real en la que
 * cotiza el proyecto), con el equivalente en pesos chilenos más chico al
 * lado, y un selector para ver el equivalente en dólares.
 *
 * IMPORTANTE -- sobre los tipos de cambio:
 * El valor de la UF (en pesos) y el dólar cambian TODOS LOS DÍAS. Los
 * números de acá abajo son aproximados, actualizados a mano. Para que
 * esto sea 100% preciso en producción, lo ideal a futuro es conectar una
 * API real de tipo de cambio (ej. mindicador.cl, que es gratis y da el
 * valor de la UF y el dólar del día en Chile) -- por ahora, con un valor
 * aproximado alcanza para resolver el problema real (la mezcla confusa
 * de unidades), y se puede mejorar después sin tocar el resto del sitio.
 */

// Actualizar estos 2 números de vez en cuando (una vez al mes alcanza,
// no varían tanto) -- valores aproximados a agosto 2026.
const UF_A_CLP = 39000;
const CLP_A_USD = 950; // cuántos pesos chilenos vale 1 dólar

export function formatCLP(ufAmount: number): string {
  const clp = ufAmount * UF_A_CLP;
  return `$${Math.round(clp).toLocaleString('es-CL')}`;
}

export function formatUSD(ufAmount: number): string {
  const usd = (ufAmount * UF_A_CLP) / CLP_A_USD;
  return `US$${Math.round(usd).toLocaleString('en-US')}`;
}
