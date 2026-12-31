import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { ehErroDaApi } from '@/api/cliente'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { useLogin, useUsuarioLogado } from './api'

const esquema = z.object({ senha: z.string().min(1, 'Informe a senha') })

/**
 * Pede a senha por cima da página, que continua montada com o que estava sendo digitado. Só a mesma
 * pessoa retoma a sessão aqui; o fundo opaco esconde os dados do paciente até lá.
 */
export function SessaoExpiradaDialog({ aoTrocarDeConta }: { aoTrocarDeConta: () => Promise<void> }) {
  const usuario = useUsuarioLogado()
  const login = useLogin()
  const queryClient = useQueryClient()
  const router = useRouter()
  const form = useForm({ resolver: zodResolver(esquema), defaultValues: { senha: '' } })

  const entrar = form.handleSubmit(async ({ senha }) => {
    try {
      await login.mutateAsync({ email: usuario.email, senha })
    } catch {
      return // mensagem exibida a partir de login.error
    }
    // Refaz o que falhou enquanto não havia sessão.
    void queryClient.invalidateQueries()
    void router.invalidate()
  })

  return (
    <Dialog open>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-campo"
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Sua sessão expirou</DialogTitle>
          <DialogDescription>
            {usuario.nome}, informe sua senha para continuar de onde parou. O que você estava preenchendo não
            foi perdido.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={entrar} noValidate className="grid gap-4">
          {login.error && (
            <Alert variant="destructive">
              <AlertDescription>
                {ehErroDaApi(login.error, 401)
                  ? 'Senha inválida.'
                  : 'Não foi possível entrar. Tente novamente.'}
              </AlertDescription>
            </Alert>
          )}
          {/* Para o gerenciador de senhas saber de qual conta se trata. */}
          <input type="email" autoComplete="username" value={usuario.email} readOnly hidden />
          <Field data-invalid={!!form.formState.errors.senha}>
            <FieldLabel htmlFor="senhaDaSessao">Senha</FieldLabel>
            <Input
              id="senhaDaSessao"
              type="password"
              autoComplete="current-password"
              aria-invalid={!!form.formState.errors.senha}
              {...form.register('senha')}
            />
            <FieldError errors={[form.formState.errors.senha]} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => void aoTrocarDeConta()}>
              Descartar e sair
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? 'Entrando…' : 'Continuar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
