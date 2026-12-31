import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import type { EdicaoConcorrente } from '@/lib/edicao-concorrente'

interface Props {
  edicao: EdicaoConcorrente
  rotulos: Record<string, string>
  formatar?: (campo: string, valor: string) => string
}

/** Fica junto do botão de salvar: é ali que a pessoa decide se o que digitou substitui o valor atual. */
export function AvisoDeAlteracoes({ edicao, rotulos, formatar = (_, valor) => valor }: Props) {
  const { incluidos, conflitos, valorAtual, usarAtual } = edicao
  if (incluidos.length + conflitos.length === 0) return null

  return (
    <Alert className="border-atencao/40">
      <AlertTitle className="text-atencao">Este registro foi alterado enquanto você editava</AlertTitle>
      <AlertDescription className="space-y-3 text-foreground">
        {incluidos.length > 0 && (
          <p>Já atualizamos no formulário: {incluidos.map((c) => rotulos[c] ?? c).join(', ')}.</p>
        )}
        {conflitos.length > 0 && (
          <>
            <p>
              Você também mexeu nos campos abaixo. Mantivemos o que você digitou; ao salvar, ele substitui o
              valor atual.
            </p>
            <ul aria-label="Campos alterados nas duas edições" className="divide-y">
              {conflitos.map((campo) => {
                const rotulo = rotulos[campo] ?? campo
                const valor = valorAtual(campo)
                return (
                  <li key={campo} className="flex flex-wrap items-start justify-between gap-2 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{rotulo}</p>
                      <p className="max-h-40 overflow-y-auto wrap-anywhere whitespace-pre-line text-muted-foreground">
                        Valor atual: {valor ? formatar(campo, valor) : 'em branco'}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-label={`Usar o valor atual de ${rotulo}`}
                      onClick={() => usarAtual(campo)}
                    >
                      Usar o valor atual
                    </Button>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </AlertDescription>
    </Alert>
  )
}
