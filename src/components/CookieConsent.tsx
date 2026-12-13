import React, { useState, useEffect } from 'react';

/**
 * v206 -- Banner de consentimiento de cookies + carga diferida de Google
 * Analytics.
 *
 * Por qué existe: Analytics usa cookies para identificar visitantes. Bajo
 * la Ley 19.628/21.719 (y cualquier estándar serio de protección de
 * datos), no se puede empezar a rastrear a alguien ANTES de que la
 * persona lo acepte explícitamente. La forma más común de hacerlo mal es
 * cargar Analytics apenas entra el visitante, y recién después mostrar
 * un aviso de cookies que en la práctica no cambia nada -- el rastreo ya
 * empezó.
 *
 * Acá Analytics NO se carga hasta que la persona apriete "Aceptar". Si
 * aprieta "Rechazar" o no contesta nada, nunca se carga -- el sitio
 * funciona exactamente igual sin esos datos.
 *
 * ── CÓMO ACTIVARLO DE VERDAD ──
 * Reemplaza GA_MEASUREMENT_ID más abajo por tu ID real de Google
 * Analytics 4 (algo como "G-XXXXXXXXXX", lo consigues en
 * analytics.google.com → Admin → Flujos de datos → tu sitio). Mientras
 * diga "G-XXXXXXXXXX" tal cual, el botón "Aceptar" no manda datos a
 * ningún lado -- así no se activa por accidente antes de que tengas tu
 * propio ID real.
 */
const GA_MEASUREMENT_ID = 'G-XXXXXXXXXX'; // demo: analitica desactivada

const CONSENT_KEY = 'la_consent_analytics';

function loadGoogleAnalytics() {
  if (GA_MEASUREMENT_ID === 'G-XXXXXXXXXX') {
    console.warn('[Analytics] Falta configurar el GA_MEASUREMENT_ID real en CookieConsent.tsx -- no se carga nada todavía.');
    return;
  }
  if (document.getElementById('ga-script')) return; // ya cargado, no duplicar

  const script = document.createElement('script');
  script.id = 'ga-script';
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(script);

  (window as any).dataLayer = (window as any).dataLayer || [];
  function gtag(...args: any[]) { (window as any).dataLayer.push(args); }
  (window as any).gtag = gtag;
  gtag('js', new Date());
  /* OJO -- esto faltaba y es probablemente la razón real de que Realtime
     apareciera vacío: desde que Google exige "Consent Mode", gtag.js NO
     manda el hit de verdad a Analytics hasta que recibe una señal
     explícita de consentimiento -- sin ella, en varios navegadores/
     regiones el valor por defecto es "denegado" y la librería carga bien,
     ejecuta bien, pero nunca llega a mandar el ping real (aunque un
     fetch/sendBeacon manual al mismo endpoint sí funcione, porque ese no
     pasa por la lógica de consentimiento de gtag.js). Como este banner ya
     le pregunta a la persona ANTES de llamar a loadGoogleAnalytics(), acá
     es seguro declarar analytics_storage:'granted' -- no estamos
     activando nada de publicidad/ads, eso se deja denegado. */
  gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  /* anonymize_ip ya viene activado por defecto en GA4 -- se deja explícito
     igual, para que quede claro en el código que es una decisión, no un
     olvido. */
  gtag('config', GA_MEASUREMENT_ID, { anonymize_ip: true });
}

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(CONSENT_KEY);
    if (saved === '1') {
      loadGoogleAnalytics(); // ya había aceptado antes -- cargar directo, sin volver a preguntar
    } else if (saved === null) {
      setVisible(true); // nunca contestó -- preguntar
    }
    // saved === '0' → rechazó antes, no hacer nada, no volver a molestar
  }, []);

  const aceptar = () => {
    localStorage.setItem(CONSENT_KEY, '1');
    loadGoogleAnalytics();
    setVisible(false);
  };
  const rechazar = () => {
    localStorage.setItem(CONSENT_KEY, '0');
    setVisible(false);
  };

  if (!visible) {
    /* Link chico y permanente para cambiar de opinión después -- una
       persona tiene derecho a retirar su consentimiento en cualquier
       momento, no solo la primera vez que entra. */
    return (
      <button
        onClick={() => setVisible(true)}
        style={{
          position: 'fixed', bottom: 12, left: 12, zIndex: 9998,
          background: 'rgba(8,10,13,.7)', color: '#8C8371',
          border: '1px solid rgba(255,255,255,.12)', borderRadius: 999,
          padding: '5px 12px', fontSize: 10, fontFamily: 'monospace',
          cursor: 'pointer', letterSpacing: '.04em',
        }}
      >
        🍪 Cookies
      </button>
    );
  }

  return (
    <div
      style={{
        position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 9999,
        background: '#0E1117', borderTop: '1px solid rgba(196,150,58,.3)',
        padding: '16px 20px', display: 'flex', flexWrap: 'wrap',
        alignItems: 'center', justifyContent: 'space-between', gap: 14,
        boxShadow: '0 -8px 24px rgba(0,0,0,.4)',
      }}
    >
      <p style={{ color: '#D8D4C8', fontSize: 13, margin: 0, maxWidth: 620, lineHeight: 1.5 }}>
        Usamos cookies para entender cómo se usa el sitio y mejorarlo. Solo las activamos si nos das tu autorización —
        puedes cambiar de opinión cuando quieras.{' '}
        <a href="/legal/privacidad" style={{ color: '#C4963A', textDecoration: 'underline' }}>Ver Política de Privacidad</a>
      </p>
      <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
        <button
          onClick={rechazar}
          style={{
            background: 'transparent', color: '#A8A4A0', border: '1px solid rgba(255,255,255,.18)',
            borderRadius: 10, padding: '9px 18px', fontSize: 12, fontWeight: 700, cursor: 'pointer',
          }}
        >
          Rechazar
        </button>
        <button
          onClick={aceptar}
          style={{
            background: '#C4963A', color: '#0E1117', border: 'none',
            borderRadius: 10, padding: '9px 18px', fontSize: 12, fontWeight: 700, cursor: 'pointer',
          }}
        >
          Aceptar
        </button>
      </div>
    </div>
  );
}
