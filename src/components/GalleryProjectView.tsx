import React, { useState } from 'react';
import { PlatformConfig } from '../types';
import { MapPin } from 'lucide-react';
import { submitLead } from '../supabase';
import { cfImg } from '../lib/cfImage';
import { formatCLP, formatUSD } from '../lib/currency';
import PrecioLocal from './PrecioLocal';

interface Props {
  project: PlatformConfig;
  onBackToPortal: () => void;
}

export default function GalleryProjectView({ project, onBackToPortal }: Props) {
  /* v200 -- este formulario ("Pedir información") nunca estuvo conectado a
     nada: los campos no guardaban lo que se escribía, y el botón era en
     realidad un link de WhatsApp disfrazado -- si el proyecto no tenía
     WhatsApp configurado, salía roto (wa.me/undefined). Ahora sí manda el
     lead de verdad a Supabase (misma tabla que ya usa el panel admin), y
     el WhatsApp queda como una opción aparte, no como el único camino. */
  const [leadForm, setLeadForm] = useState({ nombre: '', email: '', telefono: '', mensaje: `Hola, quiero más info sobre ${project.name}` });
  const [leadStatus, setLeadStatus] = useState<'idle'|'sending'|'ok'|'error'>('idle');

  async function handleLeadSubmit(){
    if(!leadForm.nombre.trim() || !leadForm.telefono.trim()){
      setLeadStatus('error');
      return;
    }
    setLeadStatus('sending');
    const res = await submitLead({
      projectId: project.id,
      projectName: project.name,
      nombre: leadForm.nombre,
      email: leadForm.email,
      telefono: leadForm.telefono,
      interes: leadForm.mensaje,
    });
    setLeadStatus(res.ok ? 'ok' : 'error');
  }

  // OJO -- antes esto ignoraba project.gallery (las fotos planas reales que
  // se suben en el editor "Galería / Portada" del admin) y siempre armaba
  // la galería con las imágenes 360° crudas de las escenas -- por eso la
  // ficha (este es el componente que se usa de verdad, GalleryProjectView,
  // no ProjectView.tsx) seguía mostrando el panorama distorsionado aunque
  // el admin ya tuviera fotos reales cargadas. Se prioriza project.gallery
  // cuando existe, igual que gallery-template/index.html.
  const realGallery = ((project as any).gallery || []).filter(Boolean);
  const photos = realGallery.length ? realGallery : project.scenes.map(s => s.imageUrl).filter(Boolean);
  const brochureAssets = (project.assets || []).filter(a => a.type === 'BROCHURE' && a.url);
  const [expanded, setExpanded] = useState(false);
  const [activePhoto, setActivePhoto] = useState(0);
  /* v237 -- mismo selector CLP/USD que ya usamos en las tarjetas del
     marketplace (v218) -- esta ficha individual del proyecto tenía su
     propia versión del precio, separada, que se me pasó corregir en su
     momento y seguía mezclando "CLP 3.200 UF" en una sola frase. */
  const [priceRefCurrency, setPriceRefCurrency] = useState<'CLP' | 'USD'>('CLP');

  return (
    <div className="min-h-screen bg-[#EBEBEA] flex flex-col font-sans">

      {/* NAV */}
      <header className="h-[64px] bg-white border-b border-slate-200 sticky top-0 z-50 px-4 md:px-8 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 md:gap-5 min-w-0">
          <button onClick={onBackToPortal}
            className="text-slate-400 hover:text-slate-700 transition shrink-0">
            ←
          </button>
          <img src="/logo.svg" alt="Portal Demo" className="h-7 md:h-9 w-auto object-contain shrink-0" />
        </div>
        {/* v225 -- ANTES este botón principal iba directo a WhatsApp si el
            proyecto lo tenía configurado -- competía con el formulario en
            vez de complementarlo, y esos leads por WhatsApp nunca
            quedaban registrados en el sistema (no aparecen en el panel
            admin, no pueden disparar ningún webhook de CRM). Ahora el
            botón principal SIEMPRE lleva al formulario -- WhatsApp sigue
            disponible, pero como opción secundaria DESPUÉS de enviar los
            datos, no como la puerta de entrada. */}
        <a href="#pedir-info"
          className="bg-[#C4963A] hover:bg-[#E2B95A] text-black text-xs md:text-sm font-bold px-4 md:px-6 py-2 md:py-2.5 rounded-full transition shrink-0">
          Contactar
        </a>
      </header>

      {/* GALERÍA */}
      <div className="px-4 md:px-8 pt-4 md:pt-6">
        {photos.length > 0 ? (
          <div className="grid grid-cols-2 gap-2 rounded-2xl overflow-hidden h-[260px] md:h-[488px]" style={{
            gridTemplateRows: '1fr 1fr'
          }}>
            {/* Imagen grande izquierda */}
            <div className="row-span-2 cursor-pointer overflow-hidden"
              onClick={() => { setActivePhoto(0); setExpanded(true); }}>
              <img src={cfImg(photos[0], 800)} alt="Principal"
                className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-500" />
            </div>

            {/* Grid 2x2 derecha -- en celular se reduce a 2 fotos (1 columna) para
                no aplastar cada miniatura a un cuadrado ilegible de ~85px */}
            <div className="grid grid-cols-2 gap-2 row-span-2">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className={`relative overflow-hidden cursor-pointer ${i >= 3 ? 'hidden sm:block' : ''}`}
                  onClick={() => { setActivePhoto(Math.min(i, photos.length - 1)); setExpanded(true); }}>
                  {photos[i] ? (
                    <>
                      <img src={cfImg(photos[i], 400)} alt={`Foto ${i + 1}`}
                        className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-500" />
                      {/* Overlay "ver todas" en la última */}
                      {i === 4 && photos.length > 5 && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                          <span className="bg-white text-black text-xs font-bold px-4 py-2 rounded-xl">
                            Ver todas las fotos
                          </span>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="w-full h-full bg-slate-200" />
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="h-[300px] bg-slate-200 rounded-2xl flex items-center justify-center">
            <p className="text-slate-400 font-mono text-sm">Sin imágenes disponibles</p>
          </div>
        )}

        {/* Botón ver todas */}
        {photos.length > 0 && (
          <div className="flex justify-end mt-3">
            <button onClick={() => { setActivePhoto(0); setExpanded(true); }}
              className="bg-white border border-slate-300 hover:border-slate-400 text-slate-700 text-xs font-bold px-4 py-2 rounded-xl shadow-sm transition flex items-center gap-2">
              🖼 Mostrar todas las fotos ({photos.length})
            </button>
          </div>
        )}
      </div>

      {/* LIGHTBOX */}
      {expanded && (
        <div className="fixed inset-0 z-[9999] bg-black/95 flex flex-col">
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
            <span className="text-white/50 text-sm font-mono">{activePhoto + 1} / {photos.length}</span>
            <button onClick={() => setExpanded(false)} className="text-white/50 hover:text-white text-2xl">✕</button>
          </div>
          <div className="flex-1 min-h-0 flex items-center justify-center px-4 sm:px-24 py-3 relative">
            <button onClick={() => setActivePhoto(p => p === 0 ? photos.length - 1 : p - 1)}
              aria-label="Foto anterior"
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full bg-[#C4963A] hover:brightness-110 text-[#080A0D] text-3xl leading-none flex items-center justify-center pb-1 shadow-lg transition">‹</button>
            <img src={cfImg(photos[activePhoto], 1400)} className="max-w-full max-h-[calc(100vh-210px)] w-auto h-auto object-contain rounded-xl border border-[#C4963A]/60 bg-[#0d0f12] shadow-[0_0_0_8px_rgba(255,255,255,0.05),0_28px_80px_rgba(0,0,0,0.6)]" alt={`${project.name} — foto ${activePhoto + 1} de ${photos.length}`} />
            <button onClick={() => setActivePhoto(p => p === photos.length - 1 ? 0 : p + 1)}
              aria-label="Foto siguiente"
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full bg-[#C4963A] hover:brightness-110 text-[#080A0D] text-3xl leading-none flex items-center justify-center pb-1 shadow-lg transition">›</button>
          </div>
          <div className="flex gap-2 px-6 py-4 justify-center overflow-x-auto">
            {photos.map((url, i) => (
              <button key={i} onClick={() => setActivePhoto(i)}
                className={`shrink-0 w-16 h-12 rounded-lg overflow-hidden border-2 transition ${i === activePhoto ? 'border-[#C4963A]' : 'border-transparent opacity-40 hover:opacity-70'}`}>
                <img src={cfImg(url, 150)} className="w-full h-full object-cover" alt={`Miniatura foto ${i + 1} de ${project.name}`} />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* CONTENIDO */}
      <div className="px-4 md:px-8 py-6 md:py-8 grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-10 max-w-6xl mx-auto w-full">

        {/* Columna izquierda */}
        <div className="md:col-span-2 space-y-7">

          {/* Badge + nombre */}
          <div>
            <span className="inline-block bg-white border border-slate-200 text-slate-500 text-xs font-mono px-3 py-1 rounded-full mb-3 capitalize">
              {project.status === 'presale' ? '● Preventa'
                : project.status === 'on_sale' ? '● Venta activa'
                : project.status === 'sold_out' ? '● Agotado'
                : '● Disponible'}
            </span>
            <h1 className="text-3xl font-bold text-[#111] leading-tight">{project.name}</h1>
            {/* v234 -- mismo lockup de endoso (Brandbook sección 14) */}
            <p className="text-[10px] font-mono text-[#C4963A] tracking-wide mt-1 uppercase">
              Con la garantía de Portal Demo
            </p>
            {project.priceNote && (
              <p className="text-[#C4963A] text-sm mt-1">{project.priceNote}</p>
            )}
            <p className="text-slate-500 text-sm mt-1 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              {/* v224 -- ANTES esto era "{address}, {city}" -- pero el campo
                  "address" nunca existió en los datos reales de ningún
                  proyecto, así que siempre salía vacío, dejando una coma
                  huérfana sin nada antes ("<b>, Valdivia</b>"). Ahora arma
                  el texto con lo que sí existe de verdad: la dirección si
                  algún día se carga, y si no, la ciudad + la región (solo
                  si aportan algo distinto entre sí -- Proyecto Ejemplo por ejemplo
                  tiene ciudad="Coquimbo" y región="Coquimbo", mostrar las
                  dos sería repetir la misma palabra dos veces). */}
              {[
                project.location?.address,
                project.location?.city,
                project.location?.region && project.location.region !== project.location?.city
                  ? project.location.region
                  : null,
              ].filter(Boolean).join(', ')}
            </p>
          </div>

          {/* Precio */}
          <div>
            <p className="text-slate-400 text-xs font-mono uppercase tracking-widest mb-1">Precio desde</p>
            <p className="text-[#111] text-4xl font-bold">
              UF {project.price?.from?.toLocaleString('es-CL')}
            </p>
            <button
              onClick={() => setPriceRefCurrency(c => c === 'CLP' ? 'USD' : 'CLP')}
              className="text-xs text-slate-400 font-mono hover:text-[#C4963A] transition underline decoration-dotted mt-1"
              title="Cambiar a otra moneda de referencia">
              ≈ {priceRefCurrency === 'CLP' ? formatCLP(project.price?.from || 0) : formatUSD(project.price?.from || 0)} {priceRefCurrency}
            </button>
            {/* v245 -- si detectamos que el visitante viene de otro país
                (Argentina, Brasil, Perú, etc.), le mostramos ADEMÁS el
                precio ya convertido a SU moneda, con el tipo de cambio
                real de hoy -- sin que tenga que preguntar ni elegir nada. */}
            <PrecioLocal montoUF={project.price?.from || 0} className="block text-xs text-slate-400 font-mono mt-1" />
          </div>

          {/* Stats */}
          <div className="bg-white rounded-2xl border border-slate-100 px-4 md:px-6 py-4 flex flex-wrap gap-x-6 gap-y-2">
            {[
              { icon: '🏢', val: `${project.stats?.units} uni.` },
              { icon: '📐', val: `${project.stats?.minSqm} – ${project.stats?.maxSqm} m²` },
              { icon: '📅', val: `Entrega ${project.stats?.year}` },
            ].map((s, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-slate-600 font-medium">
                <span>{s.icon}</span>
                <span>{s.val}</span>
                {i < 2 && <span className="text-slate-200 ml-4 hidden sm:inline">|</span>}
              </div>
            ))}
          </div>

          {/* Inmobiliaria */}
          <div className="bg-white rounded-2xl border border-slate-100 px-6 py-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-[#C4963A]/15 flex items-center justify-center font-bold text-[#C4963A]">
              {project.developer?.name?.[0] || 'P'}
            </div>
            <div>
              <p className="font-bold text-[#111] text-sm">{project.developer?.name}</p>
              <p className="text-slate-400 text-xs font-mono">Inmobiliaria Desarrolladora</p>
            </div>
          </div>

          {/* Destacados */}
          {project.customPOI?.length > 0 && (
            <div>
              <h3 className="font-bold text-[#111] text-base mb-3">📌 Lugares destacados</h3>
              <div className="grid grid-cols-2 gap-2">
                {project.customPOI.slice(0, 4).map(poi => {
                  const icons: Record<string, string> = { park: '🌳', shopping: '🛍', health: '🏥', school: '🏫', restaurant: '🍽', transport: '🚌' };
                  return (
                    <div key={poi.id} className="bg-white border border-slate-100 rounded-xl px-4 py-3 flex items-center gap-2">
                      <span className="text-base">{icons[poi.category] || '📍'}</span>
                      <div>
                        <p className="text-sm font-bold text-[#111]">{poi.label}</p>
                        <p className="text-xs text-slate-400 font-mono">{poi.distanceText}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Brochure(s) — si hay más de uno (ej. Edificio A / B), se listan todos */}
          {brochureAssets.length > 0 && (
            <div>
              <h3 className="font-bold text-[#111] text-base mb-3">📄 Documentos</h3>
              <div className="space-y-2">
                {brochureAssets.map(asset => (
                  <a key={asset.id} href={asset.url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-3 bg-white border border-slate-200 hover:border-[#C4963A]/40 rounded-xl px-5 py-3.5 transition group">
                    <span className="text-xl">📄</span>
                    <span className="font-bold text-[#111] text-sm group-hover:text-[#C4963A] transition">{asset.label || 'Descargar Brochure PDF'}</span>
                    <span className="ml-auto text-[#C4963A] text-xs font-mono">Descargar →</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Columna derecha — formulario */}
        <div className="md:col-span-1">
          <div id="pedir-info" className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-sm md:sticky md:top-20">
            <h3 className="font-bold text-[#111] text-lg mb-1">Pedir información</h3>
            <p className="text-slate-400 text-xs font-mono mb-5">Te contactamos a la brevedad</p>
            {leadStatus === 'ok' ? (
              <div className="text-center py-6">
                <div className="text-3xl mb-2">✓</div>
                <p className="text-sm font-bold text-[#111]">¡Listo! Recibimos tu consulta.</p>
                <p className="text-xs text-slate-400 mt-1">Te vamos a contactar a la brevedad.</p>
              </div>
            ) : (
            <div className="space-y-3">
              <input
                value={leadForm.nombre}
                onChange={e => setLeadForm(f => ({ ...f, nombre: e.target.value }))}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm placeholder:text-slate-300 focus:outline-none focus:border-[#C4963A]/60 text-slate-700"
                placeholder="Nombre completo" />
              <input type="email"
                value={leadForm.email}
                onChange={e => setLeadForm(f => ({ ...f, email: e.target.value }))}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm placeholder:text-slate-300 focus:outline-none focus:border-[#C4963A]/60 text-slate-700"
                placeholder="Email" />
              <input type="tel"
                value={leadForm.telefono}
                onChange={e => setLeadForm(f => ({ ...f, telefono: e.target.value }))}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm placeholder:text-slate-300 focus:outline-none focus:border-[#C4963A]/60 text-slate-700"
                placeholder="Teléfono" />
              <textarea rows={3}
                value={leadForm.mensaje}
                onChange={e => setLeadForm(f => ({ ...f, mensaje: e.target.value }))}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm placeholder:text-slate-300 focus:outline-none focus:border-[#C4963A]/60 text-slate-700 resize-none" />
              {leadStatus === 'error' && (
                <p className="text-xs text-red-500 font-medium">
                  {!leadForm.nombre.trim() || !leadForm.telefono.trim()
                    ? 'Completa al menos nombre y teléfono.'
                    : 'No se pudo enviar. Intenta de nuevo o escríbenos por WhatsApp.'}
                </p>
              )}
              <button
                onClick={handleLeadSubmit}
                disabled={leadStatus === 'sending'}
                className="block w-full bg-[#C4963A] hover:bg-[#E2B95A] disabled:opacity-60 text-black font-bold text-sm text-center py-3.5 rounded-xl transition">
                {leadStatus === 'sending' ? 'Enviando…' : 'Quiero que me contacten'}
              </button>
              {/* v227 -- mismo aviso que agregamos en la página "Súmate" --
                  cualquier formulario que pida datos personales necesita
                  dejar claro qué se hace con ellos. */}
              <p className="text-[10px] text-slate-400 text-center leading-relaxed">
                Al enviar, aceptas que te contactemos.
                Ver <a href="/legal/privacidad" target="_blank" rel="noopener noreferrer" className="underline hover:text-[#C4963A]">Política de Privacidad</a>.
              </p>
              {project.communication?.whatsapp && (
                <a
                  href={`https://wa.me/${project.communication.whatsapp.replace(/\D/g,'')}`}
                  target="_blank" rel="noopener noreferrer"
                  className="block w-full text-center text-xs text-slate-400 hover:text-[#C4963A] font-mono pt-1 transition">
                  o escríbenos directo por WhatsApp →
                </a>
              )}
            </div>
            )}

            {/* Redes */}
            <div className="flex justify-center gap-5 mt-5 pt-4 border-t border-slate-100">
              {project.communication?.whatsapp && (
                <a href={`https://wa.me/${project.communication.whatsapp.replace(/\D/g,'')}`}
                  target="_blank" rel="noopener noreferrer"
                  className="text-slate-400 hover:text-green-500 text-xs font-mono transition">
                  WhatsApp
                </a>
              )}
              {project.communication?.instagram && (
                <a href={`https://instagram.com/${project.communication.instagram.replace('@','')}`}
                  target="_blank" rel="noopener noreferrer"
                  className="text-slate-400 hover:text-pink-500 text-xs font-mono transition">
                  Instagram
                </a>
              )}
              {project.communication?.email && (
                <a href={`mailto:${project.communication.email}`}
                  className="text-slate-400 hover:text-[#C4963A] text-xs font-mono transition">
                  Email
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <footer className="mt-auto px-8 py-6 border-t border-slate-200 bg-white">
        <p className="text-slate-400 text-xs font-mono text-center">
          © 2026 Portal Demo · {project.developer?.name}
        </p>
      </footer>
    </div>
  );
}
