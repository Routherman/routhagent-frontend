import AcademiaShell from '@/components/academia/AcademiaShell'
import ResultadosCuestionarios from '@/components/academia/ResultadosCuestionarios'

export const metadata = { title: 'Respuestas de cuestionarios - Academia' }

export default function PaginaResultadosCuestionariosDashboard() {
  return (
    <AcademiaShell>
      <ResultadosCuestionarios />
    </AcademiaShell>
  )
}
