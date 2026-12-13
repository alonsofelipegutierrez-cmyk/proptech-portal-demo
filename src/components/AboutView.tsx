import React from 'react';
import { UserAccount } from '../types';
import { Compass, MapPin, Shield, Zap, Globe, Building2 } from 'lucide-react';

interface AboutViewProps {
  currentUser: UserAccount | null;
  onGoToPortal: () => void;
  onGoToAdmin: () => void;
  canAccessAdmin: boolean;
}

export default function AboutView({ currentUser, onGoToPortal, onGoToAdmin, canAccessAdmin }: AboutViewProps) {
  return (
    <div className="min-h-screen bg-[#F9F8F5] flex flex-col font-sans">

      {/* ── HEADER — igual al del portal ───────────────────────────── */}
      <header className="h-[76px] border-b border-[#C4963A]/15 bg-white/90 backdrop-blur-md sticky top-0 z-50 px-6 md:px-12 flex items-center justify-between shadow-[0_1px_3px_rgba(196,150,58,0.05)]">
        <div className="flex items-center gap-3">
          <img src="/logo.svg" alt="Portal Demo" className="h-11 w-auto object-contain" />
        </div>

        <nav className="hidden lg:flex items-center gap-8 text-xs tracking-wider uppercase font-mono text-slate-500 font-bold">
          <a href="#portal" className="hover:text-[#C4963A] transition">MARKETPLACE</a>
          <a href="#sumate" className="hover:text-[#C4963A] transition">SÚMATE</a>
          <a href="#brokers" className="hover:text-[#C4963A] transition">BROKERS</a>
          <a href="#quienes-somos" className="text-[#C4963A] font-bold border-b-2 border-[#C4963A] pb-1">QUIÉNES SOMOS</a>
          {canAccessAdmin && (
            <button onClick={onGoToAdmin} className="hover:text-[#C4963A] transition">PANEL ADMIN</button>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <button onClick={onGoToPortal}
            className="text-xs font-mono font-bold text-slate-500 hover:text-[#C4963A] transition px-4 py-2 rounded-xl border border-slate-200 hover:border-[#C4963A]/40">
            ← Volver al portal
          </button>
        </div>
      </header>

      {/* ── HERO ────────────────────────────────────────────────────── */}
      <section className="bg-[#0E1117] text-white px-6 md:px-20 py-24 flex flex-col items-center text-center gap-6">
        <div className="w-14 h-14 rounded-2xl bg-[#C4963A]/15 border border-[#C4963A]/30 flex items-center justify-center mb-2">
          <Globe className="w-7 h-7 text-[#C4963A]" />
        </div>
        <h1 className="font-serif text-4xl md:text-5xl font-normal tracking-tight leading-tight max-w-3xl">
          La plataforma que transforma cómo se vende vivienda en Chile
        </h1>
        <p className="text-white/50 text-base md:text-lg max-w-2xl font-mono leading-relaxed">
          Portal Demo es una plataforma proptech que conecta a inmobiliarias con compradores a través de experiencias inmersivas: tours virtuales 360°, disponibilidad en tiempo real y toda la información que necesita un cliente para decidir.
        </p>
        <a href="#portal"
          className="mt-2 bg-[#C4963A] hover:bg-[#E2B95A] text-black font-bold text-sm px-8 py-3.5 rounded-xl transition">
          Ver proyectos →
        </a>
      </section>

      {/* ── MISIÓN ──────────────────────────────────────────────────── */}
      <section className="px-6 md:px-20 py-20 max-w-5xl mx-auto w-full">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-[#C4963A] font-mono text-xs uppercase tracking-widest font-bold mb-3">Nuestra misión</p>
            <h2 className="font-serif text-3xl font-normal text-[#0E1117] mb-5 leading-tight">
              Que cualquier persona pueda recorrer un departamento antes de comprarlo
            </h2>
            <p className="text-slate-500 text-sm leading-relaxed mb-4">
              Creemos que una de las decisiones más importantes de la vida — comprar una vivienda — merece una experiencia a la altura. No folletos, no llamadas en frío, no visitas incomodas. Una experiencia digital que le dé al cliente toda la información que necesita.
            </p>
            <p className="text-slate-500 text-sm leading-relaxed">
              Por el lado de la inmobiliaria, creemos que publicar un proyecto no debería requerir meses de desarrollo ni presupuestos enormes. Cualquier equipo debería poder hacerlo en horas.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: <Building2 className="w-5 h-5 text-[#C4963A]" />, title: 'Proyectos activos', val: '2+' },
              { icon: <Globe className="w-5 h-5 text-[#C4963A]" />, title: 'Tours 360° disponibles', val: '2' },
              { icon: <MapPin className="w-5 h-5 text-[#C4963A]" />, title: 'Ciudades', val: 'Valdivia, Coquimbo' },
              { icon: <Zap className="w-5 h-5 text-[#C4963A]" />, title: 'Tiempo para publicar', val: '< 1 hora' },
            ].map((stat, i) => (
              <div key={i} className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
                <div className="mb-2">{stat.icon}</div>
                <p className="text-[#0E1117] font-bold text-xl">{stat.val}</p>
                <p className="text-slate-400 text-xs font-mono mt-0.5">{stat.title}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── QUÉ OFRECEMOS ───────────────────────────────────────────── */}
      <section className="bg-white px-6 md:px-20 py-20">
        <div className="max-w-5xl mx-auto">
          <p className="text-[#C4963A] font-mono text-xs uppercase tracking-widest font-bold mb-3 text-center">Lo que ofrecemos</p>
          <h2 className="font-serif text-3xl font-normal text-[#0E1117] mb-12 text-center">Una plataforma completa, lista para usar</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: '🌐',
                title: 'Tour Virtual 360°',
                desc: 'Recorrido interactivo del edificio y los departamentos. El cliente puede moverse por el espacio como si estuviera ahí.'
              },
              {
                icon: '🏢',
                title: 'Disponibilidad en tiempo real',
                desc: 'Los departamentos disponibles, reservados y vendidos se muestran sobre la fachada del edificio en el propio tour.'
              },
              {
                icon: '📍',
                title: 'Mapa y entorno real',
                desc: 'Supermercados, colegios, hospitales y transporte cercanos obtenidos en tiempo real desde OpenStreetMap.'
              },
              {
                icon: '🗂️',
                title: 'Panel de administración',
                desc: 'Cualquier persona del equipo puede subir un proyecto nuevo en minutos: fotos, tour, brochure y datos de contacto.'
              },
              {
                icon: '🔐',
                title: 'Accesos por rol',
                desc: 'Super Admin, Developer, Investor, Buyer. Cada usuario ve solo lo que corresponde a su rol.'
              },
              {
                icon: '☁️',
                title: 'Nube incluida',
                desc: 'Las imágenes, brochures y datos quedan respaldados en la nube, con infraestructura en Sudamérica para máxima velocidad. Sin servidores propios, sin costos de infraestructura.'
              },
            ].map((item, i) => (
              <div key={i} className="bg-[#F9F8F5] border border-slate-100 rounded-2xl p-6">
                <div className="text-3xl mb-4">{item.icon}</div>
                <h3 className="font-bold text-[#0E1117] text-base mb-2">{item.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── INFRAESTRUCTURA ─────────────────────────────────────────────
          v225 -- ANTES esta sección listaba, literal, cada herramienta
          técnica usada (React, Supabase, Node.js, PostgreSQL...) -- no
          le aporta nada a un comprador ni a un developer evaluando el
          servicio, y de regalo le facilita a cualquiera (incluida la
          competencia) mapear exactamente cómo está construido el
          sistema, para atacarlo o copiarlo. El detalle técnico real
          queda para una conversación de venta puntual, no publicado
          para cualquiera. Acá va lo que sí le importa a quien evalúa
          contratar el servicio: qué tan confiable, rápido y seguro es
          -- sin nombrar ni una sola herramienta específica. */}
      <section className="px-6 md:px-20 py-20 max-w-5xl mx-auto w-full">
        <p className="text-[#C4963A] font-mono text-xs uppercase tracking-widest font-bold mb-3 text-center">Infraestructura</p>
        <h2 className="font-serif text-3xl font-normal text-[#0E1117] mb-8 text-center">Construido para durar, respaldado para crecer</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: '⚡', title: 'Velocidad real', desc: 'Servido desde una red global — carga rápido sin importar desde dónde entren.' },
            { icon: '🛡️', title: 'Seguridad de datos', desc: 'Accesos controlados por rol, información sensible nunca expuesta al navegador.' },
            { icon: '🔄', title: 'Siempre actualizado', desc: 'Mejoras y correcciones se publican sin interrumpir el servicio, ni una sola vez.' },
            { icon: '📈', title: 'Escala con el negocio', desc: 'Pensado para crecer de 2 a 200 proyectos sin rehacer nada desde cero.' },
          ].map((item, i) => (
            <div key={i} className="bg-[#F9F8F5] border border-slate-100 rounded-2xl p-6 text-center">
              <div className="text-3xl mb-3">{item.icon}</div>
              <h3 className="font-bold text-[#0E1117] text-sm mb-2">{item.title}</h3>
              <p className="text-slate-400 text-xs leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA FINAL ───────────────────────────────────────────────── */}
      <section className="bg-[#0E1117] px-6 md:px-20 py-20 text-center">
        <h2 className="font-serif text-3xl font-normal text-white mb-4">¿Tienes un proyecto inmobiliario?</h2>
        <p className="text-white/40 font-mono text-sm mb-8 max-w-xl mx-auto">
          Súmate a la plataforma y publica tu proyecto. Sin necesidad de contratar un equipo de desarrollo.
        </p>
        {/* v227 -- ANTES este botón iba directo a un WhatsApp con número de
            prueba, sin ningún plan ni precio a la vista. Ahora lleva a la
            página real de "Súmate", con planes claros y un formulario que
            sí queda registrado en el sistema. */}
        <a href="#sumate"
          className="bg-[#C4963A] hover:bg-[#E2B95A] text-black font-bold text-sm px-8 py-3.5 rounded-xl transition inline-block">
          Ver planes y sumarme →
        </a>
      </section>

      {/* ── FOOTER ──────────────────────────────────────────────────── */}
      <footer className="bg-[#080A0D] px-6 py-8 text-center">
        <p className="text-[#5A5755] text-xs font-mono">
          © 2026 Portal Demo. Todos los derechos reservados.
        </p>
      </footer>

    </div>
  );
}
