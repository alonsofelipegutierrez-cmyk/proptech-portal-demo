/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { APIProvider, Map, AdvancedMarker, Pin, useMap } from '@vis.gl/react-google-maps';
import { PlatformConfig, Role, UserAccount } from '../types';
import { INITIAL_PROJECTS } from '../mockData';
import { cfImg } from '../lib/cfImage';
import { formatCLP, formatUSD } from '../lib/currency';
import PrecioLocal from './PrecioLocal';

const GOOGLE_MAPS_KEY =
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
  '';
const hasValidKey = Boolean(GOOGLE_MAPS_KEY) && GOOGLE_MAPS_KEY !== 'YOUR_API_KEY';

import { 
  Building2, 
  MapPin, 
  SlidersHorizontal, 
  Search, 
  Layers, 
  Compass, 
  PhoneCall, 
  HelpCircle, 
  FolderDown, 
  User as UserIcon,
  LogOut,
  Settings,
  ChevronRight,
  Sparkles,
  Map as MapIcon,
  Users,
  GripVertical
} from 'lucide-react';

interface PortalViewProps {
  currentUser: UserAccount | null;
  onViewProject: (slug: string) => void;
  onGoToAdmin: () => void;
  onLogout: () => void;
  onGoToLogin: () => void;
  projects?: typeof INITIAL_PROJECTS;
}

/* v221 -- ANTES el mapa siempre arrancaba mostrando pr\u00e1cticamente todo el
   pa\u00eds (zoom 5, centrado en un punto gen\u00e9rico) sin importar cu\u00e1ntos
   proyectos hubiera ni d\u00f3nde estuvieran -- con 2 proyectos agrupados en
   una sola zona, se ve\u00eda much\u00edsimo espacio vac\u00edo sin relaci\u00f3n con los
   resultados reales. Este componente vive DENTRO del mapa (as\u00ed lo exige
   la librer\u00eda de Google Maps para poder controlarlo) y ajusta el
   encuadre autom\u00e1tico cada vez que cambian los proyectos visibles --
   con muchos proyectos repartidos, se aleja para mostrarlos todos; con
   pocos agrupados, se acerca solo lo necesario. */
function FitBoundsToProjects({ projects }: { projects: { coords: { lat: number; lng: number } }[] }) {
  const map = useMap();
  React.useEffect(() => {
    if (!map || !projects.length) return;
    if (projects.length === 1) {
      map.setCenter(projects[0].coords);
      map.setZoom(14);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    projects.forEach(p => bounds.extend(p.coords));
    map.fitBounds(bounds, 80 /* padding en px, para que los pines no queden pegados al borde */);
  }, [map, JSON.stringify(projects.map(p => p.coords))]);
  return null;
}

/* v224 -- ANTES, al arrastrar el divisor central hasta un extremo y
   apretar "Restablecer 50/50", el mapa quedaba en negro sólido y no se
   recuperaba solo. La causa: Google Maps calcula su tamaño una sola vez
   cuando aparece en pantalla -- si el contenedor cambia de ancho
   DESPUÉS (arrastrando el divisor), el mapa no se entera solo, y sigue
   dibujando con las medidas viejas, mostrando un cuadro en negro donde
   ya no calzan los "tiles" (las imágenes que arman el mapa).
   (El comentario original mencionaba "Leaflet" -- pero este mapa
   específico, el del marketplace, es Google Maps; el arreglo correcto
   para esta tecnología es distinto -- google.maps.event.trigger(...,
   'resize'), el equivalente exacto de lo que Leaflet llama
   invalidateSize(). Mismo problema, herramienta distinta.)
   Este componente avisa a Google Maps cada vez que el ancho real
   cambia -- sea arrastrando a mano, o apretando el botón de reset. */
function ResizeMapOnWidthChange({ widthPercent }: { widthPercent: number }) {
  const map = useMap();
  React.useEffect(() => {
    if (!map) return;
    const t = setTimeout(() => {
      google.maps.event.trigger(map, 'resize');
    }, 50); // pequeña espera para que el navegador ya haya aplicado el nuevo ancho antes de avisarle al mapa
    return () => clearTimeout(t);
  }, [map, widthPercent]);
  return null;
}

export default function PortalView({
  currentUser,
  onViewProject,
  onGoToAdmin,
  onLogout,
  onGoToLogin,
  projects: projectsProp
}: PortalViewProps) {
  // Navigation active tab
  const [searchQuery, setSearchQuery] = useState('');
  /* v218 -- selector CLP/USD para el equivalente que se muestra junto a
     la UF (la unidad real, que siempre se ve como cifra principal). */
  const [priceRefCurrency, setPriceRefCurrency] = useState<'CLP' | 'USD'>('CLP');
  const [selectedCity, setSelectedCity] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedPriceUpTo, setSelectedPriceUpTo] = useState(10000);
  const [selectedDeveloper, setSelectedDeveloper] = useState('All');
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [minSqm, setMinSqm] = useState('');
  const [maxSqm, setMaxSqm] = useState('');
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [publishedWithin, setPublishedWithin] = useState<'all' | 'yesterday' | 'today' | 'week'>('all');

  const toggleAmenity = (a: string) => {
    setSelectedAmenities(prev => prev.includes(a) ? prev.filter(x => x !== a) : [...prev, a]);
  };

  // Filter projects (declared first)
  const filteredProjects = useMemo(() => {
    const source = projectsProp ?? INITIAL_PROJECTS;
    const now = Date.now();
    return source.filter((project) => {
      // Antes esto asumía que TODO proyecto tiene location/developer/stats
      // completos. Un proyecto de prueba con datos incompletos (creado solo
      // para testear el sistema, no a través del wizard entero) hacía que
      // esta línea reventara -- y como estaba dentro de un .filter(), un
      // solo proyecto roto podía tumbar el filtrado de TODA la lista para
      // cualquier visitante sin sesión, sin ningún error visible.
      const city = project.location?.city || '';
      const devName = project.developer?.name || '';
      const matchSearch = 
        (project.name || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
        city.toLowerCase().includes(searchQuery.toLowerCase()) ||
        devName.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchCity = selectedCity === 'All' || city === selectedCity;
      const matchStatus = selectedStatus === 'All' || project.status === selectedStatus;
      const matchPrice = (project.price?.unit && project.price.unit !== 'UF') || (project.price?.from ?? 0) <= selectedPriceUpTo;
      const matchDev = selectedDeveloper === 'All' || devName === selectedDeveloper;

      const minOk = !minSqm || (project.stats?.maxSqm ?? Infinity) >= Number(minSqm);
      const maxOk = !maxSqm || (project.stats?.minSqm ?? 0) <= Number(maxSqm);
      const matchSqm = minOk && maxOk;

      const matchAmenities = selectedAmenities.length === 0 ||
        selectedAmenities.every(a => (project.amenities || []).includes(a));

      let matchPublished = true;
      if (publishedWithin !== 'all' && project.platform?.publishedAt) {
        const publishedMs = new Date(project.platform.publishedAt).getTime();
        const days = publishedWithin === 'today' ? 1 : publishedWithin === 'yesterday' ? 2 : 7;
        matchPublished = !isNaN(publishedMs) && (now - publishedMs) <= days * 24 * 60 * 60 * 1000;
      }

      return matchSearch && matchCity && matchStatus && matchPrice && matchDev && matchSqm && matchAmenities && matchPublished;
    });
  }, [projectsProp, searchQuery, selectedCity, selectedStatus, selectedPriceUpTo, selectedDeveloper, minSqm, maxSqm, selectedAmenities, publishedWithin]);
  
  // Map simulation state
  const [mapType, setMapType] = useState<'dark' | 'satellite' | 'hybrid' | 'arena'>('arena'); // Default to sand/arena theme
  const [hoveredProjectId, setHoveredProjectId] = useState<string | null>(null);
  const [selectedMapPin, setSelectedMapPin] = useState<string | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(5);

  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const leafletMapRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const splitContainerRef = useRef<HTMLDivElement>(null);
  const [leftWidth, setLeftWidth] = useState(50); // % del panel izquierdo (proyectos)
  const [isDragging, setIsDragging] = useState(false);
  const [isDesktop, setIsDesktop] = useState(typeof window !== 'undefined' ? window.innerWidth >= 1024 : true);

  useEffect(() => {
    const checkSize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', checkSize);
    return () => window.removeEventListener('resize', checkSize);
  }, []);

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (e: MouseEvent) => {
      if (!splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      let pct = ((e.clientX - rect.left) / rect.width) * 100;
      pct = Math.max(0, Math.min(100, pct));
      setLeftWidth(pct);
    };
    const handleUp = () => setIsDragging(false);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isDragging]);

  useEffect(() => {
    if (hasValidKey) return;
    
    // Inject Leaflet CSS
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    // Inject Leaflet JS
    if (!(window as any).L) {
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.async = true;
      script.onload = () => {
        setLeafletLoaded(true);
      };
      document.body.appendChild(script);
    } else {
      setLeafletLoaded(true);
    }
  }, [hasValidKey]);

  useEffect(() => {
    if (hasValidKey || !leafletLoaded || !mapContainerRef.current) return;

    // Remove existing map instance
    if (leafletMapRef.current) {
      try {
        leafletMapRef.current.remove();
      } catch (err) {
        console.warn("Leaflet cleanup error", err);
      }
      leafletMapRef.current = null;
    }

    const L = (window as any).L;
    if (!L) return;

    // Center in coordinates that fits all properties nicely
    /* v239 -- ANTES este mapa (el de respaldo, sin Google Maps) no tenía
       el mismo arreglo de atribución limpia que ya aplicamos en v232 a
       los mapas de los tours -- por eso mostraba el texto completo de
       OpenStreetMap (donación, términos, reportar problema), en vez de
       solo el crédito corto. Mismo arreglo, mismo criterio. */
    const mapInstance = L.map(mapContainerRef.current, {
      center: [-36.450, -71.215],
      zoom: 5,
      zoomControl: false,
      attributionControl: false
    });
    L.control.attribution({ prefix: false, position: 'bottomright' }).addTo(mapInstance);

    leafletMapRef.current = mapInstance;

    // Map style mapping matching beautiful white, sand, black, gold theme
    /* v247 -- ANTES el mapa de respaldo (sin Google Maps) usaba los tiles
       gratuitos de CARTO (basemaps.cartocdn.com) -- CARTO cambió su
       política y ahora esos tiles vienen con un watermark de "API KEY
       REQUIRED" encima en vez del mapa real, aunque la petición responda
       200 OK (por eso no se notaba como un error de red). Se cambió al
       servidor oficial de OpenStreetMap, que no pide clave. */
    let tileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'; // default arena
    let attribution = '&copy; OpenStreetMap contributors';

    if (mapType === 'dark') {
      tileUrl = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
    } else if (mapType === 'satellite' || mapType === 'hybrid') {
      tileUrl = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
      attribution = '&copy; Esri &copy; OpenStreetMap';
    } else if (mapType === 'arena') {
      tileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    }

    L.tileLayer(tileUrl, { attribution, maxZoom: 18 }).addTo(mapInstance);

    // Zoom controls with exquisite styling at the bottom right
    L.control.zoom({ position: 'bottomright' }).addTo(mapInstance);

    // ── Función que genera el HTML del marker según zoom ──
    const getMarkerHTML = (p: any, zoom: number, isSelected: boolean) => {
      const gold = '#C4963A';
      const img = (p as any).coverImage || (p as any).gallery?.[0] || p.scenes?.[0]?.imageUrl || '';

      if (zoom <= 7) {
        // Zoom muy alejado — solo punto pulsante
        return `
          <div style="transform:translate(-50%,-50%);position:relative;width:14px;height:14px">
            <div style="width:10px;height:10px;border-radius:50%;background:${gold};border:2px solid white;box-shadow:0 0 8px rgba(196,150,58,0.6);position:absolute;top:2px;left:2px"></div>
          </div>`;
      } else if (zoom <= 11) {
        // Zoom medio — pill con nombre y precio
        return `
          <div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;gap:4px">
            <div style="background:#0E1014;border:1px solid rgba(196,150,58,0.5);border-radius:8px;padding:5px 10px;white-space:nowrap;box-shadow:0 4px 16px rgba(0,0,0,0.5)">
              <div style="color:#FAFAF8;font-weight:700;font-size:11px;font-family:sans-serif">${p.name}</div>
              <div style="color:${gold};font-size:9px;font-family:monospace">UF ${p.price.from.toLocaleString()}</div>
            </div>
            <div style="width:10px;height:10px;border-radius:50%;background:${gold};border:2px solid white;box-shadow:0 0 10px rgba(196,150,58,0.5)"></div>
          </div>`;
      } else {
        // Zoom cercano — tarjeta completa con foto
        return `
          <div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;gap:6px;cursor:pointer">
            <div style="background:#0E1014;border:1.5px solid rgba(196,150,58,${isSelected ? '0.9' : '0.4'});border-radius:14px;overflow:hidden;width:200px;box-shadow:0 8px 32px rgba(0,0,0,0.6);transition:all 0.2s">
              ${img ? `<img src="${cfImg(img, 400)}" alt="Fachada ${p.name}, ${p.location.city}" style="width:100%;height:110px;object-fit:cover;display:block" onerror="this.style.display='none'" />` : `<div style="width:100%;height:80px;background:#1C1E24;display:flex;align-items:center;justify-content:center;font-size:24px">🏢</div>`}
              <div style="padding:10px 12px">
                <div style="color:#FAFAF8;font-weight:700;font-size:13px;font-family:sans-serif">${p.name}</div>
                <div style="color:#5A5755;font-size:10px;font-family:monospace;margin-top:2px">${p.location.city}, ${p.location.region}</div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px">
                  <div style="color:${gold};font-weight:700;font-size:12px;font-family:monospace">UF ${p.price.from.toLocaleString()}</div>
                  <div style="background:${gold};color:#000;font-size:9px;font-weight:700;padding:3px 8px;border-radius:6px;font-family:monospace">VER →</div>
                </div>
              </div>
            </div>
            <div style="width:12px;height:12px;border-radius:50%;background:${gold};border:2.5px solid white;box-shadow:0 0 12px rgba(196,150,58,0.6)"></div>
          </div>`;
      }
    };

    // ── Crear markers dinámicos ──
    const markersMap: Record<string, L.Marker> = {};

    const updateMarkers = (zoom: number) => {
      filteredProjects.forEach((p) => {
        const isSelected = p.id === selectedMapPin;
        const html = getMarkerHTML(p, zoom, isSelected);
        const icon = L.divIcon({ html, className: '', iconSize: [0, 0], iconAnchor: [0, 0] });
        if (markersMap[p.id]) {
          markersMap[p.id].setIcon(icon);
        }
      });
    };

    filteredProjects.forEach((p) => {
      const zoom = mapInstance.getZoom();
      const isSelected = p.id === selectedMapPin;
      const html = getMarkerHTML(p, zoom, isSelected);
      const icon = L.divIcon({ html, className: '', iconSize: [0, 0], iconAnchor: [0, 0] });
      const marker = L.marker([p.coords.lat, p.coords.lng], { icon }).addTo(mapInstance);
      markersMap[p.id] = marker;

      marker.on('click', () => {
        setSelectedMapPin(p.id);
        onViewProject(p.id);
      });
    });

    // Actualizar markers al hacer zoom
    mapInstance.on('zoomend', () => {
      updateMarkers(mapInstance.getZoom());
    });

    // Fit view dynamically
    if (filteredProjects.length > 0) {
      const points = filteredProjects.map(p => [p.coords.lat, p.coords.lng] as [number, number]);
      if (points.length === 1) {
        mapInstance.setView(points[0], 10);
      } else {
        mapInstance.fitBounds(points, { padding: [40, 40] });
      }
    }

    return () => {
      if (leafletMapRef.current) {
        try {
          leafletMapRef.current.remove();
        } catch (err) {
          // ignore already destroyed
        }
        leafletMapRef.current = null;
      }
    };
  }, [hasValidKey, leafletLoaded, filteredProjects, mapType]);

  const cities = useMemo(() => {
    const list = new Set<string>();
    (projectsProp ?? INITIAL_PROJECTS).forEach(p => { if (p.location?.city) list.add(p.location.city); });
    return ['All', ...Array.from(list)];
  }, [projectsProp]);

  const developers = useMemo(() => {
    const list = new Set<string>();
    (projectsProp ?? INITIAL_PROJECTS).forEach(p => { if (p.developer?.name) list.add(p.developer.name); });
    return ['All', ...Array.from(list)];
  }, [projectsProp]);

  // Filtered projects are declared at top-level context above

  // Is authenticated user eligible for administration panel access?
  const canAccessAdmin = currentUser && [
    Role.SUPER_ADMIN, 
    Role.DEV_TECH, 
    Role.DEV_OPS, 
    Role.DEVELOPER
  ].includes(currentUser.role);

  return (
    <div id="portal-view" className="min-h-screen bg-la-sand-light text-slate-800 flex flex-col font-sans selection:bg-la-gold-dim selection:text-la-gold">
      {/* 1. HEADER BRAND LINE */}
      <header className="h-[76px] border-b border-la-gold/15 bg-white/90 backdrop-blur-md sticky top-0 z-50 px-6 md:px-12 flex items-center justify-between shadow-[0_1px_3px_rgba(196,150,58,0.05)]">
        <div className="flex items-center gap-3">
          <img
            src="/logo.svg"
            alt="Portal Demo"
            className="h-11 w-auto object-contain"
          />
        </div>

        {/* Desktop Navigation links */}
        <nav className="hidden lg:flex items-center gap-8 text-xs tracking-wider uppercase font-mono text-slate-500 font-bold">
          <a href="#portal" className="text-la-gold font-bold border-b-2 border-la-gold pb-1">MARKETPLACE</a>
          <a href="#sumate" onClick={e => { e.preventDefault(); window.location.hash = "sumate"; }} className="hover:text-la-gold transition cursor-pointer">SÚMATE</a>
          <a href="#brokers" onClick={e => { e.preventDefault(); window.location.hash = "brokers"; }} className="hover:text-la-gold transition cursor-pointer">BROKERS</a>
          <a href="#quienes-somos" onClick={e => { e.preventDefault(); window.location.hash = "quienes-somos"; }} className="hover:text-la-gold transition cursor-pointer">QUIÉNES SOMOS</a>
          {canAccessAdmin && (
            <button onClick={onGoToAdmin} className="hover:text-la-gold-light transition text-la-gold flex items-center gap-1.5 font-extrabold">
              <Settings className="w-3.5 h-3.5" />
              PANEL ADMIN
            </button>
          )}
        </nav>

        {/* User Session */}
        <div className="flex items-center gap-4">
          {currentUser ? (
            <div className="flex items-center gap-3 bg-white border border-la-gold/15 pl-4 pr-1.5 py-1.5 rounded-full group">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-slate-800 max-w-[120px] truncate">{currentUser.name}</p>
                <span className="text-[9px] uppercase tracking-wider font-mono text-la-gold leading-tight block font-bold">
                  {currentUser.role.replace('_', ' ')}
                </span>
              </div>
              <img 
                src={currentUser.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'} 
                alt={currentUser.name} 
                className="w-8 h-8 rounded-full border border-la-gold/20 group-hover:border-la-gold transition object-cover" 
                referrerPolicy="no-referrer"
              />
              <div className="h-6 w-[1px] bg-la-gold/15 mx-1 hidden sm:block"></div>
              {canAccessAdmin ? (
                <button
                  id="btn-header-admin"
                  onClick={onGoToAdmin}
                  title="Administración SaaS"
                  className="p-2 hover:bg-la-sand-dim rounded-full text-slate-500 hover:text-la-gold transition hidden sm:block"
                >
                  <Settings className="w-4 h-4" />
                </button>
              ) : null}
              <button
                id="btn-header-logout"
                onClick={onLogout}
                title="Cerrar sesion"
                className="p-2 hover:bg-rose-50 rounded-full text-slate-400 hover:text-rose-600 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              id="btn-header-login-redirect"
              onClick={onGoToLogin}
              className="bg-la-black hover:bg-la-charcoal text-la-gold border border-la-gold/30 hover:border-la-gold-light px-5 py-2.5 rounded-xl text-xs font-mono tracking-wider font-bold transition shadow-sm"
            >
              Ingresar a mi cuenta
            </button>
          )}
        </div>
      </header>

      {/* 2. HERO SECTION */}
      <section className="relative bg-la-sand-light py-20 md:py-24 px-6 md:px-12 text-center border-b border-la-gold/15 overflow-hidden">
        {/* Video de fondo — loop institucional "Conociendo América" */}
        <video
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
          poster="https://images.unsplash.com/photo-1486325212027-8081e485255e?w=1600&q=70"
        >
        </video>
        {/* Overlay oscuro para mantener el texto legible sobre el video */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B0C10]/70 via-[#0B0C10]/55 to-la-sand-light"></div>

        {/* Elegant backdrop decoration */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#C4963A]/5 blur-3xl rounded-full pointer-events-none"></div>
        <div className="absolute top-12 left-10 w-24 h-24 bg-[#E5C384]/5 blur-2xl rounded-full pointer-events-none"></div>

        <div className="max-w-4xl mx-auto relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#0B0C10] border border-[#C4963A]/30 rounded-full mb-6 shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-[#C4963A]" />
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#E5C384] font-bold">PORTAL DEMO • PLATAFORMA DE ÉLITE</span>
          </div>
          <h1 className="font-serif text-4xl md:text-7xl font-light tracking-tight text-white leading-[1.1] mb-6 drop-shadow-lg">
            Arquitectura de Vanguardia <br />
            <span className="font-serif italic font-normal text-[#E5C384]">en Chile</span>
          </h1>
          <p className="font-sans text-sm md:text-base text-white/80 max-w-2xl mx-auto leading-relaxed mb-10 drop-shadow">
            {/* v235 -- ANTES decía "Experimente" (modo "usted", formal) --
                desentonaba con el resto del sitio, que usa "tú" en todos
                lados ("¿Solo quieres explorar?", "Bienvenido de vuelta").
                El Brandbook fija un registro cálido en segunda persona
                para el comprador -- esto lo alinea. */}
            Vive la nueva era del PropTech inmobiliario. Desarrollos certificados de alta gama con recorridos inmersivos en 360°, inventario interactivo en fachada y geolocalización de precisión.
          </p>

          {/* BARRA DE FILTROS ESTILO PORTAL PROFESIONAL */}
          <div className="max-w-4xl mx-auto text-left" onClick={() => setActiveDropdown(null)}>

            {/* Fila de pills */}
            <div className="flex flex-wrap gap-2 items-center bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-sm">
              {/* Búsqueda */}
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  id="portal-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar proyecto o ciudad..."
                  className="w-full pl-9 pr-3 py-2 text-sm text-slate-700 bg-transparent outline-none placeholder:text-slate-400"
                />
              </div>

              <div className="w-px h-6 bg-slate-200" />

              {/* Ciudad */}
              <div className="relative" onClick={e => e.stopPropagation()}>
                <button
                  onClick={() => setActiveDropdown(activeDropdown === 'city' ? null : 'city')}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium border transition ${selectedCity !== 'All' ? 'bg-[#C4963A]/10 border-[#C4963A]/40 text-[#C4963A]' : 'border-slate-200 text-slate-600 hover:border-slate-300'}`}
                >
                  Ciudad {selectedCity !== 'All' ? `· ${selectedCity}` : ''}
                  <ChevronRight className={`w-3.5 h-3.5 transition-transform ${activeDropdown === 'city' ? 'rotate-90' : ''}`} />
                </button>
                {activeDropdown === 'city' && (
                  <div className="absolute top-full mt-2 left-0 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 min-w-[180px] py-2 overflow-hidden">
                    <button onClick={() => { setSelectedCity('All'); setActiveDropdown(null); }}
                      className={`w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 ${selectedCity === 'All' ? 'font-bold text-[#C4963A]' : 'text-slate-700'}`}>
                      Todas las ciudades
                    </button>
                    {cities.filter(c => c !== 'All').map(c => (
                      <button key={c} onClick={() => { setSelectedCity(c); setActiveDropdown(null); }}
                        className={`w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 ${selectedCity === c ? 'font-bold text-[#C4963A]' : 'text-slate-700'}`}>
                        {c}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Estado */}
              <div className="relative" onClick={e => e.stopPropagation()}>
                <button
                  onClick={() => setActiveDropdown(activeDropdown === 'status' ? null : 'status')}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium border transition ${selectedStatus !== 'All' ? 'bg-[#C4963A]/10 border-[#C4963A]/40 text-[#C4963A]' : 'border-slate-200 text-slate-600 hover:border-slate-300'}`}
                >
                  {selectedStatus === 'All' ? 'Estado' : selectedStatus === 'presale' ? 'Preventa' : selectedStatus === 'on_sale' ? 'En venta' : selectedStatus === 'sold_out' ? 'Agotado' : 'Entregado'}
                  <ChevronRight className={`w-3.5 h-3.5 transition-transform ${activeDropdown === 'status' ? 'rotate-90' : ''}`} />
                </button>
                {activeDropdown === 'status' && (
                  <div className="absolute top-full mt-2 left-0 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 min-w-[160px] py-2">
                    {([ ['All','Todos'], ['presale','Preventa'], ['on_sale','En venta'], ['sold_out','Agotado'], ['delivered','Entregado'] ] as [string,string][]).map(([v, l]) => (
                      <button key={v} onClick={() => { setSelectedStatus(v); setActiveDropdown(null); }}
                        className={`w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 ${selectedStatus === v ? 'font-bold text-[#C4963A]' : 'text-slate-700'}`}>
                        {l}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Precio */}
              <div className="relative" onClick={e => e.stopPropagation()}>
                <button
                  onClick={() => setActiveDropdown(activeDropdown === 'price' ? null : 'price')}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium border transition ${selectedPriceUpTo < 10000 ? 'bg-[#C4963A]/10 border-[#C4963A]/40 text-[#C4963A]' : 'border-slate-200 text-slate-600 hover:border-slate-300'}`}
                >
                  Precio {selectedPriceUpTo < 10000 ? `· hasta ${selectedPriceUpTo.toLocaleString()} UF` : ''}
                  <ChevronRight className={`w-3.5 h-3.5 transition-transform ${activeDropdown === 'price' ? 'rotate-90' : ''}`} />
                </button>
                {activeDropdown === 'price' && (
                  <div className="absolute top-full mt-2 left-0 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 min-w-[260px] p-5">
                    <p className="text-xs font-mono text-slate-400 uppercase tracking-wider mb-3">Precio máximo en UF</p>
                    <input type="range" min="2000" max="10000" step="200" value={selectedPriceUpTo}
                      onChange={e => setSelectedPriceUpTo(Number(e.target.value))}
                      className="w-full accent-[#C4963A] h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer mb-2" />
                    <div className="flex justify-between text-xs font-mono text-slate-500">
                      <span>2.000 UF</span>
                      <span className="font-bold text-[#C4963A]">{selectedPriceUpTo.toLocaleString()} UF</span>
                      <span>10.000 UF</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Más filtros */}
              <button
                onClick={e => { e.stopPropagation(); setShowMoreFilters(v => !v); setActiveDropdown(null); }}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition ml-auto ${showMoreFilters ? 'bg-slate-900 border-slate-900 text-white' : 'border-slate-300 text-slate-600 hover:border-slate-400'}`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Más filtros
                {(minSqm || maxSqm || selectedAmenities.length > 0 || publishedWithin !== 'all') && <span className="bg-[#C4963A] text-black text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">!</span>}
              </button>
            </div>

            {/* Panel "Más filtros" */}
            {showMoreFilters && (
              /* v231 -- ANTES el borde de abajo de este panel (donde vive
                 "Limpiar filtros") podía terminar justo donde cae el
                 banner de cookies -- que está fijo abajo de la pantalla,
                 siempre por encima de todo (a propósito, para que nunca
                 se pierda). El margen extra de abajo asegura que el panel
                 nunca termine tan pegado al borde inferior como para
                 chocar con el banner, sin importar la altura de pantalla. */
              <div className="bg-white border border-slate-200 rounded-2xl shadow-xl mt-2 mb-24 p-6 grid grid-cols-2 md:grid-cols-3 gap-6" onClick={e => e.stopPropagation()}>

                {/* Superficie */}
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Superficie (m²)</p>
                  <div className="flex gap-2">
                    <input type="number" placeholder="Desde" value={minSqm}
                      onChange={e => setMinSqm(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-[#C4963A]/60 text-slate-700" />
                    <input type="number" placeholder="Hasta" value={maxSqm}
                      onChange={e => setMaxSqm(e.target.value)}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-[#C4963A]/60 text-slate-700" />
                  </div>
                </div>

                {/* Fecha de publicación */}
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Fecha de publicación</p>
                  <div className="space-y-2">
                    {[
                      { v: 'all', label: 'Cualquier fecha' },
                      { v: 'today', label: 'Hoy' },
                      { v: 'yesterday', label: 'Desde ayer' },
                      { v: 'week', label: 'Última semana' },
                    ].map(opt => (
                      <label key={opt.v} className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="published" value={opt.v} checked={publishedWithin === opt.v}
                          onChange={() => setPublishedWithin(opt.v as any)} className="accent-[#C4963A]" />
                        <span className="text-sm text-slate-700">{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Inmobiliaria */}
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Inmobiliaria</p>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="dev" value="All" checked={selectedDeveloper === 'All'}
                        onChange={() => setSelectedDeveloper('All')} className="accent-[#C4963A]" />
                      <span className="text-sm text-slate-700">Todas</span>
                    </label>
                    {developers.filter(d => d !== 'All').map(d => (
                      <label key={d} className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="dev" value={d} checked={selectedDeveloper === d}
                          onChange={() => setSelectedDeveloper(d)} className="accent-[#C4963A]" />
                        <span className="text-sm text-slate-700">{d}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Tipos de ambientes */}
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Tipos de ambientes</p>
                  <div className="grid grid-cols-2 gap-2">
                    {['Cocina', 'Living comedor', 'Balcón', 'Lavadero'].map(a => (
                      <label key={a} className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={selectedAmenities.includes(a)}
                          onChange={() => toggleAmenity(a)} className="accent-[#C4963A] rounded" />
                        <span className="text-sm text-slate-700">{a}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Comodidades */}
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Comodidades</p>
                  <div className="grid grid-cols-2 gap-2">
                    {['Piscina', 'Quincho', 'Conserjería', 'Vigilancia'].map(a => (
                      <label key={a} className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={selectedAmenities.includes(a)}
                          onChange={() => toggleAmenity(a)} className="accent-[#C4963A] rounded" />
                        <span className="text-sm text-slate-700">{a}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Botones limpiar/aplicar */}
                <div className="col-span-2 md:col-span-3 flex justify-between items-center pt-4 border-t border-slate-100">
                  <button onClick={() => { setMinSqm(''); setMaxSqm(''); setSelectedAmenities([]); setPublishedWithin('all'); setSelectedDeveloper('All'); }}
                    className="text-sm text-slate-500 hover:text-slate-700 underline">Limpiar filtros</button>
                  <button onClick={() => setShowMoreFilters(false)}
                    className="bg-slate-900 text-white text-sm font-bold px-6 py-2.5 rounded-xl hover:bg-slate-700 transition">
                    Ver resultados ({filteredProjects.length})
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-400 font-mono">
            <span>Resultados encontrados:</span>
            <span className="text-indigo-600 font-bold">{filteredProjects.length} desarrollos</span>
          </div>
        </div>
      </section>

      {/* 3. DOCK CONTAINER: MAP PANELS + CARDS SIDEBAR */}
      {/* Barra informativa */}
      <div className="hidden lg:flex items-center justify-between gap-2 px-6 py-2 bg-white border-b border-slate-100">
        <span className="text-[11px] font-mono font-semibold text-slate-600 flex items-center gap-1.5">
          <GripVertical className="w-3.5 h-3.5 text-slate-500" />
          Arrastra el divisor central para ajustar el tamaño
        </span>
        <button
          id="btn-reset-split"
          onClick={() => setLeftWidth(50)}
          className="text-[10px] font-mono text-slate-400 hover:text-indigo-600 underline transition"
        >
          Restablecer 50/50
        </button>
      </div>

      <section ref={splitContainerRef} className="flex-1 flex flex-col lg:flex-row min-h-[600px] relative">
        {/* LEFT COMPONENT: PROJECTS GRID CARDS */}
        <div
          style={isDesktop ? { width: `${leftWidth}%`, flex: 'none' } : undefined}
          className={`w-full p-6 md:p-8 overflow-y-auto max-h-[85vh] border-r border-slate-100 bg-slate-50 ${isDragging ? '' : 'transition-[width] duration-150'}`}
        >
          {isDesktop && leftWidth < 8 ? (
            <button
              onClick={() => setLeftWidth(50)}
              className="w-full h-full min-h-[300px] flex flex-col items-center justify-center gap-3 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-2xl transition cursor-pointer"
              title="Expandir proyectos"
            >
              <Building2 className="w-5 h-5" />
              <span className="text-[9px] font-mono uppercase tracking-wider" style={{ writingMode: 'vertical-rl' }}>Proyectos</span>
            </button>
          ) : (
          <>
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-sans text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <Building2 className="text-indigo-600 w-6 h-6" />
              Proyectos Destacados
            </h3>
            <span className="text-[11px] font-mono uppercase tracking-wider bg-indigo-50 border border-indigo-100/50 px-3 py-1 text-indigo-700 rounded-full font-bold">
              América Latina SaaS
            </span>
          </div>

          {filteredProjects.length === 0 ? (
            <div id="no-projects-view" className="bg-white border border-dashed border-slate-200 rounded-[2rem] p-12 text-center shadow-sm">
              <HelpCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="font-sans text-lg text-slate-800 font-bold mb-2">No se encontraron resultados</p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                Prueba relajando tus términos de búsqueda o aumentando el rango de UF presupuestada.
              </p>
              <button
                id="btn-clear-filters"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCity('All');
                  setSelectedStatus('All');
                  setSelectedPriceUpTo(10000);
                  setSelectedDeveloper('All');
                }}
                className="mt-6 font-mono text-xs text-indigo-600 hover:underline font-bold"
              >
                Restablecer todos los filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="projects-grid">
              {filteredProjects.map((project) => (
                <div
                  id={`project-card-${project.id}`}
                  key={project.id}
                  onMouseEnter={() => setHoveredProjectId(project.id)}
                  onMouseLeave={() => setHoveredProjectId(null)}
                  onClick={() => onViewProject(project.id)}
                  className={`group bg-white hover:bg-slate-50/50 border rounded-[2rem] overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-all duration-300 transform hover:-translate-y-1 ${
                    hoveredProjectId === project.id || selectedMapPin === project.id
                      ? 'border-indigo-600 ring-2 ring-indigo-600/10' 
                      : 'border-slate-100'
                  }`}
                >
                  {/* Card Header Image */}
                  <div className="relative h-[180px] overflow-hidden bg-slate-200">
                    <img
                      src={cfImg((project as any).coverImage || (project as any).gallery?.[0] || project.scenes?.[0]?.imageUrl, 600) || 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&q=80'}
                      alt={`Fachada ${project.name}, ${project.location?.city || ''}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    
                    {/* Project State Tags overlay */}
                    <div className="absolute top-3 left-3 flex gap-1">
                      <span className={`text-[9px] uppercase tracking-wider font-mono font-bold px-2 py-0.5 rounded text-white ${
                        project.status === 'presale' ? 'bg-indigo-600' :
                        project.status === 'on_sale' ? 'bg-emerald-500' :
                        project.status === 'sold_out' ? 'bg-rose-500' : 'bg-indigo-700'
                      }`}>
                        {project.status === 'presale' ? 'PREVENTA' :
                         project.status === 'on_sale' ? 'VENTA' :
                         project.status === 'sold_out' ? 'AGOTADO' : 'ENTREGADO'}
                      </span>
                    </div>

                    {/* Location Badge */}
                    <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur px-3 py-1 rounded-full font-mono text-[10px] tracking-wider text-indigo-600 border border-slate-100 font-bold shadow-sm">
                      {project.location?.city || 'Ubicación'}{project.location?.country ? `, ${project.location.country}` : ''}
                    </div>
                  </div>

                  {/* Card Content Body */}
                  <div className="p-5 flex flex-col gap-3">
                    <div>
                      <span className="text-[9px] uppercase tracking-widest text-slate-400 font-mono leading-none block mb-1 font-semibold">
                        {project.developer?.name || ''}
                      </span>
                      <h4 className="font-sans text-lg font-bold text-slate-800 group-hover:text-indigo-600 transition duration-200 leading-tight">
                        {project.name}
                      </h4>
                      {/* v234 -- lockup de endoso, obligatorio según el
                          Brandbook (sección 14) -- le dice al comprador
                          que Portal Demo respalda la información de
                          este proyecto, aunque la inmobiliaria detrás no
                          le sea conocida todavía. */}
                      <p className="text-[9px] font-mono text-[#C4963A] tracking-wide mt-0.5">
                        Con la garantía de Portal Demo
                      </p>
                      <p className="text-[11px] text-slate-400 font-mono line-clamp-1 mt-0.5">
                        {project.priceNote}
                      </p>
                    </div>

                    <div className="border-t border-slate-100 pt-3 flex items-center justify-between">
                      <div className="font-mono text-xs">
                        <span className="text-slate-400 block text-[9px] leading-tight font-medium">PRECIO DESDE</span>
                        <strong className="text-indigo-600 text-lg font-extrabold">UF {(project.price?.from ?? 0).toLocaleString()}</strong>
                        {/* v237 -- 4ta aparición del mismo bug de precio
                            mezclado, encontrada al revisar el checklist --
                            reutiliza el mismo selector CLP/USD del resto
                            del sitio, ya que vive en el mismo componente. */}
                        <button
                          onClick={(e) => { e.stopPropagation(); setPriceRefCurrency(c => c === 'CLP' ? 'USD' : 'CLP'); }}
                          className="text-slate-400 text-[10px] block hover:text-[#C4963A] transition underline decoration-dotted">
                          ≈ {priceRefCurrency === 'CLP' ? formatCLP(project.price?.from || 0) : formatUSD(project.price?.from || 0)} {priceRefCurrency}
                        </button>
                        <PrecioLocal montoUF={project.price?.from || 0} className="block text-slate-400 text-[9px] font-mono mt-0.5" />
                      </div>
                      <div className="font-mono text-right text-xs">
                        <span className="text-slate-400 block text-[9px] leading-tight font-medium">SUPERFICIES</span>
                        <strong className="text-slate-800 block font-bold">{project.stats?.minSqm ?? '—'} – {project.stats?.maxSqm ?? '—'} m²</strong>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        id={`btn-card-tour-${project.id}`}
                        onClick={(e) => { e.stopPropagation(); onViewProject(project.id); }}
                        className="w-full text-center bg-indigo-50 hover:bg-indigo-600 border border-indigo-200 hover:border-indigo-600 text-indigo-700 hover:text-white text-[10px] font-mono uppercase tracking-widest py-2.5 px-1 rounded-xl font-bold transition duration-200 cursor-pointer"
                      >
                        Ver Tour 360°
                      </button>
                      <button
                        id={`btn-card-contact-${project.id}`}
                        onClick={(e) => { e.stopPropagation(); onViewProject(project.id); }}
                        className="w-full text-center bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-[10px] font-mono uppercase tracking-widest py-2.5 px-1 rounded-xl font-bold transition duration-200 cursor-pointer"
                      >
                        Cotizar Unidad
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SAAS PARTNERS SECTION */}
          <div className="mt-16 pt-12 border-t border-slate-100">
            <h4 className="font-sans text-base font-extrabold text-slate-800 mb-6 flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-600" />
              Inmobiliarias Incorporadas
            </h4>
            {/* v217 -- ANTES esta lista estaba escrita a mano: mostraba
                "Arauco" y "MSV" (que no tienen ningún proyecto real en el
                sistema) y le faltaba "Proyecto Ejemplo" (que sí tiene un proyecto
                activo). Ahora se arma sola, contando las inmobiliarias
                distintas que de verdad tienen al menos un proyecto
                publicado -- nunca más se desactualiza sola. */}
            <div className="grid grid-cols-3 gap-4">
              {Array.from(
                /* v236 -- HOTFIX: "Map" acá abajo chocaba con el componente
                   <Map> importado de @vis.gl/react-google-maps arriba del
                   archivo -- "new Map(...)" intentaba construir el
                   componente de React en vez del Map nativo de
                   JavaScript, y reventaba el portal entero apenas cargaba.
                   globalThis.Map apunta siempre al nativo de verdad, sin
                   importar qué se haya importado con ese mismo nombre. */
                new globalThis.Map(
                  (projectsProp || [])
                    .filter(p => p.developer?.name)
                    .map(p => [p.developer.name, p])
                ).values()
              ).map(p => {
                const nombre = p.developer.name;
                const iniciales = nombre.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
                const cantidad = (projectsProp || []).filter(x => x.developer?.name === nombre).length;
                const website = p.developer?.website;
                return (
                  <div
                    key={nombre}
                    onClick={() => {
                      /* v226 -- antes se abría el link tal cual viniera del
                         dato, sin revisar qué era -- hoy ese campo solo lo
                         edita un admin, pero por las dudas (y como buena
                         práctica, no porque haya un ataque real hoy) se
                         valida que sea un link http/https de verdad antes
                         de abrirlo. Si algún día ese campo pudiera venir de
                         una fuente menos confiable, esto ya lo bloquea. */
                      if (website && /^https?:\/\//i.test(website)) window.open(website, '_blank', 'noopener,noreferrer');
                    }}
                    /* v222 -- ANTES esta tarjeta ya tenía look de "esto es
                       clickeable" (cursor-pointer, efecto hover) pero no
                       hacía nada al hacer clic -- mismo problema que el
                       título de la sección, solo que acá era todavía más
                       confuso porque el estilo prometía interacción sin
                       cumplirla. Ahora lleva de verdad al sitio propio de
                       cada inmobiliaria (ya guardado en sus datos), en una
                       pestaña nueva. Si alguna no tiene sitio web cargado,
                       simplemente no hace nada al hacer clic -- sin
                       romperse ni mostrar un link vacío. */
                    className={`bg-white border border-slate-100 p-5 rounded-2xl text-center shadow-sm group hover:border-indigo-200 hover:shadow-md transition ${website ? 'cursor-pointer' : 'cursor-default'}`}>
                    <div className="w-10 h-10 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-2">
                      <span className="text-xs font-mono text-indigo-600 font-bold">{iniciales}</span>
                    </div>
                    <span className="text-[11px] block text-slate-800 font-bold">{nombre}</span>
                    <span className="text-[9px] text-slate-400 font-mono block mt-1">{cantidad} proyecto{cantidad !== 1 ? 's' : ''} activo{cantidad !== 1 ? 's' : ''}</span>
                  </div>
                );
              })}
            </div>
          </div>
          </>
          )}
        </div>

        {/* DRAG HANDLE — arrastra para ajustar el ancho, doble clic para 50/50 */}
        <div
          onMouseDown={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDoubleClick={() => setLeftWidth(50)}
          className="hidden lg:flex w-2 hover:w-2.5 bg-slate-200 hover:bg-indigo-400 active:bg-indigo-500 cursor-col-resize flex-shrink-0 relative z-20 items-center justify-center group transition-colors"
          title="Arrastra para ajustar · doble clic para restablecer 50/50"
        >
          {/* v221 -- ANTES este ícono estaba con opacity-0 (invisible)
              hasta que alguien ya supiera d\u00f3nde pasar el mouse -- casi
              imposible de descubrir por accidente, sobre una barra de
              apenas 2px de ancho. Ahora queda siempre visible (m\u00e1s tenue
              en reposo, m\u00e1s marcado al pasar el mouse), para que la
              funci\u00f3n se note sin tener que adivinar que existe. */}
          <div className="absolute w-5 h-14 bg-white border border-slate-200 rounded-full shadow-md flex items-center justify-center opacity-70 group-hover:opacity-100 transition pointer-events-none">
            <GripVertical className="w-3 h-3 text-slate-400" />
          </div>
        </div>

        {/* RIGHT COMPONENT: SATELLITE/DARK INTERACTIVE MAP GOOGLE MAPS SIMULATION (LG: 5 cols) */}
        <div
          style={isDesktop ? { width: `${100 - leftWidth}%`, flex: 'none' } : undefined}
          className={`w-full bg-white relative flex flex-col border-b lg:border-b-0 ${isDragging ? '' : 'transition-[width] duration-150'}`}
        >
          {isDesktop && leftWidth > 92 ? (
            <button
              onClick={() => setLeftWidth(50)}
              className="w-full h-full min-h-[300px] flex flex-col items-center justify-center gap-3 text-slate-400 hover:text-indigo-600 hover:bg-slate-50 transition cursor-pointer"
              title="Expandir mapa"
            >
              <MapIcon className="w-5 h-5" />
              <span className="text-[9px] font-mono uppercase tracking-wider" style={{ writingMode: 'vertical-rl' }}>Mapa</span>
            </button>
          ) : (
          <>
          {/* Map Top-Bar Options */}
          <div className="p-4 bg-white border-b border-la-gold/15 flex items-center justify-between z-10 relative">
            <div className="flex items-center gap-2">
              <MapIcon className="w-4 h-4 text-la-gold" />
              <span className="text-xs font-bold tracking-wider uppercase font-mono text-slate-800">
                Vista Ubicaciones Portal Demo
              </span>
            </div>

            {/* Map Styles Toggles */}
            <div className="flex bg-la-sand-light p-1 rounded-xl border border-la-gold/15 text-[9px] font-mono">
              <button
                id="btn-map-arena"
                onClick={() => setMapType('arena')}
                className={`px-2.5 py-1 rounded-lg transition duration-200 uppercase cursor-pointer ${
                  mapType === 'arena' ? 'bg-[#C4963A] text-[#0B0C10] font-bold' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                🌾 Arena Luxury
              </button>
              <button
                id="btn-map-dark"
                onClick={() => setMapType('dark')}
                className={`px-2.5 py-1 rounded-lg transition duration-200 uppercase cursor-pointer ${
                  mapType === 'dark' ? 'bg-[#C4963A] text-[#0B0C10] font-bold' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                🗺 Oscuro Premium
              </button>
              <button
                id="btn-map-satellite"
                onClick={() => setMapType('satellite')}
                className={`px-2.5 py-1 rounded-lg transition duration-200 uppercase cursor-pointer ${
                  mapType === 'satellite' ? 'bg-[#C4963A] text-[#0B0C10] font-bold' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                🛰 Satélite
              </button>
            </div>
          </div>

          {/* Interactive Map Wrapper */}
          <div id="interactive-map-canvas" className="flex-1 min-h-[400px] relative overflow-hidden bg-[#0B0C10] flex items-center justify-center">
            {!hasValidKey ? (
              /* Conexión directa Leaflet */
              <div className="w-full h-full min-h-[400px] absolute inset-0 z-0 text-slate-900">
                <div ref={mapContainerRef} className="w-full h-full min-h-[400px]" style={{ background: '#0B0C10' }} />
              </div>
            ) : (
              <APIProvider apiKey={GOOGLE_MAPS_KEY} version="weekly">
                <div className="w-full h-full min-h-[400px]">
                  <Map
                    defaultCenter={{ lat: -36.450, lng: -71.215 }}
                    defaultZoom={5}
                    mapTypeId={mapType === 'dark' ? 'roadmap' : mapType === 'satellite' ? 'satellite' : 'hybrid'}
                    mapId={mapType === 'dark' ? 'DEMO_MAP_ID' : undefined}
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    style={{ width: '100%', height: '100%' }}
                    gestureHandling={'cooperative'}
                  >
                    <FitBoundsToProjects projects={filteredProjects} />
                    <ResizeMapOnWidthChange widthPercent={100 - leftWidth} />
                    {filteredProjects.map((p) => (
                      <AdvancedMarker
                        key={p.id}
                        position={p.coords}
                        title={p.name}
                        onClick={() => setSelectedMapPin(p.id)}
                      >
                        <div className="cursor-pointer group flex flex-col items-center">
                          <div className="pointer-events-auto px-2 py-1 bg-[#121319] border border-[#C4963A]/40 text-[#FCFAF7] text-[9.5px] font-mono font-bold rounded-lg shadow-lg whitespace-nowrap mb-1 transition duration-200 group-hover:scale-105">
                            {p.name} • UF {p.price.from.toLocaleString()}
                          </div>
                          <div className="relative w-8 h-8 flex items-center justify-center">
                            <Pin
                              background={p.id === 'residencial-aurora' ? '#C4963A' : '#1C1E24'}
                              borderColor={p.id === 'residencial-aurora' ? '#FCFAF7' : '#C4963A'}
                              glyphColor={p.id === 'residencial-aurora' ? '#0B0C10' : '#FCFAF7'}
                            />
                          </div>
                        </div>
                      </AdvancedMarker>
                    ))}
                  </Map>
                </div>
              </APIProvider>
            )}


            {/* Pin Details Drawer Inside Map */}
            {selectedMapPin && (
              <div id="map-pin-drawer" className="absolute bottom-16 left-4 right-4 bg-white/95 backdrop-blur-md border border-la-gold/20 rounded-3xl p-5 shadow-2xl flex gap-3 animate-slide-up z-30">
                {(() => {
                  const pm = INITIAL_PROJECTS.find(p => p.id === selectedMapPin);
                  if (!pm) return null;
                  return (
                    <>
                      <img src={cfImg((pm as any).coverImage || (pm as any).gallery?.[0] || pm.scenes?.[0]?.imageUrl, 200)} alt={pm.name} className="w-16 h-16 object-cover rounded-2xl border border-la-gold/15" />
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                          <h5 className="text-xs font-bold text-slate-800 truncate">{pm.name}</h5>
                          <span className="text-[9px] uppercase tracking-wider bg-la-gold-dim text-la-gold px-2 py-0.5 rounded-full font-mono font-bold leading-none border border-la-gold/15">
                            {pm.status === 'presale' ? 'PREVENTA' : 'ON SALE'}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">{pm.location.city}, {pm.location.region}</p>
                        {/* v234 -- mismo lockup de endoso que en la tarjeta
                            principal (Brandbook sección 14) */}
                        <p className="text-[8px] font-mono text-[#C4963A] tracking-wide mt-0.5">
                          Con la garantía de Portal Demo
                        </p>
                        {/* v218 -- ANTES esto mostraba "CLP 4.095 UF" en una
                            sola cifra, mezclando dos unidades distintas --
                            ambiguo hasta para un comprador chileno. Ahora la
                            UF (la unidad real del precio) va como cifra
                            principal, con el equivalente más chico al lado,
                            y un selector para ver ese equivalente en pesos
                            o en dólares. */}
                        <div className="flex items-baseline gap-1.5 mt-1">
                          <span className="text-xs text-la-gold font-bold font-mono">Desde UF {pm.price.from.toLocaleString()}</span>
                          <button
                            onClick={(e) => { e.stopPropagation(); setPriceRefCurrency(c => c === 'CLP' ? 'USD' : 'CLP'); }}
                            className="text-[9px] text-slate-400 font-mono hover:text-la-gold transition underline decoration-dotted"
                            title="Cambiar a otra moneda de referencia"
                          >
                            ≈ {priceRefCurrency === 'CLP' ? formatCLP(pm.price.from) : formatUSD(pm.price.from)} {priceRefCurrency}
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1.5 justify-center">
                        <button 
                          id="btn-pin-drawer-view"
                          onClick={() => onViewProject(pm.id)}
                          className="bg-la-black text-la-gold border border-la-gold/30 p-2 rounded-xl text-[10px] font-semibold flex items-center justify-center hover:bg-la-charcoal transition cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <button 
                          id="btn-pin-drawer-close"
                          onClick={() => setSelectedMapPin(null)}
                          className="bg-slate-100 text-slate-500 p-2 rounded-xl text-[10px] hover:text-slate-700 transition cursor-pointer font-bold"
                        >
                          ✕
                        </button>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}
          </div>
          </>
          )}
        </div>
      </section>

      {/* v246 -- Teaser B2B, nuevo -- hoy estos 2 bloques solo vivían al
          final de "Quiénes somos". El Informe de Revisión pedía que
          también aparecieran en la home, ya que es la página que más
          visita recibe. */}
      <section className="bg-[#0E1117] px-6 md:px-12 py-16">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-8">
            <p className="text-[#C4963A] font-mono text-[10px] uppercase tracking-widest font-bold mb-3">¿Sos desarrollador?</p>
            <p className="text-white text-sm mb-5 leading-relaxed">Vendé más rápido con distribución cross-border y datos de absorción en tiempo real.</p>
            <a href="#sumate" className="text-[#E5C384] text-xs font-bold hover:underline">Conocé más →</a>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-8">
            <p className="text-[#C4963A] font-mono text-[10px] uppercase tracking-widest font-bold mb-3">¿Sos broker?</p>
            <p className="text-white text-sm mb-5 leading-relaxed">Accedé a inventario fuera de tu mercado, sin costo de entrada.</p>
            <a href="#brokers" className="text-[#E5C384] text-xs font-bold hover:underline">Sumate a la red →</a>
          </div>
        </div>
      </section>

      {/* 4. FOOTER CREDITS */}
      {/* v246 -- ANTES el nav del footer solo ten\u00eda 4 links institucionales
          (Qui\u00e9nes somos, S\u00famate, T\u00e9rminos, Privacidad). Ahora sigue el nav
          pedido en el Informe de Revisi\u00f3n: Como funciona, Para
          desarrolladores, Para brokers, Proyectos, Contacto -- con lo
          legal (T\u00e9rminos/Privacidad) separado como su propia l\u00ednea, no
          mezclado con la navegaci\u00f3n principal. */}
      <footer className="bg-white border-t border-slate-100 py-12 px-6 md:px-12">
        <div className="max-w-[1440px] mx-auto flex flex-col gap-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="text-center md:text-left">
              <span className="font-serif text-lg tracking-tight text-slate-800 font-normal block">Portal Demo</span>
              <span className="text-[10px] font-mono text-slate-400 block mt-1 leading-normal max-w-xs">Infraestructura para comprar preventa inmobiliaria en América, sin necesidad de estar presente.</span>
            </div>

            <div className="flex flex-wrap justify-center gap-6 font-mono text-[10px] text-slate-500 uppercase tracking-widest font-bold">
              <a href="#portal" className="hover:text-indigo-600 transition">Cómo funciona</a>
              <a href="#sumate" className="hover:text-indigo-600 transition">Para desarrolladores</a>
              <a href="#brokers" className="hover:text-indigo-600 transition">Para brokers</a>
              <a href="#portal" className="hover:text-indigo-600 transition">Proyectos</a>
              <a href="#quienes-somos" className="hover:text-indigo-600 transition">Contacto</a>
            </div>
          </div>

          <div className="flex flex-col md:flex-row justify-between items-center gap-3 pt-6 border-t border-slate-50">
            <span className="text-xs font-mono text-slate-400 tracking-wide">© 2026 Portal Demo. Todos los derechos reservados.</span>
            <div className="flex gap-5 font-mono text-[10px] text-slate-400 uppercase tracking-widest">
              <a href="/legal/terminos" target="_blank" rel="noopener noreferrer" className="hover:text-indigo-600 transition">Términos y condiciones</a>
              <a href="/legal/privacidad" target="_blank" rel="noopener noreferrer" className="hover:text-indigo-600 transition">Privacidad y datos</a>
            </div>
          </div>
        </div>
      </footer>

      {/* WhatsApp Floating CTA */}
      <a
        id="btn-whatsapp-floating"
        href="https://wa.me/0000000000?text=Hola,%20me%20interesa%20conocer%20mas%20sobre%20los%20proyectos%20de%20Live%20Americas"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-40 bg-[#22c55e] hover:bg-[#16a34a] text-white p-3.5 rounded-full shadow-2xl flex items-center justify-center transform hover:scale-105 transition shadow-green-500/10 border border-white/15 cursor-pointer leading-none"
        title="WhatsApp Portal Demo"
      >
        <PhoneCall className="w-5 h-5 animate-pulse" />
      </a>
    </div>
  );
}
