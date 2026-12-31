import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ClipboardPlusIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AlertasClinicos } from '@/features/pacientes/AlertasClinicos'
import { consultaAnamnese } from '@/features/pacientes/api'
import { Odontograma } from '@/features/odontograma/Odontograma'
import { LinhaDoTempo } from './LinhaDoTempo'
import { PlanoDeTratamento } from './PlanoDeTratamento'

interface Props {
  pacienteId: string
  idade: number
  ativo: boolean
}

export function ProntuarioDoPaciente({ pacienteId, idade, ativo }: Props) {
  const anamnese = useQuery(consultaAnamnese(pacienteId))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Alertas sempre visíveis antes de qualquer procedimento */}
        <div>
          {anamnese.data === null && (
            <p className="text-sm font-medium text-atencao">
              Anamnese não registrada: confira o histórico de saúde.
            </p>
          )}
          {anamnese.isError && (
            <p role="alert" className="text-sm text-destructive">
              Não foi possível carregar os alertas clínicos. Recarregue a página antes de atender.
            </p>
          )}
          {anamnese.data && <AlertasClinicos anamnese={anamnese.data.dados} />}
        </div>
        {ativo && (
          <Button asChild>
            <Link to="/pacientes/$pacienteId/atendimento" params={{ pacienteId }}>
              <ClipboardPlusIcon />
              Registrar atendimento
            </Link>
          </Button>
        )}
      </div>
      <Odontograma pacienteId={pacienteId} idade={idade} editavel={ativo} />
      <div className="grid items-start gap-6 lg:grid-cols-[23rem_1fr]">
        <PlanoDeTratamento pacienteId={pacienteId} editavel={ativo} />
        <LinhaDoTempo pacienteId={pacienteId} />
      </div>
    </div>
  )
}
