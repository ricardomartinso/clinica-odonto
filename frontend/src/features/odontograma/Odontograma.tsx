import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import type { DenteNoOdontograma } from '@/api/tipos'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { DECIDUOS, PERMANENTES } from '@/features/prontuario/dentes'
import { consultaOdontograma } from './api'
import { type Denticao, denticaoSugerida, descreverDente, paraDesenho } from './condicoes'
import { VistaDasFaces, VistaFrontal } from './DesenhoDoDente'
import { ehSuperior, larguraDo } from './formas'
import { Amostra, PainelDoDente } from './PainelDoDente'

const DENTICOES: { valor: Denticao; rotulo: string }[] = [
  { valor: 'permanente', rotulo: 'Permanente' },
  { valor: 'mista', rotulo: 'Mista' },
  { valor: 'decidua', rotulo: 'Decídua' },
]

interface Props {
  pacienteId: string
  idade: number
  editavel: boolean
}

export function Odontograma({ pacienteId, idade, editavel }: Props) {
  const consulta = useQuery(consultaOdontograma(pacienteId))
  const [selecionado, setSelecionado] = useState<number | null>(null)
  const [escolhida, setEscolhida] = useState<Denticao | null>(null)
  const porDente = useMemo(
    () => new Map((consulta.data?.dentes ?? []).map((d) => [d.dente, d])),
    [consulta.data],
  )
  const denticao = escolhida ?? denticaoSugerida(idade, [...porDente.keys()])

  const linhas = [
    ...(denticao !== 'decidua' ? [PERMANENTES.superior] : []),
    ...(denticao !== 'permanente' ? [DECIDUOS.superior, DECIDUOS.inferior] : []),
    ...(denticao !== 'decidua' ? [PERMANENTES.inferior] : []),
  ]

  const mudarDenticao = (valor: Denticao) => {
    setEscolhida(valor)
    // o dente aberto pode não estar mais visível
    setSelecionado(null)
  }

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>
          <h2>Odontograma</h2>
        </CardTitle>
        <fieldset className="flex rounded-lg bg-muted p-0.5 text-sm">
          <legend className="sr-only">Dentição</legend>
          {DENTICOES.map(({ valor, rotulo }) => (
            <label
              key={valor}
              className="cursor-pointer rounded-md px-2.5 py-1 text-muted-foreground has-checked:bg-card has-checked:font-medium has-checked:text-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring"
            >
              <input
                type="radio"
                name={`denticao-${pacienteId}`}
                className="sr-only"
                checked={denticao === valor}
                onChange={() => mudarDenticao(valor)}
              />
              {rotulo}
            </label>
          ))}
        </fieldset>
      </CardHeader>
      <CardContent className="space-y-4">
        {consulta.isPending && <Skeleton className="h-96 w-full" />}
        {consulta.isError && (
          <p role="alert" className="text-destructive">
            Não foi possível carregar o odontograma. Recarregue a página.
          </p>
        )}
        {consulta.isSuccess && (
          <>
            <div className="overflow-x-auto pb-1">
              <div className="mx-auto max-w-5xl min-w-[56rem] space-y-3">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Direita do paciente</span>
                  <span>Esquerda do paciente</span>
                </div>
                {linhas.map((lados) => (
                  <Arcada
                    key={lados[0]![0]}
                    lados={lados}
                    porDente={porDente}
                    selecionado={selecionado}
                    aoSelecionar={(d) => setSelecionado((atual) => (atual === d ? null : d))}
                  />
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-muted-foreground">
              <span className="flex items-center gap-2">
                <Amostra marca="achado" /> Problema sem tratamento
              </span>
              <span className="flex items-center gap-2">
                <Amostra marca="planejado" /> Tratamento planejado
              </span>
              <span className="flex items-center gap-2">
                <Amostra marca="feito" /> Feito ou já existente
              </span>
            </div>
            {selecionado === null ? (
              <p className="text-muted-foreground">
                {editavel
                  ? 'Escolha um dente para ver os registros, anotar um achado ou planejar um procedimento.'
                  : 'Escolha um dente para ver os registros.'}
              </p>
            ) : (
              <PainelDoDente
                key={selecionado}
                pacienteId={pacienteId}
                dente={selecionado}
                situacao={porDente.get(selecionado)}
                editavel={editavel}
                aoFechar={() => setSelecionado(null)}
              />
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}

function Arcada({
  lados,
  porDente,
  selecionado,
  aoSelecionar,
}: {
  lados: number[][]
  porDente: Map<number, DenteNoOdontograma>
  selecionado: number | null
  aoSelecionar: (dente: number) => void
}) {
  const dentes = lados.flat()
  const superior = ehSuperior(dentes[0]!)
  const deciduos = dentes[0]! >= 50
  return (
    <div
      role="group"
      aria-label={`Arcada ${superior ? 'superior' : 'inferior'}${deciduos ? ', decíduos' : ''}`}
      className={`flex overflow-hidden ${superior ? 'rounded-t-3xl' : 'rounded-b-3xl'} ${deciduos ? 'mx-auto w-3/5' : ''}`}
    >
      {dentes.map((dente) => {
        const situacao = porDente.get(dente)
        const desenho = paraDesenho(situacao)
        const marcado = dente === selecionado
        return (
          <button
            key={dente}
            type="button"
            aria-pressed={marcado}
            aria-label={descreverDente(dente, situacao)}
            onClick={() => aoSelecionar(dente)}
            style={{ flex: `${larguraDo(dente)} 1 0` }}
            className={`group flex min-w-0 items-center outline-none ${superior ? 'flex-col' : 'flex-col-reverse'}`}
          >
            <span className="w-full">
              <VistaFrontal dente={dente} desenho={desenho} />
            </span>
            <span className={`w-full max-w-11 px-0.5 ${superior ? 'pt-1.5' : 'pb-1.5'}`}>
              <VistaDasFaces dente={dente} desenho={desenho} />
            </span>
            <span
              className={`my-0.5 rounded-full px-2 py-0.5 text-sm tabular-nums group-focus-visible:ring-2 group-focus-visible:ring-ring ${
                marcado
                  ? 'bg-primary font-semibold text-primary-foreground'
                  : situacao
                    ? 'font-semibold group-hover:bg-secondary'
                    : 'text-muted-foreground group-hover:bg-secondary group-hover:text-foreground'
              }`}
            >
              {dente}
            </span>
          </button>
        )
      })}
    </div>
  )
}
