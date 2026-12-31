import {
  type QueryClient,
  queryOptions,
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { ehErroDaApi, identificarPagina, requisitar } from '@/api/cliente'
import type { UsuarioLogado } from '@/api/tipos'

const chaveUsuario = ['auth', 'usuario'] as const
const chaveSessaoExpirada = ['auth', 'sessao-expirada'] as const

/** Nas próprias rotas de autenticação, 401 não significa sessão expirada. */
const SEM_AVISO_DE_SESSAO = { ignorarSessaoExpirada: true }

export function marcarSessaoExpirada(queryClient: QueryClient) {
  queryClient.setQueryData(chaveSessaoExpirada, true)
}

export function useSessaoExpirada(): boolean {
  const { data = false } = useQuery<boolean>({
    queryKey: chaveSessaoExpirada,
    queryFn: skipToken,
    initialData: false,
  })
  return data
}

/** Usuário da sessão atual, ou null se não houver sessão. */
export const consultaUsuarioAtual = () =>
  queryOptions({
    queryKey: chaveUsuario,
    queryFn: async (): Promise<UsuarioLogado | null> => {
      try {
        const { dados } = await requisitar<UsuarioLogado>('/api/auth/me')
        identificarPagina(dados.id)
        return dados
      } catch (erro) {
        if (ehErroDaApi(erro, 401)) return null
        throw erro
      }
    },
    staleTime: Infinity,
  })

/** Para uso dentro da área autenticada, onde a rota já garantiu que há usuário. */
export function useUsuarioLogado(): UsuarioLogado {
  const { data } = useSuspenseQuery(consultaUsuarioAtual())
  if (!data) throw new Error('useUsuarioLogado usado fora da área autenticada')
  return data
}

export function useLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: SEM_AVISO_DE_SESSAO,
    mutationFn: async (credenciais: { email: string; senha: string }) =>
      (await requisitar<UsuarioLogado>('/api/auth/login', { method: 'POST', corpo: credenciais })).dados,
    onSuccess: (usuario) => {
      identificarPagina(usuario.id)
      queryClient.setQueryData(chaveUsuario, usuario)
      queryClient.setQueryData(chaveSessaoExpirada, false)
    },
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: SEM_AVISO_DE_SESSAO,
    mutationFn: () => requisitar<void>('/api/auth/logout', { method: 'POST' }),
    onSettled: () => {
      // Nada de dados de pacientes no cache após sair.
      queryClient.clear()
      identificarPagina(null)
      queryClient.setQueryData(chaveUsuario, null)
    },
  })
}
