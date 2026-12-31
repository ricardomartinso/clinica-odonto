import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import { ErroDeCarregamento } from '@/components/ErroDeCarregamento'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { consultaPaciente, useAtualizarPaciente } from '@/features/pacientes/api'
import { paraValores } from '@/features/pacientes/formulario'
import { PacienteForm } from '@/features/pacientes/PacienteForm'

export const Route = createFileRoute('/_app/pacientes/$pacienteId/editar')({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(consultaPaciente(params.pacienteId)),
  errorComponent: ErroDeCarregamento,
  component: EditarPaciente,
})

function EditarPaciente() {
  const { pacienteId } = Route.useParams()
  const { data } = useSuspenseQuery(consultaPaciente(pacienteId))
  const atualizar = useAtualizarPaciente(pacienteId)
  const navigate = useNavigate()
  const voltar = () => navigate({ to: '/pacientes/$pacienteId', params: { pacienteId } })

  // Se outra pessoa inativar durante a edição, o formulário fica: trocá-lo pelo aviso perderia o digitado.
  const [inativoAoAbrir] = useState(!data.dados.ativo)
  if (inativoAoAbrir && !data.dados.ativo) {
    return (
      <Alert className="max-w-xl">
        <AlertDescription>Paciente inativo. Reative o cadastro antes de alterá-lo.</AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-3xl font-semibold">Editar paciente</h1>
      <PacienteForm
        valores={paraValores(data.dados)}
        versao={data.etag}
        rotuloEnviar="Salvar alterações"
        aoCancelar={() => void voltar()}
        aoEnviar={async (dados) => {
          await atualizar.mutateAsync({ dados, etag: data.etag })
          toast.success('Alterações salvas.')
          await voltar()
        }}
      />
    </div>
  )
}
