import { PlusIcon, XIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import type { Achado, DenteNoOdontograma, Face } from '@/api/tipos'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { usePlanejarProcedimentos } from '@/features/prontuario/api'
import { FormularioDeProcedimento } from '@/features/prontuario/FormularioDeProcedimento'
import { MotivoDialog } from '@/features/prontuario/MotivoDialog'
import { formatarData } from '@/lib/formatos'
import { AchadoDialog } from './AchadoDialog'
import { useAnularAchado, usePlanejarTratamento } from './api'
import { listarFaces, marcaDoAchado, nomeDoDente, pedeTratamento, ROTULO_CONDICAO } from './condicoes'
import { ResolverAchadoDialog } from './ResolverAchadoDialog'

type Dialogo =
  { tipo: 'achado' } | { tipo: 'planejar'; achado?: Achado } | { tipo: 'resolver' | 'anular'; achado: Achado }

interface Props {
  pacienteId: string
  dente: number
  situacao: DenteNoOdontograma | undefined
  editavel: boolean
  aoFechar: () => void
}

export function PainelDoDente({ pacienteId, dente, situacao, editavel, aoFechar }: Props) {
  const anular = useAnularAchado(pacienteId)
  const planejar = usePlanejarProcedimentos(pacienteId)
  const tratar = usePlanejarTratamento(pacienteId)
  const [dialogo, setDialogo] = useState<Dialogo | null>(null)
  const fechar = () => setDialogo(null)
  const { achados = [], planejados = [], realizados = [], ausente = false } = situacao ?? {}
  const vazio = achados.length + planejados.length + realizados.length === 0

  return (
    <section aria-label={`Dente ${dente}`} className="relative rounded-lg bg-muted/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3 sm:pr-10">
        <div>
          <h3 className="font-heading text-xl font-semibold">Dente {dente}</h3>
          <p className="text-muted-foreground">{nomeDoDente(dente)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {editavel && (
            <>
              <Button size="sm" onClick={() => setDialogo({ tipo: 'achado' })}>
                <PlusIcon />
                Registrar achado
              </Button>
              <Button size="sm" variant="outline" onClick={() => setDialogo({ tipo: 'planejar' })}>
                Planejar no dente {dente}
              </Button>
            </>
          )}
        </div>
      </div>
      <Button
        size="icon-sm"
        variant="ghost"
        className="absolute top-4 right-3"
        aria-label="Fechar detalhes do dente"
        onClick={aoFechar}
      >
        <XIcon />
      </Button>

      {vazio && <p className="mt-3 text-muted-foreground">Nenhum registro neste dente.</p>}

      <ul aria-label={`Registros do dente ${dente}`} className="mt-3 divide-y divide-border empty:hidden">
        {achados.map((a) => (
          <Registro
            key={a.id}
            marca={marcaDoAchado(a)}
            titulo={ROTULO_CONDICAO[a.condicao]}
            dente={dente}
            faces={a.faces}
            detalhe={[
              `Observado em ${formatarData(a.observadoEm)}`,
              a.tratamentoPlanejadoId && 'tratamento planejado',
              a.observacao,
            ]}
          >
            {editavel && (
              <>
                {pedeTratamento(a.condicao) && !a.tratamentoPlanejadoId && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setDialogo({ tipo: 'planejar', achado: a })}
                    >
                      Planejar tratamento
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setDialogo({ tipo: 'resolver', achado: a })}
                    >
                      Resolvido
                    </Button>
                  </>
                )}
                <Button size="sm" variant="ghost" onClick={() => setDialogo({ tipo: 'anular', achado: a })}>
                  Anular
                </Button>
              </>
            )}
          </Registro>
        ))}
        {planejados.map((p) => (
          <Registro
            key={p.id}
            marca="planejado"
            titulo={p.procedimento.nome}
            dente={dente}
            faces={p.faces}
            detalhe={['A fazer', p.observacao]}
          />
        ))}
        {realizados.map((p) => (
          <Registro
            key={p.id}
            marca="feito"
            titulo={p.procedimento.nome}
            dente={dente}
            faces={p.faces}
            detalhe={[p.realizadoEm && `Feito em ${formatarData(p.realizadoEm)}`, p.observacao]}
          />
        ))}
      </ul>

      {dialogo?.tipo === 'achado' && (
        <AchadoDialog pacienteId={pacienteId} dente={dente} ausente={ausente} aoFechar={fechar} />
      )}
      {dialogo?.tipo === 'resolver' && (
        <ResolverAchadoDialog pacienteId={pacienteId} achado={dialogo.achado} aoFechar={fechar} />
      )}
      {dialogo?.tipo === 'planejar' && (
        <Dialog open onOpenChange={(aberto) => !aberto && fechar()}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {dialogo.achado ? 'Planejar tratamento' : 'Planejar procedimento'} no dente {dente}
              </DialogTitle>
              <DialogDescription>
                {dialogo.achado
                  ? `${ROTULO_CONDICAO[dialogo.achado.condicao]}: sai do odontograma quando o tratamento for realizado.`
                  : 'Entra no plano e pode ser realizado num atendimento.'}
              </DialogDescription>
            </DialogHeader>
            <FormularioDeProcedimento
              rotuloConfirmar="Adicionar ao plano"
              dente={dente}
              facesIniciais={dialogo.achado?.faces}
              semFaces={ausente}
              aoCancelar={fechar}
              aoConfirmar={async (itens) => {
                const dados = itens.map((item) => item.dados)
                if (dialogo.achado) await tratar.mutateAsync({ id: dialogo.achado.id, dados: dados[0]! })
                else await planejar.mutateAsync(dados)
                toast.success('Procedimento adicionado ao plano.')
                fechar()
              }}
            />
          </DialogContent>
        </Dialog>
      )}
      {dialogo?.tipo === 'anular' && (
        <MotivoDialog
          aberto
          aoMudar={(aberto) => !aberto && fechar()}
          titulo="Anular achado?"
          descricao={`${ROTULO_CONDICAO[dialogo.achado.condicao]} no dente ${dente}. Use para erro de registro: sai do odontograma, mas fica guardado com o motivo.`}
          rotuloConfirmar="Anular achado"
          aoConfirmar={async (motivo) => {
            await anular.mutateAsync({ id: dialogo.achado.id, motivo })
            toast.success('Achado anulado.')
          }}
        />
      )}
    </section>
  )
}

const AMOSTRA = {
  achado: 'bg-a-fazer',
  planejado:
    'border border-a-fazer bg-[repeating-linear-gradient(45deg,var(--a-fazer)_0_2px,transparent_2px_4px)]',
  feito: 'bg-feito',
}

export function Amostra({ marca }: { marca: keyof typeof AMOSTRA }) {
  return <span aria-hidden className={`inline-block size-3.5 shrink-0 rounded-[4px] ${AMOSTRA[marca]}`} />
}

function Registro({
  marca,
  titulo,
  dente,
  faces,
  detalhe,
  children,
}: {
  marca: keyof typeof AMOSTRA
  titulo: string
  dente: number
  faces: Face[]
  detalhe: (string | null | false)[]
  children?: React.ReactNode
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5">
      <div className="flex gap-2.5">
        <span className="pt-1">
          <Amostra marca={marca} />
        </span>
        <div>
          <p className="font-medium">
            {titulo}
            {faces.length > 0 && <span className="font-normal"> ({listarFaces(faces, dente)})</span>}
          </p>
          <p className="text-muted-foreground">{detalhe.filter(Boolean).join(', ')}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-1">{children}</div>
    </li>
  )
}
