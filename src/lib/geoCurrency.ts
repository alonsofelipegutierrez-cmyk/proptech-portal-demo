/**
 * Conversión automática de precio según el país del visitante.
 *
 * Por qué existe:
 * El comprador remoto (el público que busca activamente Portal Demo —
 * "cross-border", "sin necesidad de estar presente") necesita entender
 * el precio en SU propia moneda para poder decidir. Antes solo se
 * mostraba UF + un equivalente fijo en CLP/USD, sin importar de dónde
 * viniera la persona.
 *
 * Cómo funciona, en 3 pasos:
 * 1. Le preguntamos a Cloudflare de qué país viene el visitante (gratis,
 *    ya lo sabe -- función en /api/geo).
 * 2. Traemos el valor de la UF de HOY, real, desde mindicador.cl (API
 *    oficial y gratuita del gobierno/comunidad chilena).
 * 3. Traemos el tipo de cambio de HOY entre pesos chilenos y la moneda
 *    de ese país, desde una API gratuita de tipos de cambio.
 *
 * Todo se guarda en sessionStorage por unas horas, para no repetir estas
 * 3 llamadas en cada página que visite la misma persona.
 */

const PAIS_A_MONEDA: Record<string, { code: string; symbol: string; locale: string }> = {
  AR: { code: 'ARS', symbol: '$', locale: 'es-AR' },
  BR: { code: 'BRL', symbol: 'R$', locale: 'pt-BR' },
  PE: { code: 'PEN', symbol: 'S/', locale: 'es-PE' },
  CO: { code: 'COP', symbol: '$', locale: 'es-CO' },
  MX: { code: 'MXN', symbol: '$', locale: 'es-MX' },
  UY: { code: 'UYU', symbol: '$', locale: 'es-UY' },
  PY: { code: 'PYG', symbol: '₲', locale: 'es-PY' },
  BO: { code: 'BOB', symbol: 'Bs', locale: 'es-BO' },
  EC: { code: 'USD', symbol: 'US$', locale: 'es-EC' }, // Ecuador usa dólar
  PA: { code: 'USD', symbol: 'US$', locale: 'es-PA' }, // Panamá usa dólar
  CL: { code: 'CLP', symbol: '$', locale: 'es-CL' },
  US: { code: 'USD', symbol: 'US$', locale: 'en-US' },
};
const MONEDA_POR_DEFECTO = { code: 'USD', symbol: 'US$', locale: 'en-US' };

const CACHE_KEY = 'la_geo_currency_cache_v1';
const CACHE_HORAS = 6; // el tipo de cambio no cambia tan seguido -- 6 horas es razonable

interface CacheData {
  country: string;
  moneda: { code: string; symbol: string; locale: string };
  ufEnCLP: number;
  clpAMoneda: number;
  guardadoEn: number;
}

async function obtenerDatosFrescos(): Promise<CacheData | null> {
  try {
    // 1) País del visitante (Cloudflare, gratis)
    const geoRes = await fetch('/api/geo');
    const { country } = await geoRes.json();
    const moneda = PAIS_A_MONEDA[country] || MONEDA_POR_DEFECTO;

    // Si es Chile o no reconocemos el país, no hace falta convertir --
    // ya se muestra UF + CLP/USD por defecto en el resto del sitio.
    if (moneda.code === 'CLP') return null;

    // 2) Valor real de la UF hoy (mindicador.cl, oficial y gratis)
    const ufRes = await fetch('https://mindicador.cl/api/uf');
    const ufData = await ufRes.json();
    const ufEnCLP = ufData?.serie?.[0]?.valor;
    if (!ufEnCLP) return null;

    // 3) Tipo de cambio real de hoy, CLP -> la moneda de ese país
    const fxRes = await fetch('https://open.er-api.com/v6/latest/CLP');
    const fxData = await fxRes.json();
    const clpAMoneda = fxData?.rates?.[moneda.code];
    if (!clpAMoneda) return null;

    return { country, moneda, ufEnCLP, clpAMoneda, guardadoEn: Date.now() };
  } catch (e) {
    console.warn('[geoCurrency] No se pudo obtener la conversión automática:', e);
    return null;
  }
}

let cachePromise: Promise<CacheData | null> | null = null;

export function getConversionAutomatica(): Promise<CacheData | null> {
  if (cachePromise) return cachePromise;

  cachePromise = (async () => {
    try {
      const guardado = sessionStorage.getItem(CACHE_KEY);
      if (guardado) {
        const parsed: CacheData = JSON.parse(guardado);
        const horasPasadas = (Date.now() - parsed.guardadoEn) / (1000 * 60 * 60);
        if (horasPasadas < CACHE_HORAS) return parsed;
      }
    } catch { /* si el caché está corrupto, simplemente lo ignoramos y pedimos de nuevo */ }

    const fresco = await obtenerDatosFrescos();
    if (fresco) {
      try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(fresco)); } catch { /* no pasa nada si no se pudo guardar */ }
    }
    return fresco;
  })();

  return cachePromise;
}

/** Convierte un monto en UF al equivalente en la moneda local del visitante, ya formateado. */
export function formatearPrecioLocal(montoUF: number, datos: CacheData): string {
  const montoLocal = montoUF * datos.ufEnCLP * datos.clpAMoneda;
  const formateado = Math.round(montoLocal).toLocaleString(datos.moneda.locale);
  return `${datos.moneda.symbol}${formateado} ${datos.moneda.code}`;
}
