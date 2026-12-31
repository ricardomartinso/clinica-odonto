import { createFileRoute, Link, Outlet, redirect, useNavigate } from '@tanstack/react-router'
import { LogOutIcon } from 'lucide-react'
import { Marca } from '@/components/Marca'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { consultaUsuarioAtual, useLogout, useSessaoExpirada, useUsuarioLogado } from '@/features/auth/api'
import { SessaoExpiradaDialog } from '@/features/auth/SessaoExpiradaDialog'

/** Área autenticada: sem sessão, vai para o login e volta para cá depois. */
export const Route = createFileRoute('/_app')({
  beforeLoad: async ({ context, location }) => {
    const usuario = await context.queryClient.ensureQueryData(consultaUsuarioAtual())
    if (!usuario) throw redirect({ to: '/login', search: { redirect: location.href } })
    return { usuario }
  },
  component: Layout,
})

const ROTULO_PAPEL = { DENTISTA: 'Dentista', RECEPCAO: 'Recepção' } as const

function Layout() {
  const usuario = useUsuarioLogado()
  const sessaoExpirada = useSessaoExpirada()
  const logout = useLogout()
  const navigate = useNavigate()

  const sair = async () => {
    await logout.mutateAsync().catch(() => undefined)
    await navigate({ to: '/login', search: {}, replace: true })
  }

  return (
    <div className="min-h-svh">
      <header className="bg-campo text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:gap-6">
          <Link
            to="/pacientes"
            className="flex items-center gap-2.5 font-heading text-lg font-semibold whitespace-nowrap"
          >
            <Marca className="size-7" />
            Clínica Odonto
          </Link>
          <nav className="flex gap-4 text-sm text-white/75">
            <Link
              to="/pacientes"
              className="border-b-2 border-transparent py-1 hover:text-white"
              activeProps={{ className: 'border-gengiva! text-white font-medium' }}
            >
              Pacientes
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden sm:inline">{usuario.nome}</span>
            <Badge className="hidden bg-white/15 text-white sm:inline-flex">
              {ROTULO_PAPEL[usuario.papel]}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              className="hover:bg-white/15 hover:text-white focus-visible:ring-white/60"
              onClick={sair}
              disabled={logout.isPending}
            >
              <LogOutIcon />
              Sair
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
      {sessaoExpirada && <SessaoExpiradaDialog aoTrocarDeConta={sair} />}
    </div>
  )
}
