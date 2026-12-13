# Portal inmobiliario — demo

Demostración pública de un portal de proyectos inmobiliarios: listado con filtros, ficha de proyecto con galería,
mapa con puntos cercanos y formulario de contacto. Hecho con React, Vite y Tailwind.

**Es una versión de muestra.** No tiene backend, base de datos, inicio de sesión real, credenciales ni integraciones
con sistemas externos. Todos los proyectos, nombres, precios y contactos de `src/mockData.ts` son **ficticios**.
El formulario de contacto no envía nada, y las secciones de administración son páginas vacías.

## Ejecutar

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # genera dist/
```

## Estructura

- `src/App.tsx` — navegación entre pantallas.
- `src/components/PortalView.tsx` — listado, filtros y mapa del portal.
- `src/components/GalleryProjectView.tsx` — ficha de un proyecto.
- `src/supabase.ts` — reemplazo local sin red del backend original.
- `src/mockData.ts` — datos de ejemplo.

## Licencia

MIT (ver `LICENSE`). Las fotos de ejemplo vienen de Unsplash y se cargan desde su sitio; respeta sus términos si las reutilizas.
