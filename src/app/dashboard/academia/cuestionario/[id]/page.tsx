'use client'

import { useParams } from 'next/navigation'
import AcademiaShell from '@/components/academia/AcademiaShell'
import RendirCuestionario from '@/components/academia/RendirCuestionario'

export default function PaginaCuestionarioDashboard() {
  const params = useParams<{ id: string }>()
  const id = Number(params?.id)

  return (
    <AcademiaShell>
      {!Number.isInteger(id) || id <= 0 ? (
        <p className="text-sm text-rose-400">Cuestionario inválido.</p>
      ) : (
        <RendirCuestionario cuestionarioId={id} />
      )}
    </AcademiaShell>
  )
}
