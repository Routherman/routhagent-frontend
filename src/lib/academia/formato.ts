import type { Clase, Curso, EstadoClase, EstadoPractica, NivelInteres } from './tipos'

/** Dónde viven las páginas. Si las montás en otra ruta, cambiá solo esto. */
export const RUTAS = {
  inicio: '/dashboard/academia',
  clase: (id: number) => `/dashboard/academia/clase/${id}`,
  practicas: '/dashboard/academia/practicas',
  equipo: '/dashboard/academia/equipo',
  corregir: '/dashboard/academia/equipo/practicas',
  cuestionario: (id: number) => `/dashboard/academia/cuestionario/${id}`,
  resultados: '/dashboard/academia/equipo/cuestionarios',
  /**
   * Link al trabajo de una práctica dentro del sistema (su herramienta real).
   * Devolver null si no hay pantalla para verlo.
   */
  trabajo: (ref: string): string | null => {
    const clean = (ref || '').trim()
    if (!clean) return null
    if (clean.toLowerCase().startsWith('ticket:')) {
      return `/dashboard/tickets?ref=${encodeURIComponent(clean)}`
    }
    return `/dashboard/crm?ref=${encodeURIComponent(clean)}`
  },
}

/** 312 → "5:12"; 3725 → "1:02:05". */
export function reloj(segundos: number | null | undefined): string {
  const s = Math.max(0, Math.floor(Number(segundos) || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

/** 1500 → "25 min"; 5400 → "1,5 h". */
export function duracionCorta(segundos: number): string {
  if (segundos < 60) return segundos > 0 ? '< 1 min' : '0 min'
  if (segundos < 3600) return `${Math.round(segundos / 60)} min`
  return `${String(Math.round((segundos / 3600) * 10) / 10).replace('.', ',')} h`
}

export function fechaCorta(v: number | string | null | undefined): string {
  if (v == null) return '—'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('es', { day: '2-digit', month: 'short' })
}

export const TEXTO_ESTADO_CLASE: Record<EstadoClase, string> = {
  no_medible: 'No medible',
  sin_abrir: 'Sin abrir',
  en_curso: 'En curso',
  completa: 'Completa',
  salteada: 'Salteada',
  sin_duracion: 'Mirada (sin duración)',
}

export const TEXTO_ESTADO_PRACTICA: Record<EstadoPractica, string> = {
  pendiente: 'A medias',
  entregado: 'Entregada, a corregir',
  aprobado: 'Aprobada',
  rehacer: 'A rehacer',
}

export const TEXTO_NIVEL: Record<NivelInteres, string> = {
  alto: 'Interés alto',
  medio: 'Interés medio',
  bajo: 'Interés bajo',
  'sin-empezar': 'Sin empezar',
}

/** Fecha y hora cortas: "21 dic 17:40". */
export function fechaHora(v: number | string | null | undefined): string {
  if (v == null) return '—'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return '—'
  return `${d.toLocaleDateString('es', { day: '2-digit', month: 'short' })} ${d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}`
}

/** Las clases en el orden del curso (módulo y clase), con su curso. */
function clasesEnOrden(cursos: Curso[]): Clase[] {
  return cursos.flatMap((c) => c.modulos.flatMap((m) => m.clases))
}

/** La clase que sigue a `claseId` dentro del mismo curso, o null si es la última. */
export function siguienteClase(cursos: Curso[], claseId: number): Clase | null {
  for (const c of cursos) {
    const lista = clasesEnOrden([c])
    const i = lista.findIndex((cl) => cl.id === claseId)
    if (i >= 0) return lista[i + 1] ?? null
  }
  return null
}

/** La clase a la que pertenece un cuestionario, según el catálogo. */
export function claseDeCuestionario(cursos: Curso[], cuestionarioId: number): Clase | null {
  return clasesEnOrden(cursos).find((cl) => cl.cuestionario?.id === cuestionarioId) ?? null
}
