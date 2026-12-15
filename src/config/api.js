const defaultBackend = 'https://allowing-somebody-missouri-continues.trycloudflare.com';
let rawUrl = (process.env.NEXT_PUBLIC_API_URL || defaultBackend).trim().replace(/\/+$/, '');

// Si estamos navegando en localhost, usar http://localhost:8080 directamente para máxima velocidad y evitar depender del túnel
if (typeof window !== 'undefined') {
  const isLocalHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  if (isLocalHost) {
    if (!rawUrl.includes('allowing-somebody-missouri-continues') && !rawUrl.includes('127.0.0.1')) {
      rawUrl = 'http://localhost:8080';
    }
  } else if (rawUrl.includes('localhost') || rawUrl.includes('127.0.0.1')) {
    rawUrl = defaultBackend;
  }
}

// Si la URL apunta a ngrok o a cualquier túnel de trycloudflare que no sea el túnel activo actual, usar defaultBackend
if (rawUrl.includes('ngrok') || (rawUrl.includes('trycloudflare.com') && !rawUrl.includes('allowing-somebody-missouri-continues'))) {
  rawUrl = defaultBackend;
}

export const BASE_URL = rawUrl.endsWith('/api') ? rawUrl.slice(0, -4) : rawUrl;
export const API_URL = rawUrl.endsWith('/api') ? rawUrl : `${rawUrl}/api`;

// ---------------------------------------------------------------------------
// Autenticación: el backend exige el token de sesión de Clerk en cada pedido.
// En vez de tocar cada fetch(), se envuelve window.fetch una sola vez para que
// los pedidos al backend (API_URL / BASE_URL / rutas relativas /api) lleven
// "Authorization: Bearer <token>". Se instala acá porque todo componente que
// llama al backend importa este archivo, así queda activo antes del primer pedido.
// ---------------------------------------------------------------------------
async function obtenerTokenClerk() {
  if (typeof window === 'undefined') return null;
  for (let i = 0; i < 50; i++) {
    const clerk = window.Clerk;
    if (clerk && clerk.loaded) {
      try {
        return clerk.session ? await clerk.session.getToken() : null;
      } catch {
        return null;
      }
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  return null;
}

function esPedidoAlBackend(url) {
  if (!url) return false;
  if (url.startsWith('/api/') || url.startsWith('/empresas/')) return true;
  return url.startsWith(API_URL) || url.startsWith(`${BASE_URL}/`);
}

if (typeof window !== 'undefined' && !window.__crmAuthFetchInstalado) {
  window.__crmAuthFetchInstalado = true;
  const fetchOriginal = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input?.url;
    if (!esPedidoAlBackend(url)) return fetchOriginal(input, init);

    const headers = new Headers(init.headers || (input instanceof Request ? input.headers : undefined));
    if (!headers.has('Authorization')) {
      const token = await obtenerTokenClerk();
      if (token) headers.set('Authorization', `Bearer ${token}`);
    }
    return fetchOriginal(input, { ...init, headers });
  };
}

/** Descarga un archivo del backend con la sesión (window.open no manda el token). */
export async function descargarConSesion(url, nombreArchivo) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Error ${res.status}`);
  const blob = await res.blob();
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(blob);
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 10000);
}
