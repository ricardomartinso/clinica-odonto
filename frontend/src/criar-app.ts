import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { createRouter, type RouterHistory } from '@tanstack/react-router'
import { ehErroDaApi } from '@/api/cliente'
import { marcarSessaoExpirada } from '@/features/auth/api'
import { routeTree } from './routeTree.gen'

/**
 * Cria QueryClient e Router juntos. Uma resposta 401 em qualquer consulta ou gravação (sessão expirada)
 * pede a senha por cima da página, sem desmontá-la: sair dela perderia o que estava sendo digitado.
 */
export function criarApp(history?: RouterHistory) {
  const queryClient: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (erro) => {
        if (ehErroDaApi(erro, 401)) marcarSessaoExpirada(queryClient)
      },
    }),
    mutationCache: new MutationCache({
      onError: (erro, _variaveis, _resultado, mutacao) => {
        if (ehErroDaApi(erro, 401) && !mutacao.meta?.ignorarSessaoExpirada) marcarSessaoExpirada(queryClient)
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (tentativas, erro) => !ehErroDaApi(erro) && tentativas < 2,
      },
    },
  })

  const router = createRouter({
    routeTree,
    history,
    context: { queryClient },
    defaultPreload: 'intent',
    scrollRestoration: true,
  })

  return { queryClient, router }
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof criarApp>['router']
  }
}
