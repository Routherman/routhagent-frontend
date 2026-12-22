'use client'

// ============================================================================
// Rendir un cuestionario. Al entrar se abre (o se retoma) un intento: desde
// ese momento corre el tiempo. La corrección la hace el servidor; acá solo se
// muestra qué preguntas quedaron bien o mal, sin revelar la respuesta correcta
// (si no, el segundo intento sería copiar).
// ============================================================================

import { useEffect, useRef, useState } from 'react'
import { api, ErrorApi } from '../../lib/academia/api'
import { RUTAS, claseDeCuestionario, reloj, siguienteClase } from '../../lib/academia/formato'
import type { Clase, RespuestaIniciar, ResultadoEnvio } from '../../lib/academia/tipos'
import estilos from './academia.module.css'

export default function RendirCuestionario({ cuestionarioId }: { cuestionarioId: number }) {
  const [datos, setDatos] = useState<RespuestaIniciar | null>(null)
  const [respuestas, setRespuestas] = useState<Record<number, string>>({})
  const [resultado, setResultado] = useState<ResultadoEnvio | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [ahora, setAhora] = useState(() => Date.now())
  const [proxima, setProxima] = useState<Clase | null>(null)
  // StrictMode monta dos veces en desarrollo: una sola apertura por visita.
  const pedido = useRef<number | null>(null)

  function iniciar() {
    setDatos(null)
    setResultado(null)
    setRespuestas({})
    setError(null)
    api
      .iniciarCuestionario(cuestionarioId)
      .then(setDatos)
      .catch((e) => {
        if (e instanceof ErrorApi && e.status === 401) setError('Iniciá sesión para rendir.')
        else if (e instanceof ErrorApi && e.status === 404) setError('Este cuestionario no existe o no está publicado.')
        else setError(e instanceof ErrorApi ? e.message : 'No se pudo abrir el cuestionario.')
      })
  }

  useEffect(() => {
    if (pedido.current === cuestionarioId) return
    pedido.current = cuestionarioId
    iniciar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cuestionarioId])

  // Reloj visible mientras rinde.
  useEffect(() => {
    if (!datos || resultado) return
    const t = setInterval(() => setAhora(Date.now()), 1000)
    return () => clearInterval(t)
  }, [datos, resultado])

  async function enviar() {
    if (!datos) return
    setEnviando(true)
    setError(null)
    try {
      const r = await api.enviarCuestionario(datos.intento.id, respuestas)
      setResultado(r)
      if (r.aprobado) {
        // La próxima lección del curso (si la hay). Si falla, solo no se muestra el botón.
        api
          .cursos()
          .then(({ cursos }) => {
            const clase = claseDeCuestionario(cursos, cuestionarioId)
            setProxima(clase ? siguienteClase(cursos, clase.id) : null)
          })
          .catch(() => setProxima(null))
      }
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : 'No se pudo enviar. Probá de nuevo.')
    } finally {
      setEnviando(false)
    }
  }

  const respondidas = datos ? datos.preguntas.filter((p) => respuestas[p.id]).length : 0
  const faltan = datos ? datos.preguntas.length - respondidas : 0
  const inicioMs = datos?.intento.iniciadoAt ? new Date(datos.intento.iniciadoAt).getTime() : null
  const bienPorPregunta = new Map(resultado?.detalle.map((d) => [d.preguntaId, d.correcta]) ?? [])

  return (
    <div className={estilos.raiz}>
      {/* Navegación completa a propósito: vuelve siempre y el menú se recarga con los tildes al día. */}
      <a href={RUTAS.inicio} className={estilos.volver}>← Academia</a>
      {error && <p className={estilos.textoError}>{error}</p>}
      {!datos && !error && <p className={estilos.tenue}>Abriendo el cuestionario…</p>}
      {datos && (
        <>
          <p className={estilos.kicker}>Cuestionario</p>
          <h1>{datos.cuestionario.nombre}</h1>
          {datos.cuestionario.descripcion && <p className={estilos.tenue}>{datos.cuestionario.descripcion}</p>}

          {resultado ? (
            <div className={resultado.aprobado ? estilos.logro : estilos.devolucion} role="status">
              <div>
                <strong>{resultado.aprobado ? '¡Aprobado!' : 'Todavía no aprobaste'}</strong>{' '}
                {resultado.correctas} de {resultado.total} correctas (se aprueba con {resultado.minimoCorrectas}). Tardaste{' '}
                {reloj(resultado.duracionS)}.
                {!resultado.aprobado && resultado.criticasMal > 0 && (
                  <> Fallaste {resultado.criticasMal === 1 ? '1 pregunta crítica' : `${resultado.criticasMal} preguntas críticas`}: esas hay que tenerlas bien para aprobar.</>
                )}
                <div className={estilos.filaAcciones}>
                  {!resultado.aprobado && (
                    <button type="button" className={estilos.boton} onClick={iniciar}>Volver a intentar</button>
                  )}
                  {resultado.aprobado && proxima && (
                    <a href={RUTAS.clase(proxima.id)} className={estilos.boton}>Pasar a la próxima lección →</a>
                  )}
                  <a href={RUTAS.inicio} className={estilos.botonSecundario}>Volver a la Academia</a>
                </div>
                {resultado.aprobado && <p className={estilos.detalle}>La lección quedó tildada como aprobada.</p>}
              </div>
            </div>
          ) : (
            <p className={estilos.tenue}>
              {datos.preguntas.length} preguntas · se aprueba con {datos.cuestionario.minimoCorrectas}
              {datos.cuestionario.exigirCriticas && ' y todas las críticas bien'}
              {inicioMs && <> · tiempo: {reloj((ahora - inicioMs) / 1000)}</>}
            </p>
          )}

          <section className={estilos.tarjeta}>
            {datos.preguntas.map((p, i) => {
              const elegida = respuestas[p.id]
              const bien = bienPorPregunta.get(p.id)
              return (
                <fieldset key={p.id} className={estilos.pregunta} style={{ border: 0, margin: 0, padding: 0 }} disabled={!!resultado}>
                  <p>
                    {i + 1}. {p.texto}{' '}
                    {resultado && (bien ? <span className={estilos.marcaBien}>✓ Bien</span> : <span className={estilos.marcaMal}>✗ Mal</span>)}
                  </p>
                  {p.opciones.map((o) => (
                    <label
                      key={o.letra}
                      className={`${estilos.opcion} ${elegida === o.letra ? (resultado ? (bien ? estilos.opcionBien : estilos.opcionMal) : estilos.opcionElegida) : ''}`}
                    >
                      <input
                        type="radio"
                        name={`p${p.id}`}
                        value={o.letra}
                        checked={elegida === o.letra}
                        onChange={() => setRespuestas((r) => ({ ...r, [p.id]: o.letra }))}
                      />
                      <span><strong>{o.letra})</strong> {o.texto}</span>
                    </label>
                  ))}
                </fieldset>
              )
            })}
          </section>

          {!resultado && (
            <div className={estilos.filaAcciones}>
              <button type="button" className={estilos.boton} disabled={enviando} onClick={() => void enviar()}>
                {enviando ? 'Enviando…' : 'Enviar respuestas'}
              </button>
              {faltan > 0 && (
                <span className={estilos.tenue}>
                  {faltan === 1 ? 'Falta 1 pregunta' : `Faltan ${faltan} preguntas`} (las que dejes en blanco cuentan como mal)
                </span>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
