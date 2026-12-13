/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { Role, ROLE_LABELS, ROLE_COLORS, UserAccount, PlatformConfig, LeadContact } from './types';
import { DEMO_USERS, INITIAL_PROJECTS, MOCK_LEADS_INITIAL } from './mockData';
import { loadProjects, saveProject, signOut, getCurrentSession, onAuthStateChange, submitLead } from './supabase';
import { logEvent, logError, setLoggerUser } from './lib/logger';
import AuthView from './components/AuthView';
import AboutView from './components/AboutView';
import SumateView from './components/SumateView';
import BrokersView from './components/BrokersView';
import GalleryProjectView from './components/GalleryProjectView';
import UnauthorizedView from './components/UnauthorizedView';
import PortalView from './components/PortalView';
// ProjectView.tsx sigue existiendo en el proyecto (por si algún día se
// necesita algo de ahí), pero ya no se importa ni se usa en ningún lado --
// GalleryProjectView es el único diseño de ficha de proyecto ahora.
//
// v199 -- AdminView (y NewProjectWizard, que vive adentro) suman casi 3.000
// líneas -- Google Maps, formularios del wizard, todo el panel completo.
// Antes se descargaban SIEMPRE, para cualquier visitante del marketplace,
// aunque el 99% de la gente nunca entra ahí. Con lazy() ese código queda
// en un archivo aparte que el navegador solo pide cuando alguien de verdad
// entra a #admin -- todos los demás visitantes ni lo tocan.
const AdminView = lazy(() => import('./components/AdminView'));
import IntroSplash from './components/IntroSplash';
import CookieConsent from './components/CookieConsent';
import { ShieldCheck, Sparkles, MessageSquare, Bell } from 'lucide-react';


export default function App() {
  // Navigation states
  const [currentScreen, setCurrentScreen] = useState<'portal' | 'project' | 'admin' | 'login' | 'unauthorized' | 'about' | 'gallery' | 'sumate' | 'brokers'>('portal');
  const [galleryProject, setGalleryProject] = useState<any>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('residencial-aurora');
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null); // null = no logueado
  const [sessionChecked, setSessionChecked] = useState(false); // true una vez que confirmamos si había sesión guardada o no
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    /* v219 -- ANTES esto solo revisaba si ya se había visto el video en
       esta sesión -- pero nunca revisaba A DÓNDE iba la persona. Si
       alguien recibía un link directo a un proyecto puntual (compartido
       por WhatsApp, por ejemplo), igual tenía que esperar/saltarse el
       video completo antes de llegar a donde quería ir realmente.
       Ahora, si el link de entrada ya apunta a algo específico que no
       sea el portal general (#portal o vacío), la intro se salta del
       todo -- respeta el destino real del enlace. */
    try {
      const hash = window.location.hash;
      const esLinkDirecto = hash && hash !== '#' && hash !== '#portal';
      if (esLinkDirecto) return false;
      return false; // demo: sin video de intro
    } catch { return false; }
  });
  const [embedTourUrl, setEmbedTourUrl] = useState<string | null>(null);

  // Restaurar sesión real al cargar/recargar la página. Antes esto nunca se
  // hacía — getCurrentSession() estaba importada pero jamás se llamaba, así
  // que cada refresh trataba al super_admin como si nunca hubiera iniciado
  // sesión, aunque su token siguiera válido en el navegador.
  useEffect(() => {
    getCurrentSession().then((session) => {
      const user = session?.user;
      if (user) {
        // CRÍTICO: el rol se lee de app_metadata (solo modificable desde el
        // servidor), nunca de user_metadata — igual que en el login normal.
        const appMeta = (user as any).app_metadata || {};
        const userMeta = user.user_metadata || {};
        const role = appMeta.role || Role.BUYER;
        const name = appMeta.name || userMeta.name || userMeta.full_name || user.email?.split('@')[0] || 'Usuario';
        setCurrentUser({
          email: user.email || '',
          name,
          role,
          assignedProjectIds: appMeta.assignedProjectIds || [],
          avatarUrl: appMeta.avatar_url || userMeta.avatar_url,
        } as UserAccount);
        setLoggerUser(user.id);
        // Si venía de "Continuar con Google", volver a la pantalla donde estaba.
        try {
          const back = sessionStorage.getItem('la_post_login_hash');
          if (back !== null) { sessionStorage.removeItem('la_post_login_hash'); if (back && back !== '#auth' && back !== '#login') window.location.hash = back; }
        } catch {}
      }
      setSessionChecked(true);
    }).catch(() => setSessionChecked(true));

    // Mantenerse al día si la sesión cambia en otra pestaña (cierre de
    // sesión, expiración, etc.) sin tener que recargar esta.
    let unsub: any;
    onAuthStateChange((user) => {
      if (!user) {
        setCurrentUser(null);
        setLoggerUser(null);
      }
    }).then((sub) => { unsub = sub; });

    return () => { unsub?.unsubscribe?.(); };
  }, []);

  // Cargar proyectos desde Supabase al iniciar
  React.useEffect(() => {
    let settled = false;
    const safetyTimeout = setTimeout(() => {
      if (!settled) {
        console.warn('⏱ loadProjects() no respondió en 6s — liberando pantalla de carga con datos locales.');
        settled = true;
        setSupabaseLoaded(true);
      }
    }, 6000);

    loadProjects().then(remote => {
      if (remote.length > 0) {
        setAllProjects(prev => {
          const ids = new Set(remote.map((p: any) => p.id));
          const base = INITIAL_PROJECTS.filter(p => !ids.has(p.id));
          return [...base, ...remote];
        });
        logEvent('projects.loaded', { count: remote.length, source: 'supabase' });
      } else {
        logEvent('projects.loaded', { count: 0, source: 'supabase_empty_fallback_local' });
      }
      if (!settled) { settled = true; setSupabaseLoaded(true); }
      clearTimeout(safetyTimeout);
    }).catch((err) => {
      logError('projects.load_failed', err);
      if (!settled) { settled = true; setSupabaseLoaded(true); }
      clearTimeout(safetyTimeout);
    });

    return () => clearTimeout(safetyTimeout);
  }, []);
  const [embedTourName, setEmbedTourName] = useState<string>('');
  const [portalVisibility, setPortalVisibility] = useState<Record<string, boolean>>({});
  const [supabaseLoaded, setSupabaseLoaded] = useState(false);
  const [allProjects, setAllProjects] = useState(() => INITIAL_PROJECTS);
  /* v252 -- FIX: el router (más abajo) escucha "hashchange" en un efecto
     que solo se vuelve a armar si cambian currentUser/sessionChecked --
     por diseño, para no estar sacando y poniendo el listener a cada rato.
     El problema: ese listener usaba `allProjects` directo, capturado en
     el momento en que se armó el efecto -- normalmente ANTES de que
     terminara de cargar la lista real desde Supabase. Un proyecto creado
     desde el panel admin (como "Proyecto Ejemplo") vive solo en Supabase,
     no en la lista inicial hardcodeada (INITIAL_PROJECTS) -- así que al
     entrar directo a su URL, o incluso al hacer clic desde el portal (el
     clic deja bien elegido el proyecto correcto, pero el evento
     "hashchange" que se dispara justo después, con la lista vieja
     todavía en su clausura, lo pisaba) el router no lo encontraba y caía
     silenciosamente al proyecto de respaldo ("residencial-aurora"), mostrando
     ESE contenido en la URL del proyecto nuevo. Con esta referencia,
     `allProjectsRef.current` siempre tiene la lista más reciente, sin
     tener que rearmar el listener cada vez que la lista cambia. */
  const allProjectsRef = useRef(allProjects);
  useEffect(() => { allProjectsRef.current = allProjects; }, [allProjects]);
  
  // Real-time toast alerts
  const [activeNotification, setActiveNotification] = useState<{ title: string; desc: string; type: 'success' | 'info' | 'alert' | 'error' } | null>(null);

  // Initialize browser hash router listening
  useEffect(() => {
    const handleHashRouting = () => {
      const hash = window.location.hash || '#portal';
      
      if (hash === '#portal') {
        setCurrentScreen('portal');
      } else if (hash.startsWith('#proyecto/')) {
        const slug = hash.split('/')[1];
        const match = allProjectsRef.current.find(p => p.id === slug || p.platform.slug === slug);
        if (match) {
          setSelectedProjectId(match.id);
          setCurrentScreen('project');
        } else {
          /* v252 -- Si todavía no cargó la lista real de Supabase (o el
             slug de verdad no existe), NO forzamos "residencial-aurora" a
             ciegas -- eso mostraba un proyecto random con la URL de otro,
             muy confuso. Dejamos el slug pedido guardado como
             selectedProjectId: si la lista carga después y el proyecto
             sí existe, activeProjectObj lo va a encontrar solo; si de
             verdad no existe, activeProjectObj cae a allProjects[0] como
             respaldo (ver más abajo), pero al menos no aparenta ser el
             proyecto correcto bajo una URL que no es la suya. */
          setSelectedProjectId(slug);
          setCurrentScreen('project');
        }
      } else if (hash === '#admin') {
        // Guard check security — si todavía no confirmamos si hay sesión
        // guardada, esperamos (evita un parpadeo a "no autorizado" que se
        // corrige solo un instante después, apenas la sesión real carga).
        if (!sessionChecked) return;
        if (currentUser && [Role.SUPER_ADMIN, Role.DEV_TECH, Role.DEV_OPS, Role.DEVELOPER].includes(currentUser.role)) {
          setCurrentScreen('admin');
        } else {
          setCurrentScreen('unauthorized');
        }
      } else if (hash === '#quienes-somos' || hash.includes('quienes')) {
        setCurrentScreen('about');
      } else if (hash === '#sumate' || hash.includes('sumate')) {
        setCurrentScreen('sumate');
      } else if (hash === '#brokers' || hash.includes('brokers')) {
        setCurrentScreen('brokers');
      } else if (hash === '#login') {
        setCurrentScreen('login');
      } else if (hash === '#unauthorized') {
        setCurrentScreen('unauthorized');
      }
    };

    window.addEventListener('hashchange', handleHashRouting);
    // Initial trigger
    handleHashRouting();

    return () => window.removeEventListener('hashchange', handleHashRouting);
  }, [currentUser, sessionChecked]);

  // Handle Route redirection programmatically updating window hash
  const navigateTo = (hash: string) => {
    window.location.hash = hash;
  };

  const canAccessAdmin = currentUser && [Role.SUPER_ADMIN, 'dev_tech', 'dev_ops', 'SUPER_ADMIN'].includes(currentUser.role);

  const handleLoginSuccess = (user: UserAccount) => {
    setCurrentUser(user);
    setLoggerUser(user.id);
    logEvent('auth.login_success', { role: user.role });
    showNotice(
      'Sesión Iniciada',
      `Has ingresado al sistema como ${user.name} [${ROLE_LABELS[user.role]}].`,
      'success'
    );
    // Redirect depending on access
    if ([Role.SUPER_ADMIN, Role.DEV_TECH, Role.DEV_OPS, Role.DEVELOPER].includes(user.role)) {
      navigateTo('#admin');
    } else {
      navigateTo('#portal');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setLoggerUser(null);
    showNotice(
      'Sesión Finalizada',
      'Has cerrado la sesión. Volviendo a modo de visitante público.',
      'info'
    );
    navigateTo('#portal');
  };

  // Toast feedback launcher helper
  const showNotice = (title: string, desc: string, type: 'success' | 'info' | 'alert' | 'error' = 'success') => {
    setActiveNotification({ title, desc, type });
    setTimeout(() => {
      setActiveNotification(null);
    }, 4500);
  };

  // Lead contact simulation callback
  const handleLeadSubmit = async (
    first: string,
    last: string,
    email: string,
    phone: string,
    unitId?: string,
    msg?: string
  ) => {
    const proj = activeProjectObj;
    const result = await submitLead({
      projectId: proj?.id || 'unknown',
      projectName: proj?.name || '',
      unitId,
      nombre: first,
      apellido: last,
      email,
      telefono: phone,
      interes: msg,
      brokers: (proj as any)?.brokers,
    });
    if (result.ok) {
      showNotice(
        '✓ Cotización enviada',
        `Gracias, ${first}. Un asesor te contactará pronto por ${unitId ? `la unidad ${unitId}` : proj?.name}.`,
        'success'
      );
    } else {
      showNotice(
        'No se pudo enviar',
        'Hubo un problema guardando tu solicitud. Intenta de nuevo o escríbenos por WhatsApp.',
        'error'
      );
    }
  };

  // Find active project settings
  const activeProjectObj = allProjects.find(p => p.id === selectedProjectId || p.platform?.slug === selectedProjectId) || allProjects[0];

  /* Todos los proyectos (360° o galería) entran primero por la ficha
     tipo "feed" de gallery-template. Desde ahí, si el proyecto tiene
     un tour 360° real, aparece el botón para entrar a él. */
  const buildEntryUrl = (project: any) =>
    `/gallery-template/index.html?projectId=${encodeURIComponent(project.id)}&from=portal${currentUser ? '&authed=1' : ''}`;

  /* Antes de abrir la ficha, aseguramos que el proyecto exista como fila
     real en Supabase — así proyectos viejos (hardcodeados) o creados
     mientras las políticas RLS fallaban silenciosamente, quedan
     sincronizados solos la próxima vez que alguien los abre. */
  /* Antes de abrir la ficha, si hay un admin logueado, aseguramos que el
     proyecto exista como fila real en Supabase — así proyectos viejos
     (hardcodeados) o creados mientras las políticas RLS fallaban en
     silencio, quedan sincronizados solos la próxima vez que un admin
     los abre. Un visitante anónimo del portal NUNCA debe intentar
     escribir en Supabase — solo lee la ficha, que ya es pública. */
  const openProjectEntry = async (project: any) => {
    /* Demo: la ficha se abre directo en React (sin plantilla estatica ni backend). */
    setGalleryProject(project);
    setCurrentScreen('gallery');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 antialiased font-sans">

      {showIntro && <IntroSplash onDone={() => setShowIntro(false)} />}
      <CookieConsent />

      {/* RENDER CURRENT VIEW */}
      {currentScreen === 'portal' && !supabaseLoaded && (
        <div style={{position:'fixed',inset:0,background:'#080A0D',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:'16px',zIndex:9999}}>
          <div style={{width:'48px',height:'48px',border:'3px solid rgba(196,150,58,0.2)',borderTop:'3px solid #C4963A',borderRadius:'50%',animation:'spin 0.8s linear infinite'}} />
          <span style={{color:'#C4963A',fontFamily:'monospace',fontSize:'13px',letterSpacing:'0.1em'}}>CARGANDO PROYECTOS...</span>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      )}
      {window.location.hash === '#admin' && !sessionChecked && (
        <div style={{position:'fixed',inset:0,background:'#080A0D',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:'16px',zIndex:9999}}>
          <div style={{width:'48px',height:'48px',border:'3px solid rgba(196,150,58,0.2)',borderTop:'3px solid #C4963A',borderRadius:'50%',animation:'spin 0.8s linear infinite'}} />
          <span style={{color:'#C4963A',fontFamily:'monospace',fontSize:'13px',letterSpacing:'0.1em'}}>VERIFICANDO SESIÓN...</span>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      )}
      {currentScreen === 'portal' && (
        <PortalView
          currentUser={currentUser}
          onViewProject={(slug) => {
            const match = allProjects.find(p => p.id === slug || p.platform.slug === slug);
            /* v253 -- FIX: acá se decidía a qué ficha mandar al visitante
               según si el proyecto tenía o no un tour 360° cargado --
               CON tour, abría la ficha completa (gallery-template: fotos,
               descripción, "Qué hay cerca", preguntas frecuentes, botón
               de tour); SIN tour, mandaba a un componente de respaldo
               (GalleryProjectView.tsx) mucho más pobre, pensado solo como
               fallback de emergencia -- sin descripción, sin FAQ, sin
               mapa. Un proyecto nuevo creado en modo "galería" (sin tour
               360°, como Proyecto Ejemplo) caía siempre en ese fallback
               pelado, aunque gallery-template ya sabe mostrarse bien SIN
               tour (el botón "Ver tour 360°" ya viene oculto si no hay
               uno). Ahora todos los proyectos entran por la misma ficha
               completa, tengan o no tour -- igual que ya decía el
               comentario original de más abajo, que describía esto como
               la intención, pero el código no lo hacía. */
            if (match) openProjectEntry(match);
          }}
          projects={allProjects.filter(p => portalVisibility[p.id] !== false && !(p.platform as any)?.unlisted)}
          onGoToAdmin={() => navigateTo('#admin')}
          onLogout={handleLogout}
          onGoToLogin={() => navigateTo('#login')}
        />
      )}

      {currentScreen === 'gallery' && galleryProject && (
        /* key=project.id -- sin esto, al pasar de un proyecto a otro (p.ej.
           Residencial Aurora -> Proyecto Ejemplo) React reutiliza la misma
           instancia del componente en vez de recrearla, así que el estado
           inicial de leadForm (el mensaje "Hola, quiero más info sobre
           ${project.name}") se calcula UNA sola vez y queda pegado al
           primer proyecto que se cargó -- el visitante veía el nombre de
           otro proyecto en el mensaje del formulario. */
        <GalleryProjectView
          key={galleryProject.id}
          project={galleryProject}
          onBackToPortal={() => { setGalleryProject(null); navigateTo('#portal'); }}
        />
      )}

      {currentScreen === 'project' && (
        /* Antes esto elegía entre dos diseños distintos según una bandera
           (imageMode==='gallery'): el bueno (GalleryProjectView, el que
           se ve en el portal normal) o uno viejo/oscuro (ProjectView) que
           quedó de una etapa anterior del proyecto y ya no se usa para
           nada real. La bandera se podía quedar sin marcar por error en
           un proyecto nuevo y mostrar el diseño viejo sin querer -- por
           eso ahora TODOS los proyectos usan siempre GalleryProjectView,
           sin depender de ninguna bandera. */
        <GalleryProjectView
          key={activeProjectObj.id}
          project={activeProjectObj}
          onBackToPortal={() => navigateTo('#portal')}
        />
      )}

      {currentScreen === 'admin' && currentUser && (
        <Suspense fallback={
          <div style={{display:'flex',alignItems:'center',justifyContent:'center',minHeight:'100vh',fontFamily:'sans-serif',color:'#8C8371'}}>
            Cargando panel admin…
          </div>
        }>
          <AdminView
          currentUser={currentUser}
          onLogout={handleLogout}
          onBackToPortal={() => navigateTo('#portal')}
          portalVisibility={portalVisibility}
          initialProjects={allProjects}
          onTogglePortalVisibility={(id: string) => setPortalVisibility(prev => ({ ...prev, [id]: prev[id] === false ? true : false }))}
          onDeleteProject={(id: string) => setAllProjects(prev => prev.filter(p => p.id !== id))}
          onProjectCreated={(p: any) => {
            setAllProjects(prev => [...prev, p]);
            /* v253 -- antes solo se abría la vista previa apenas creado si
               el proyecto tenía tour 360° -- un proyecto en modo galería
               se creaba y no pasaba nada, sin forma de verlo de
               inmediato. Ahora se previsualiza siempre. */
            setTimeout(() => { openProjectEntry(p); }, 400);
          }}
          onViewProject={(slug) => {
            const match = allProjects.find(p => p.id === slug || p.platform.slug === slug);
            /* v253 -- mismo fix que en PortalView más arriba: siempre a la
               ficha completa (gallery-template), tenga o no tour 360°. */
            if (match) openProjectEntry(match);
          }}
          />
        </Suspense>
      )}


      {currentScreen === 'about' && (
        <AboutView
          currentUser={currentUser}
          onGoToPortal={() => navigateTo('#portal')}
          onGoToAdmin={() => navigateTo('#admin')}
          canAccessAdmin={canAccessAdmin}
        />
      )}

      {currentScreen === 'sumate' && (
        <SumateView
          currentUser={currentUser}
          onGoToPortal={() => navigateTo('#portal')}
          onGoToAdmin={() => navigateTo('#admin')}
          canAccessAdmin={canAccessAdmin}
        />
      )}

      {currentScreen === 'brokers' && (
        <BrokersView
          currentUser={currentUser}
          onGoToPortal={() => navigateTo('#portal')}
          onGoToAdmin={() => navigateTo('#admin')}
          canAccessAdmin={canAccessAdmin}
        />
      )}

      {currentScreen === 'login' && (
        <AuthView
          onLoginSuccess={handleLoginSuccess}
          onBrowsePublic={() => navigateTo('#portal')}
          allProjects={allProjects}
        />
      )}

      {currentScreen === 'unauthorized' && (
        <UnauthorizedView
          currentRole={currentUser?.role}
          requiredPermissions={['view_platform_config', 'edit_tours', 'calibrate']}
          onBackToPortal={() => navigateTo('#portal')}
          onLogout={handleLogout}
        />
      )}

      {/* FLOAT NOTIFICATION ALERT overlay toast */}
      {activeNotification && (
        <div 
          id="global-toast-notification"
          className="fixed bottom-6 left-6 z-50 max-w-sm bg-white border border-slate-100 rounded-3xl p-5 shadow-xl shadow-slate-200/50 flex gap-3 items-start animate-slide-up"
        >
          <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600 shrink-0 mt-0.5">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <h5 className="text-xs font-bold text-slate-800 font-mono uppercase tracking-wider">{activeNotification.title}</h5>
            <p className="text-[11px] text-slate-500 leading-relaxed mt-1 font-mono">{activeNotification.desc}</p>
          </div>
          <button 
            onClick={() => setActiveNotification(null)}
            className="text-xs text-slate-400 hover:text-slate-700 transition font-mono shrink-0 px-1"
          >
            ✕
          </button>
        </div>
      )}




      {/* TOUR EMBED FULLSCREEN */}
      {embedTourUrl && (
        <div style={{position:'fixed',inset:0,zIndex:9999,background:'#FBF9F4',display:'flex',flexDirection:'column'}}>
          {/* Barra superior — no se superpone con el nav del tour */}
          <div style={{display:'flex',alignItems:'center',gap:'12px',padding:'10px 20px',background:'#FBF9F4',borderBottom:'1px solid #E7E0D2',zIndex:10000,flexShrink:0}}>
            <button
              onClick={() => setEmbedTourUrl(null)}
              style={{display:'flex',alignItems:'center',gap:'6px',color:'#FBF9F4',background:'#2B2620',border:'none',borderRadius:'2px',padding:'9px 16px',cursor:'pointer',fontSize:'11px',fontWeight:700,letterSpacing:'.08em',textTransform:'uppercase'}}
            >← Volver al portal</button>
            <span style={{color:'#8C8371',fontSize:'12px',fontFamily:'Inter, sans-serif',fontWeight:500}}>{embedTourName}</span>
          </div>
          <iframe
            src={embedTourUrl}
            style={{flex:1,width:'100%',border:'none'}}
            title="Tour Virtual 360°"
            allow="fullscreen"
          />
        </div>
      )}
    </div>
  );
}
