/**
 * osm.ts — OpenStreetMap integration
 * Nominatim: dirección → coordenadas (gratis, sin API key)
 * Overpass:  coordenadas → POI reales cercanos (gratis, sin API key)
 */

// ── Tipos ─────────────────────────────────────────────────────────────────────
export interface GeoResult {
  lat: number;
  lng: number;
  displayName: string;
}

export interface OSMPlace {
  id: string;
  name: string;
  category: string;
  icon: string;
  lat: number;
  lng: number;
  distanceM: number;
  distanceText: string;
  walkMinutes: number;
}

// ── Categorías que buscamos ───────────────────────────────────────────────────
const POI_CATEGORIES = [
  { key: 'supermarket',   label: 'Supermercados', icon: '🛒', tags: '"shop"="supermarket"' },
  { key: 'school',        label: 'Colegios',      icon: '🏫', tags: '"amenity"="school"' },
  { key: 'hospital',      label: 'Salud',         icon: '🏥', tags: '"amenity"~"hospital|clinic|pharmacy"' },
  { key: 'park',          label: 'Parques',       icon: '🌳', tags: '"leisure"~"park|garden"' },
  { key: 'bus_stop',      label: 'Transporte',    icon: '🚌', tags: '"highway"="bus_stop"' },
  { key: 'restaurant',    label: 'Restaurantes',  icon: '🍽', tags: '"amenity"="restaurant"' },
  { key: 'mall',          label: 'Mall / Tiendas',icon: '🛍', tags: '"shop"~"mall|department_store"' },
];

// ── Geocodificación: dirección → coordenadas ──────────────────────────────────
export async function geocodeAddress(address: string, city: string, country = 'Chile'): Promise<GeoResult | null> {
  const query = encodeURIComponent(`${address}, ${city}, ${country}`);
  const url = `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1&countrycodes=cl`;

  try {
    const res = await fetch(url, {
      headers: { 'Accept-Language': 'es', 'User-Agent': 'ProptechPortalDemo/1.0' }
    });
    const data = await res.json();
    if (!data || data.length === 0) return null;
    return {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
      displayName: data[0].display_name
    };
  } catch (e) {
    console.warn('Geocoding error:', e);
    return null;
  }
}

// ── Distancia en metros entre dos coordenadas (Haversine) ────────────────────
function distanceM(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function formatDistance(m: number): string {
  return m < 1000 ? `${Math.round(m)} m` : `${(m/1000).toFixed(1)} km`;
}

// ── Buscar POI reales con Overpass API ────────────────────────────────────────
export async function fetchPOI(
  lat: number,
  lng: number,
  radiusM = 1500,
  categories?: string[]
): Promise<OSMPlace[]> {

  const cats = categories
    ? POI_CATEGORIES.filter(c => categories.includes(c.key))
    : POI_CATEGORIES;

  // Construir query Overpass
  const filters = cats.map(c =>
    `node[${c.tags}](around:${radiusM},${lat},${lng});
     way[${c.tags}](around:${radiusM},${lat},${lng});`
  ).join('\n');

  const query = `
    [out:json][timeout:15];
    (
      ${filters}
    );
    out center 60;
  `;

  try {
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: query
    });
    const data = await res.json();
    if (!data.elements) return [];

    const places: OSMPlace[] = [];

    for (const el of data.elements) {
      const elLat = el.lat ?? el.center?.lat;
      const elLng = el.lon ?? el.center?.lon;
      if (!elLat || !elLng) continue;

      const name = el.tags?.name || el.tags?.['name:es'] || 'Sin nombre';
      if (name === 'Sin nombre') continue; // ignorar sin nombre

      // Determinar categoría
      let category = 'other';
      let icon = '📍';
      for (const c of cats) {
        const tagPairs = Object.entries(el.tags || {});
        const matches = tagPairs.some(([k, v]) => {
          if (c.tags.includes(`"${k}"`) && c.tags.includes(`"${v}"`)) return true;
          if (c.tags.includes(`"${k}"~`) && c.tags.includes(k)) return true;
          return false;
        });
        if (matches) { category = c.key; icon = c.icon; break; }
      }

      const dist = distanceM(lat, lng, elLat, elLng);
      if (dist > radiusM) continue;

      places.push({
        id: `osm-${el.id}`,
        name,
        category,
        icon,
        lat: elLat,
        lng: elLng,
        distanceM: dist,
        distanceText: formatDistance(dist),
        walkMinutes: Math.ceil(dist / 80), // ~80m por minuto caminando
      });
    }

    // Ordenar por distancia, máximo 5 por categoría
    const byCategory: Record<string, OSMPlace[]> = {};
    for (const p of places) {
      if (!byCategory[p.category]) byCategory[p.category] = [];
      byCategory[p.category].push(p);
    }
    const result: OSMPlace[] = [];
    for (const cat of Object.keys(byCategory)) {
      byCategory[cat].sort((a, b) => a.distanceM - b.distanceM);
      result.push(...byCategory[cat].slice(0, 5));
    }

    return result.sort((a, b) => a.distanceM - b.distanceM);
  } catch (e) {
    console.warn('Overpass error:', e);
    return [];
  }
}
