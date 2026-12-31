import { TriangleAlertIcon } from 'lucide-react'
import type { AlertaClinico, AnamneseResponse, DadosDaAnamnese } from '@/api/tipos'
import { Badge } from '@/components/ui/badge'

/** Cada alerta e a pergunta da anamnese de onde ele vem. */
const ALERTAS: Record<AlertaClinico, { rotulo: string; campo: keyof DadosDaAnamnese }> = {
  ALERGIA: { rotulo: 'Alergia', campo: 'alergico' },
  ANTICOAGULANTE: { rotulo: 'Anticoagulante', campo: 'usaAnticoagulante' },
  DIABETES: { rotulo: 'Diabetes', campo: 'diabetes' },
  HIPERTENSAO: { rotulo: 'Hipertensão', campo: 'hipertensao' },
  CARDIOPATIA: { rotulo: 'Cardiopatia', campo: 'cardiopatia' },
  COAGULOPATIA: { rotulo: 'Coagulopatia', campo: 'coagulopatia' },
  GESTANTE: { rotulo: 'Gestante', campo: 'gestante' },
  BISFOSFONATOS: { rotulo: 'Bisfosfonatos', campo: 'usaBisfosfonatos' },
  REACAO_ANESTESIA: { rotulo: 'Reação a anestesia', campo: 'reacaoAnestesia' },
}

/**
 * Alertas da anamnese. Pergunta sem resposta não é "não": aparece como pendência, e "Nenhum alerta
 * clínico" só é afirmado quando todas foram respondidas.
 */
export function AlertasClinicos({
  anamnese: { alertas, respostas },
}: {
  anamnese: Pick<AnamneseResponse, 'alertas' | 'respostas'>
}) {
  const semResposta = Object.values(ALERTAS).filter(({ campo }) => respostas[campo] == null)

  return (
    <div className="space-y-2">
      {alertas.length > 0 && (
        <ul aria-label="Alertas clínicos" className="flex flex-wrap gap-2">
          {alertas.map((alerta) => (
            <li key={alerta}>
              <Badge variant="destructive">
                <TriangleAlertIcon data-icon="inline-start" />
                {ALERTAS[alerta].rotulo}
              </Badge>
            </li>
          ))}
        </ul>
      )}
      {semResposta.length > 0 && (
        <p className="text-sm font-medium text-atencao">
          Sem resposta na anamnese, confirme com o paciente:{' '}
          {semResposta.map(({ rotulo }) => rotulo).join(', ')}.
        </p>
      )}
      {alertas.length === 0 && semResposta.length === 0 && (
        <p className="text-sm text-muted-foreground">Nenhum alerta clínico.</p>
      )}
    </div>
  )
}
