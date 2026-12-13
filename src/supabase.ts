/**
 * Version DEMO sin backend.
 * El proyecto original usa Supabase (base de datos, login, archivos). Aqui TODO eso esta
 * reemplazado por funciones locales que no se conectan a ningun servicio: no hay URLs,
 * claves ni credenciales. Los datos salen de src/mockData.ts (ficticios).
 */
export const COOKIE_MODE = false;
export const sbFetch: typeof fetch = () => Promise.reject(new Error('Demo: sin backend'));
export const supabase: any = null;

const NO_BACKEND = 'Demo sin backend: esta accion esta desactivada.';

export async function uploadFile(_folder: string, _file: File): Promise<string | null> { return null; }
export async function uploadFiles(_folder: string, _files: File[]): Promise<string[]> { return []; }
export async function saveProject(_project: any): Promise<boolean> { return true; }
export async function saveErpCredentials(_id: string, _creds: any): Promise<boolean> { return true; }
export async function loadProjects(): Promise<any[]> { return []; }
export async function deleteProjectFromDB(_id: string): Promise<boolean> { return true; }
export async function saveCalibration(_id: string, _data: any): Promise<boolean> { return true; }
export async function loadCalibration(_id: string, _scene: string): Promise<any | null> { return null; }
export async function loadLeads(): Promise<any[]> { return []; }
export async function updateLeadBroker(_id: string, _broker: string): Promise<boolean> { return true; }
export async function updateLeadStatus(_id: string, _estado: string): Promise<boolean> { return true; }

export async function signIn(_email: string, _password: string) { return { user: null, error: NO_BACKEND }; }
export async function signUp(_email: string, _password: string, _name: string) { return { user: null, error: NO_BACKEND }; }
export async function requestPasswordReset(_email: string) { return { error: NO_BACKEND }; }
export async function updatePassword(_newPassword: string) { return { error: NO_BACKEND }; }
export async function signInWithGoogle(): Promise<{ error: string | null }> { return { error: NO_BACKEND }; }
export async function signOut() { return; }
export async function getCurrentSession(): Promise<any | null> { return null; }
export async function onAuthStateChange(_cb: (user: any) => void): Promise<any> { return { unsubscribe() {} }; }

export async function listUsersReal() { return []; }
export async function inviteUserReal(_e: string, _n: string, _r: string) { return { error: NO_BACKEND }; }
export async function updateUserRoleReal(_id: string, _role: string) { return { error: NO_BACKEND }; }
export async function deactivateUserReal(_id: string) { return { error: NO_BACKEND }; }
export async function reactivateUserReal(_id: string) { return { error: NO_BACKEND }; }

/** Demo: el formulario "Contactar" funciona visualmente pero no envia nada a ningun lado. */
export async function submitLead(_params: any): Promise<{ ok: boolean; error?: string }> {
  await new Promise((r) => setTimeout(r, 400));
  return { ok: true };
}
export async function fetchLiveUnits(_projectId: string): Promise<{ units: any[]; error?: string }> {
  return { units: [] };
}
