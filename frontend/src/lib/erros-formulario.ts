import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiError } from '@/api/cliente'

/** Mensagem geral de uma falha ao salvar. O formulário continua preenchido em todos os casos. */
export function mensagemDeErro(erro: unknown): string {
  if (!(erro instanceof ApiError)) return 'Não foi possível concluir a operação. Tente novamente.'
  switch (erro.status) {
    case 401:
      return 'Sua sessão expirou e nada foi salvo. O que você preencheu continua aqui: salve novamente.'
    case 412:
    case 428:
      return 'Nada foi salvo: este registro foi alterado enquanto você editava. Confira e salve novamente.'
    default:
      return erro.message
  }
}

/**
 * Leva os erros de campo do backend (`erros: [{campo, mensagem}]`, em validação ou duplicidade) para os
 * campos do formulário; os nomes coincidem, inclusive aninhados ("endereco.cep"). Devolve a mensagem
 * geral a exibir, ou null se tudo foi associado a campos.
 */
export function aplicarErrosDaApi<T extends FieldValues>(
  erro: unknown,
  setError: UseFormSetError<T>,
): string | null {
  const erros = erro instanceof ApiError ? erro.problema.erros : undefined
  if (erros?.length) {
    erros.forEach(({ campo, mensagem }) => setError(campo as Path<T>, { message: mensagem }))
    return null
  }
  return mensagemDeErro(erro)
}
