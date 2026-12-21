'use client'

// ============================================================================
// Respuestas de los cuestionarios del equipo (admin: todos; líder: su equipo,
// lo filtra el servidor). Cada intento queda guardado: cuándo, cuánto tardó,
// cuántas bien y qué eligió en cada pregunta.
// ============================================================================

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { api, ErrorApi } from '../../lib/academia/api'
import { RUTAS, fechaHora, reloj } from '../../lib/academia/formato'
import type { DetalleIntento, ResultadoEquipo } from '../../lib/academia/tipos'
import estilos from './academia.module.css'

export default function ResultadosCuestionarios() {
  const [resultados, setResultados] = useState<ResultadoEquipo[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [persona, setPersona] = useState('todas')
  const [cuestionario, setCuestionario] = useState('todos')
  const [detalle, setDetalle] = useState<DetalleIntento | null>(null)
  const [cargandoDetalle, setCargandoDetalle] = useState<number | null>(null)

  useEffect(() => {
    api
      .resultadosCuestionarios()
      .then((r) => setResultados(r.resultados))
      .catch((e) =>
        setError(
          e instanceof ErrorApi && e.status === 404
            ? 'No tenés acceso a esta página.'
            : e instanceof ErrorApi && e.status === 401
              ? 'Iniciá sesión.'
              : 'No se pudieron cargar los resultados.',
        ),
      )
  }, [])

  const personas = useMemo(
    () => [...new Map((resultados ?? []).map((r) => [r.usuarioId, r.nombre])).entries()].sort((a, b) => a[1].localeCompare(b[1], 'es')),
    [resultados],
  )
  const cuestionarios = useMemo(
    () => [...new Map((resultados ?? []).map((r) => [String(r.cuestionarioId), r.cuestionario])).entries()],
    [resultados],
  )
  const filas = (resultados ?? []).filter(
    (r) => (persona === 'todas' || r.usuarioId === persona) && (cuestionario === 'todos' || String(r.cuestionarioId) === cuestionario),
  )

  async function verDetalle(id: number) {
    setCargandoDetalle(id)
    try {
      setDetalle(await api.intento(id))
    } catch {
      setError('No se pudo abrir ese intento.')
    } finally {
      setCargandoDetalle(null)
    }
  }

  if (error) return <div className={estilos.raiz}><p className={estilos.textoError}>{error}</p></div>
  if (!resultados) return <div className={estilos.raiz}><p className={estilos.tenue}>Cargando…</p></div>

  return (
    <div className={estilos.raiz}>
      <Link href={RUTAS.equipo} className={estilos.volver}>← Tablero del equipo</Link>
      <header className={estilos.encabezado}>
        <h1>Respuestas de cuestionarios</h1>
        <div className={estilos.acciones}>
          <label className={estilos.filtro}>
            Persona{' '}
            <select value={persona} onChange={(e) => setPersona(e.target.value)}>
              <option value="todas">Todas</option>
              {personas.map(([id, nombre]) => (
                <option key={id} value={id}>{nombre}</option>
              ))}
            </select>
          </label>
          <label className={estilos.filtro}>
            Cuestionario{' '}
            <select value={cuestionario} onChange={(e) => setCuestionario(e.target.value)}>
              <option value="todos">Todos</option>
              {cuestionarios.map(([id, nombre]) => (
                <option key={id} value={id}>{nombre}</option>
              ))}
            </select>
          </label>
        </div>
      </header>

      {resultados.length === 0 && <p className={estilos.aviso}>Todavía nadie rindió un cuestionario.</p>}

      {filas.length > 0 && (
        <div className={estilos.tablaScroll}>
          <table className={estilos.tabla}>
            <thead>
              <tr>
                <th>Persona</th>
                <th>Cuestionario</th>
                <th>Resultado</th>
                <th>Tardó</th>
                <th>Entregado</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filas.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.nombre}</strong></td>
                  <td>{r.cuestionario}</td>
                  <td>
                    <span className={r.aprobado ? estilos.marcaBien : estilos.marcaMal}>{r.aprobado ? 'Aprobado' : 'No aprobado'}</span>
                    <span className={estilos.detalle}> · {r.correctas}/{r.total}</span>
                  </td>
                  <td>{r.duracionS != null ? reloj(r.duracionS) : '—'}</td>
                  <td className={estilos.tenue}>{fechaHora(r.enviadoAt)}</td>
                  <td>
                    <button type="button" className={estilos.botonTexto} disabled={cargandoDetalle === r.id} onClick={() => void verDetalle(r.id)}>
                      {cargandoDetalle === r.id ? 'Abriendo…' : 'Ver respuestas'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {detalle && (
        <div className={estilos.modalFondo} role="dialog" aria-modal="true" onClick={() => setDetalle(null)}>
          <div className={estilos.modal} onClick={(e) => e.stopPropagation()}>
            <header className={estilos.encabezado}>
              <div>
                <p className={estilos.kicker}>{detalle.intento.cuestionario}</p>
                <h2>{detalle.intento.nombre ?? detalle.intento.usuarioId}</h2>
                <p className={estilos.tenue}>
                  {detalle.intento.correctas}/{detalle.intento.total} · {detalle.intento.aprobado ? 'Aprobado' : 'No aprobado'} · tardó{' '}
                  {detalle.intento.duracionS != null ? reloj(detalle.intento.duracionS) : '—'} · {fechaHora(detalle.intento.enviadoAt)}
                </p>
              </div>
              <button type="button" className={estilos.botonSecundario} onClick={() => setDetalle(null)}>Cerrar</button>
            </header>
            {detalle.respuestas.map((r, i) => (
              <div key={r.preguntaId} className={estilos.pregunta}>
                <p>
                  {i + 1}. {r.texto} {r.critica && <span className={estilos.etiqueta}>crítica</span>}{' '}
                  {r.bien ? <span className={estilos.marcaBien}>✓</span> : <span className={estilos.marcaMal}>✗</span>}
                </p>
                {r.opciones.map((o) => (
                  <div
                    key={o.letra}
                    className={`${estilos.opcion} ${o.letra === r.elegida ? (r.bien ? estilos.opcionBien : estilos.opcionMal) : o.letra === r.correcta ? estilos.opcionBien : ''}`}
                  >
                    <span>
                      <strong>{o.letra})</strong> {o.texto}
                      {o.letra === r.elegida && <span className={estilos.detalle}> · eligió esta</span>}
                      {o.letra === r.correcta && o.letra !== r.elegida && <span className={estilos.detalle}> · correcta</span>}
                    </span>
                  </div>
                ))}
                {!r.elegida && <p className={estilos.detalle}>La dejó en blanco.</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
