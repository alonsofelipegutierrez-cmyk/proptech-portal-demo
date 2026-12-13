/**
 * DATOS FICTICIOS de demostracion. Nada de aqui corresponde a proyectos, personas,
 * empresas ni contactos reales.
 */
import { PlatformConfig, Role, UserAccount, LeadContact } from './types';

export const DEMO_USERS: UserAccount[] = [
  { email: 'admin@example.com', name: 'Usuario Demo', role: Role.SUPER_ADMIN, assignedProjectIds: [] },
];

export const MOCK_LEADS_INITIAL: LeadContact[] = [
  { id: 'lead-1', firstName: 'Ana', lastName: 'Ejemplo', email: 'ana@example.com', phone: '+00000000000',
    projectId: 'residencial-aurora', message: 'Consulta de ejemplo.', status: 'new', timestamp: '2026-01-15T12:00:00Z' },
];

export const INITIAL_PROJECTS: PlatformConfig[] = [
  {
    "id": "residencial-aurora",
    "name": "Residencial Aurora",
    "developer": {
      "name": "Inmobiliaria Ejemplo",
      "logo": "https://images.unsplash.com/photo-1516156008625-3a9d6067ffd5?w=80&q=80",
      "website": "https://example.com"
    },
    "location": {
      "city": "Ciudad Ejemplo",
      "region": "Region Norte",
      "country": "Pais Ejemplo",
      "address": "Calle Ficticia 123"
    },
    "coords": {
      "lat": -33.4489,
      "lng": -70.6693
    },
    "price": {
      "from": 95000,
      "unit": "USD",
      "currency": "USD"
    },
    "priceNote": "DESDE · ENTREGA 2027",
    "stats": {
      "units": 120,
      "minSqm": 38,
      "maxSqm": 95,
      "year": "2027"
    },
    "status": "presale",
    "amenities": [
      "Piscina",
      "Gimnasio",
      "Quincho",
      "Sala multiuso",
      "Bicicletero"
    ],
    "description": "Proyecto residencial ficticio de ejemplo para la demostracion del portal. Departamentos de 1 a 3 dormitorios, cerca de parques y transporte.",
    "coverImage": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=1600&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=1600&q=80",
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1600&q=80",
      "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=1600&q=80",
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1600&q=80"
    ],
    "platform": {
      "slug": "residencial-aurora",
      "showInPortal": true,
      "accessLevel": "public",
      "publishedAt": "2026-01-01"
    },
    "communication": {
      "whatsapp": "+00000000000",
      "phone": "+00000000000",
      "email": "contacto@example.com",
      "instagram": "demo",
      "officeHours": "Lun-Vie 9:00-18:00",
      "officeAddress": "Oficina Ficticia 456",
      "primaryCTA": {
        "label": "Agendar visita",
        "type": "calendar",
        "url": "https://example.com/visita"
      }
    },
    "assets": [],
    "customPOI": [],
    "mapConfig": {
      "lat": -33.4489,
      "lng": -70.6693,
      "zoom": 15,
      "categoriasPOI": [
        {
          "tipo": "supermarket",
          "etiqueta": "Supermercados",
          "icono": "",
          "activo": true
        },
        {
          "tipo": "school",
          "etiqueta": "Colegios",
          "icono": "",
          "activo": true
        },
        {
          "tipo": "hospital",
          "etiqueta": "Salud",
          "icono": "",
          "activo": true
        },
        {
          "tipo": "park",
          "etiqueta": "Parques",
          "icono": "",
          "activo": true
        },
        {
          "tipo": "restaurant",
          "etiqueta": "Restaurantes",
          "icono": "",
          "activo": false
        },
        {
          "tipo": "bus_station",
          "etiqueta": "Transporte",
          "icono": "",
          "activo": true
        }
      ]
    },
    "scenes": [],
    "deptos": []
  },
  {
    "id": "torres-del-parque",
    "name": "Torres del Parque",
    "developer": {
      "name": "Inmobiliaria Ejemplo",
      "logo": "https://images.unsplash.com/photo-1516156008625-3a9d6067ffd5?w=80&q=80",
      "website": "https://example.com"
    },
    "location": {
      "city": "Ciudad Ejemplo",
      "region": "Region Centro",
      "country": "Pais Ejemplo",
      "address": "Calle Ficticia 123"
    },
    "coords": {
      "lat": -34.9285,
      "lng": -56.1645
    },
    "price": {
      "from": 140000,
      "unit": "USD",
      "currency": "USD"
    },
    "priceNote": "DESDE · EN CONSTRUCCION",
    "stats": {
      "units": 210,
      "minSqm": 45,
      "maxSqm": 120,
      "year": "2028"
    },
    "status": "construction",
    "amenities": [
      "Terraza panoramica",
      "Coworking",
      "Piscina climatizada",
      "Lavanderia"
    ],
    "description": "Edificio ficticio de gran altura con vistas al parque. Datos inventados solo para mostrar como se ve la plataforma.",
    "coverImage": "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1600&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1600&q=80",
      "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=1600&q=80",
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1600&q=80",
      "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1600&q=80"
    ],
    "platform": {
      "slug": "torres-del-parque",
      "showInPortal": true,
      "accessLevel": "public",
      "publishedAt": "2026-01-01"
    },
    "communication": {
      "whatsapp": "+00000000000",
      "phone": "+00000000000",
      "email": "contacto@example.com",
      "instagram": "demo",
      "officeHours": "Lun-Vie 9:00-18:00",
      "officeAddress": "Oficina Ficticia 456",
      "primaryCTA": {
        "label": "Agendar visita",
        "type": "calendar",
        "url": "https://example.com/visita"
      }
    },
    "assets": [],
    "customPOI": [],
    "mapConfig": {
      "lat": -34.9285,
      "lng": -56.1645,
      "zoom": 15,
      "categoriasPOI": [
        {
          "tipo": "supermarket",
          "etiqueta": "Supermercados",
          "icono": "",
          "activo": true
        },
        {
          "tipo": "school",
          "etiqueta": "Colegios",
          "icono": "",
          "activo": true
        },
        {
          "tipo": "hospital",
          "etiqueta": "Salud",
          "icono": "",
          "activo": true
        },
        {
          "tipo": "park",
          "etiqueta": "Parques",
          "icono": "",
          "activo": true
        },
        {
          "tipo": "restaurant",
          "etiqueta": "Restaurantes",
          "icono": "",
          "activo": false
        },
        {
          "tipo": "bus_station",
          "etiqueta": "Transporte",
          "icono": "",
          "activo": true
        }
      ]
    },
    "scenes": [],
    "deptos": []
  },
  {
    "id": "loteo-los-alerces",
    "name": "Loteo Los Alerces",
    "developer": {
      "name": "Inmobiliaria Ejemplo",
      "logo": "https://images.unsplash.com/photo-1516156008625-3a9d6067ffd5?w=80&q=80",
      "website": "https://example.com"
    },
    "location": {
      "city": "Pueblo Ejemplo",
      "region": "Region Sur",
      "country": "Pais Ejemplo",
      "address": "Calle Ficticia 123"
    },
    "coords": {
      "lat": -41.4693,
      "lng": -72.9424
    },
    "price": {
      "from": 32000,
      "unit": "USD",
      "currency": "USD"
    },
    "priceNote": "DESDE · LOTES DISPONIBLES",
    "stats": {
      "units": 80,
      "minSqm": 500,
      "maxSqm": 1000,
      "year": "2026"
    },
    "status": "delivered",
    "amenities": [
      "Areas verdes",
      "Acceso controlado",
      "Sendero peatonal"
    ],
    "description": "Loteo ficticio de parcelas amplias en entorno natural. Informacion de ejemplo, no corresponde a ningun proyecto real.",
    "coverImage": "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=1600&q=80",
    "gallery": [
      "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=1600&q=80",
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1600&q=80",
      "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1600&q=80",
      "https://images.unsplash.com/photo-1486325212027-8081e485255e?w=1600&q=80"
    ],
    "platform": {
      "slug": "loteo-los-alerces",
      "showInPortal": true,
      "accessLevel": "public",
      "publishedAt": "2026-01-01"
    },
    "communication": {
      "whatsapp": "+00000000000",
      "phone": "+00000000000",
      "email": "contacto@example.com",
      "instagram": "demo",
      "officeHours": "Lun-Vie 9:00-18:00",
      "officeAddress": "Oficina Ficticia 456",
      "primaryCTA": {
        "label": "Agendar visita",
        "type": "calendar",
        "url": "https://example.com/visita"
      }
    },
    "assets": [],
    "customPOI": [],
    "mapConfig": {
      "lat": -41.4693,
      "lng": -72.9424,
      "zoom": 15,
      "categoriasPOI": [
        {
          "tipo": "supermarket",
          "etiqueta": "Supermercados",
          "icono": "",
          "activo": true
        },
        {
          "tipo": "school",
          "etiqueta": "Colegios",
          "icono": "",
          "activo": true
        },
        {
          "tipo": "hospital",
          "etiqueta": "Salud",
          "icono": "",
          "activo": true
        },
        {
          "tipo": "park",
          "etiqueta": "Parques",
          "icono": "",
          "activo": true
        },
        {
          "tipo": "restaurant",
          "etiqueta": "Restaurantes",
          "icono": "",
          "activo": false
        },
        {
          "tipo": "bus_station",
          "etiqueta": "Transporte",
          "icono": "",
          "activo": true
        }
      ]
    },
    "scenes": [],
    "deptos": []
  }
] as any;
