/**
 * Transformación de imágenes con Cloudflare — livianas según el dispositivo.
 *
 * Por qué existe:
 * Antes, cada foto se mandaba al navegador tal cual se subió (a veces
 * 3.000px de ancho), aunque la persona la viera en un celular de 400px.
 * Todo ese peso de más se descargaba igual, sin ningún beneficio, solo
 * más lento.
 *
 * Cloudflare Image Transformations (activado en el panel de Cloudflare,
 * sección Speed → Optimization) intercepta la petición ANTES de que
 * llegue al sitio, y entrega una copia ya ajustada al tamaño pedido, en
 * el formato más liviano que soporte el navegador de esa persona
 * (WebP/AVIF en vez de JPEG cuando es posible).
 *
 * Cómo se usa: en vez de <img src={url} />, se usa
 * <img src={cfImg(url, 800)} /> — el "800" es el ancho máximo deseado.
 */

const CF_IMAGE_ZONE_HOSTS = [] as string[];

export function cfImg(url: string | undefined | null, width: number): string {
  if (!url) return '';

  /* Solo transformamos imágenes que de verdad viven en nuestro propio
     dominio (coincide con "Specified origins: tu-dominio.com" que se
     configuró en Cloudflare) -- una URL externa (ej. un logo de otro
     sitio) se deja tal cual, sin tocar. */
  const isRelative = url.startsWith('/');
  const isOwnDomain = CF_IMAGE_ZONE_HOSTS.some(h => url.includes(h));
  if (!isRelative && !isOwnDomain) return url;

  /* En desarrollo local (localhost) Cloudflare no está delante -- la
     transformación no existe ahí, así que se deja la imagen normal para
     no romper nada mientras se prueba en la compu. */
  if (typeof window !== 'undefined' && window.location.hostname === 'localhost') return url;

  const path = isRelative ? url.replace(/^\//, '') : url;
  return `/cdn-cgi/image/width=${width},format=auto,quality=85/${path}`;
}
