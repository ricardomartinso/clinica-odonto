import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { ErroDeCarregamento } from '@/components/ErroDeCarregamento'
import { consultaAnamnese, consultaPaciente, useGravarAnamnese } from '@/features/pacientes/api'
import { AnamneseForm } from '@/features/pacientes/AnamneseForm'
import { NomeDoPaciente } from '@/features/pacientes/NomeDoPaciente'

/** Dados de saúde: só dentistas. O backend também barra (403); aqui evitamos a tela inútil. */
export const Route = createFileRoute('/_app/pacientes/$pacienteId/anamnese')({
  beforeLoad: ({ context, params }) => {
    if (context.usuario.papel !== 'DENTISTA') {
      throw redirect({ to: '/pacientes/$pacienteId', params })
    }
  },
  loader: ({ context, params }) =>
    Promise.all([
      context.queryClient.ensureQueryData(consultaPaciente(params.pacienteId)),
      context.queryClient.ensureQueryData(consultaAnamnese(params.pacienteId)),
    ]),
  errorComponent: ErroDeCarregamento,
  component: PaginaAnamnese,
})

function PaginaAnamnese() {
  const { pacienteId } = Route.useParams()
  const { data: paciente } = useSuspenseQuery(consultaPaciente(pacienteId))
  const { data: anamnese } = useSuspenseQuery(consultaAnamnese(pacienteId))
  const gravar = useGravarAnamnese(pacienteId)
  const navigate = useNavigate()
  const voltar = () => navigate({ to: '/pacientes/$pacienteId', params: { pacienteId } })

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Anamnese</h1>
        <p className="text-muted-foreground">
          <NomeDoPaciente nome={paciente.dados.nome} nomeSocial={paciente.dados.nomeSocial} />
        </p>
      </div>
      <AnamneseForm
        respostas={anamnese?.dados.respostas ?? null}
        versao={anamnese?.etag ?? null}
        aoCancelar={() => void voltar()}
        aoEnviar={async (dados) => {
          await gravar.mutateAsync({ dados, etag: anamnese?.etag ?? null })
          toast.success('Anamnese salva.')
          await voltar()
        }}
      />
    </div>
  )
}
