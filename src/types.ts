/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum Role {
  SUPER_ADMIN = 'super_admin',
  DEV_TECH = 'dev_tech',
  DEV_OPS = 'dev_ops',
  DEVELOPER = 'developer',
  INVESTOR = 'investor',
  BUYER = 'buyer',
  BROKER = 'broker',
}

export type Permission = 
  | '*'
  | 'view_all_projects'
  | 'edit_tours'
  | 'calibrate'
  | 'upload_media'
  | 'view_platform_config'
  | 'edit_domains'
  | 'manage_integrations'
  | 'view_own_projects'
  | 'edit_own_project'
  | 'view_own_stats'
  | 'manage_own_users'
  | 'view_financial_data'
  | 'download_reports'
  | 'view_public'
  | 'contact'
  | 'schedule_visit'
  | 'download_brochure'
  | 'view_availability'
  | 'lead_capture'
  | 'share_project';

export const ROLE_LABELS: Record<Role, string> = {
  [Role.SUPER_ADMIN]: 'Super Admin',
  [Role.DEV_TECH]: 'Dev Tech (3D Visuals)',
  [Role.DEV_OPS]: 'DevOps (SaaS)',
  [Role.DEVELOPER]: 'Developer Company',
  [Role.INVESTOR]: 'Investor',
  [Role.BUYER]: 'Buyer',
  [Role.BROKER]: 'Broker',
};

export const ROLE_COLORS: Record<Role, string> = {
  [Role.SUPER_ADMIN]: '#8B5CF6', // Purple
  [Role.DEV_TECH]: '#3B82F6',   // Blue
  [Role.DEV_OPS]: '#06B6D4',    // Cyan
  [Role.DEVELOPER]: '#F59E0B',  // Amber
  [Role.INVESTOR]: '#10B981',   // Emerald
  [Role.BUYER]: '#EC4899',      // Pink
  [Role.BROKER]: '#F97316',     // Orange
};

export const PERMISSIONS_MAP: Record<Role, Permission[]> = {
  [Role.SUPER_ADMIN]: ['*'],
  [Role.DEV_TECH]: ['view_all_projects', 'edit_tours', 'calibrate', 'upload_media'],
  [Role.DEV_OPS]: ['view_platform_config', 'edit_domains', 'manage_integrations'],
  [Role.DEVELOPER]: ['view_own_projects', 'edit_own_project', 'view_own_stats', 'manage_own_users'],
  [Role.INVESTOR]: ['view_own_projects', 'view_financial_data', 'download_reports'],
  [Role.BUYER]: ['view_public', 'contact', 'schedule_visit', 'download_brochure'],
  [Role.BROKER]: ['view_public', 'view_availability', 'lead_capture', 'share_project'],
};

// ── PROJECT & ASSET INTERFACES ──────────────────────────────────

export type AssetType = 
  | 'BROCHURE' 
  | 'RENDER' 
  | 'VIDEO' 
  | 'TECHNICAL' 
  | 'FLOOR_PLAN' 
  | 'PROGRESS' 
  | 'LEGAL' 
  | 'PRESENTATION';

export interface ProjectAsset {
  id: string;
  type: AssetType;
  label: string;
  url: string;
  thumb?: string;
  public: boolean;
  roles?: string[]; // e.g. ['broker', 'investor']
  featured: boolean;
  requiresContact: boolean;
  downloadCount: number;
}

export interface CustomPOI {
  id: string;
  label: string;
  category: 'shopping' | 'health' | 'school' | 'park' | 'restaurant' | 'transport';
  icon: string;
  lat: number;
  lng: number;
  distanceText: string;
  walkMinutes: number;
  driveMinutes: number;
  highlight: boolean;
  description?: string;
  cardPosition?: { pitch: number; yaw: number };
}

export interface POICategoryConfig {
  tipo: string;
  etiqueta: string;
  icono: string;
  activo: boolean;
}

export interface MapConfig {
  lat: number;
  lng: number;
  zoom: number;
  categoriasPOI: POICategoryConfig[];
}

export interface Scene360 {
  id: string;
  title: string;
  imageUrl: string;
  isInitial?: boolean;
  yaw?: number;
  pitch?: number;
  hotspots?: Hotspot360[];
}

export interface Hotspot360 {
  id: string;
  type: 'navigation' | 'info';
  pitch: number;
  yaw: number;
  text: string;
  targetSceneId?: string; // For navigation
  infoText?: string;     // For info
}

export interface UnitDepto {
  id: string;
  number: string;
  level: number;
  beds: number;
  baths: number;
  areaSqm: number;
  price: number; // in UF
  status: 'available' | 'reserved' | 'sold';
  // SVG overlay points (homography coordinates)
  points: [number, number][]; // Polygon corners in facade coordinates [x, y]
  // Tipología tal como la manda el CRM (ya mapeada por fieldMap.tipo en
  // crm-units) -- se usa para buscar la ficha de planta/fotos que el admin
  // cargó en el wizard (project.unitTypes[tipo]). Genérico: funciona para
  // cualquier proyecto, siempre que el texto que el admin escribió en
  // "Tipologías" calce con lo que el CRM manda en ese campo.
  tipo?: string;
}

export interface CRMIntegrationConfig {
  enabled: boolean;
  provider: 'hubspot' | 'salesforce' | 'pipedrive' | 'custom';
  webhookUrl: string;
  apiKey?: string;
  events: string[];
}

export interface ERPIntegrationConfig {
  enabled: boolean;
  provider: 'sap' | 'oracle' | 'generic' | 'none' | 'custom';
  authType?: 'oauth_password' | 'oauth_client_credentials' | 'apikey' | 'basic' | 'none';
  baseUrl: string;
  unitsEndpoint?: string;
  tokenUrl?: string;
  clientId?: string;
  clientSecret?: string;
  username?: string;
  password?: string;
  apiKey?: string;
  projectId: string;
  /* Cómo se llama cada dato en la respuesta de ESTE proveedor. Con esto,
     el mismo loadDeptos() genérico sirve para cualquier CRM sin escribir
     un adapter nuevo — solo cambia el mapeo de nombres de campo. */
  fieldMap?: {
    id: string; piso: string; tipo: string; sup: string;
    precio: string; estado: string; orient: string;
  };
  endpoints?: {
    units: string;
    prices: string;
    availability: string;
    reservation: string;
    quote: string;
  };
  refreshMs: number;
  erpExtra?: {
    tokenUrl: string;
    propUrl: string;
    grant_type: string;
    client_id: string;
    client_secret?: string;
    username: string;
    password?: string;
  };
}

export interface PlatformConfig {
  id: string;
  name: string;
  developer: {
    name: string;
    logo: string;
    website: string;
  };
  location: {
    city: string;
    region: string;
    country: string;
    address?: string;
  };
  coords: {
    lat: number;
    lng: number;
  };
  price: {
    from: number;
    unit: 'UF' | 'USD' | 'CLP';
    currency: string;
  };
  priceNote: string;
  stats: {
    units: number;
    minSqm: number;
    maxSqm: number;
    year: string;
  };
  status: 'presale' | 'on_sale' | 'sold_out' | 'delivered';
  /* Tipos de ambientes y comodidades del proyecto — usado en el filtro
     "Más filtros" del portal (checkboxes). Opcional: si un proyecto no
     lo tiene definido, simplemente no calza con esos filtros específicos. */
  amenities?: string[];
  gallery?: string[];
  platform: {
    slug: string;
    customDomain: string;
    showInPortal: boolean;
    accessLevel: 'public' | 'restricted' | 'private';
    publishedAt: string;
    tourUrl?: string;
    imageMode?: 'gallery' | '360';
  };
  communication: {
    whatsapp: string;
    phone: string;
    email: string;
    instagram: string;
    facebook: string;
    youtube: string;
    calendarUrl: string;
    officeHours: string;
    officeAddress: string;
    primaryCTA: {
      label: string;
      type: 'calendar' | 'whatsapp' | 'form' | 'phone';
      url: string;
    };
  };
  assets: ProjectAsset[];
  customPOI: CustomPOI[];
  mapConfig: MapConfig;
  scenes: Scene360[];
  deptos: UnitDepto[];
  crmIntegration: CRMIntegrationConfig;
  erpIntegration: ERPIntegrationConfig;
  API_REFRESH_MS: number;
  CALIBRATION_MODE: boolean;
  // Fichas por tipo de depto (planta, fotos, balcón 360°) cargadas en el
  // wizard -- clave = el mismo texto de tipología que manda el CRM
  // (erpIntegration.fieldMap.tipo). Opcional: un proyecto sin esto
  // simplemente no muestra el botón "Ver planta".
  unitTypes?: Record<string, { floorplanUrl: string; photos: string[]; balconyPanorama: string }>;
}

export interface UserAccount {
  id?: string;
  email: string;
  name: string;
  role: Role;
  assignedProjectIds: string[]; // projects that the user has authorization for
  avatarUrl?: string;
}

export interface LeadContact {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  projectId: string;
  unitId?: string;
  message: string;
  status: 'new' | 'contacted' | 'negotiation' | 'won' | 'lost';
  timestamp: string;
}
