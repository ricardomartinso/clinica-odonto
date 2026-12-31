import { useEffect, useRef, useState } from 'react'
import type { FieldValues, Path, PathValue, UseFormReturn } from 'react-hook-form'

/** Campos por caminho ("endereco.cep"). Os formulários versionados só têm textos e opções. */
type Campos = Record<string, string>

export function achatar(valores: object, prefixo = ''): Campos {
  return Object.fromEntries(
    Object.entries(valores).flatMap(([chave, valor]) =>
      valor !== null && typeof valor === 'object'
        ? Object.entries(achatar(valor as object, `${prefixo}${chave}.`))
        : [[prefixo + chave, String(valor ?? '')]],
    ),
  )
}

export interface AlteracoesDeFora {
  /** Só a outra edição mexeu: o formulário recebe o valor novo. */
  incluidos: string[]
  /** As duas mexeram, com valores diferentes: fica o digitado, e a pessoa decide. */
  conflitos: string[]
}

const NENHUMA: AlteracoesDeFora = { incluidos: [], conflitos: [] }

/** Compara a versão em que a edição começou, o que foi digitado e a versão atual do registro. */
export function compararEdicoes(
  base: Campos,
  digitado: Campos,
  atual: Campos,
  anteriores: AlteracoesDeFora = NENHUMA,
): AlteracoesDeFora {
  const mudaram = Object.keys(atual).filter((c) => atual[c] !== base[c])
  const difere = (c: string) => digitado[c]?.trim() !== atual[c]?.trim()
  const incluidos = mudaram.filter((c) => digitado[c] === base[c])
  const conflitos = mudaram.filter((c) => digitado[c] !== base[c])
  // Um conflito ainda não resolvido continua valendo quando chega outra versão.
  const pendentes = [...new Set([...anteriores.conflitos, ...conflitos])].filter(
    (c) => difere(c) && !incluidos.includes(c),
  )
  return {
    incluidos: [...new Set([...anteriores.incluidos, ...incluidos])].filter((c) => !pendentes.includes(c)),
    conflitos: pendentes,
  }
}

/**
 * Mantém o que foi digitado quando o registro muda no servidor durante a edição (após um 412 ou numa
 * atualização em segundo plano), em vez de recomeçar o formulário com os dados novos.
 */
export function useEdicaoConcorrente<T extends FieldValues>(
  form: UseFormReturn<T>,
  atuais: T,
  versao: string | null,
) {
  const { isSubmitting } = form.formState
  const base = useRef({ valores: atuais, versao })
  const [alteracoes, setAlteracoes] = useState(NENHUMA)

  const definir = (campo: string, valor = '') =>
    form.setValue(campo as Path<T>, valor as PathValue<T, Path<T>>)

  useEffect(() => {
    // Durante o envio, a versão nova pode ser a da própria pessoa: só compara se a página continuar aberta.
    if (isSubmitting || base.current.versao === versao) return
    const antes = achatar(base.current.valores)
    const digitado = achatar(form.getValues())
    const atual = achatar(atuais)
    const semEdicao = Object.keys(antes).every((c) => antes[c] === digitado[c])
    base.current = { valores: atuais, versao }

    const resultado = compararEdicoes(antes, digitado, atual, alteracoes)
    resultado.incluidos.forEach((c) => {
      if (digitado[c] === antes[c]) form.setValue(c as Path<T>, atual[c] as PathValue<T, Path<T>>)
    })
    setAlteracoes(semEdicao ? NENHUMA : resultado)
  }, [form, atuais, versao, isSubmitting, alteracoes])

  return {
    ...alteracoes,
    valorAtual: (campo: string) => achatar(atuais)[campo] ?? '',
    usarAtual: (campo: string) => {
      definir(campo, achatar(atuais)[campo])
      form.clearErrors(campo as Path<T>)
      setAlteracoes((a) => ({ ...a, conflitos: a.conflitos.filter((c) => c !== campo) }))
    },
  }
}

export type EdicaoConcorrente = ReturnType<typeof useEdicaoConcorrente>
