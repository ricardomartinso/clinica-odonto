import { zodResolver } from '@hookform/resolvers/zod'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { ehErroDaApi } from '@/api/cliente'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Marca } from '@/components/Marca'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { consultaUsuarioAtual, useLogin } from '@/features/auth/api'
import { VistaFrontal } from '@/features/odontograma/DesenhoDoDente'
import { larguraDo } from '@/features/odontograma/formas'
import { PERMANENTES } from '@/features/prontuario/dentes'

/** Só caminhos internos: evita open redirect via ?redirect=https://... */
const caminhoInterno = z
  .string()
  .refine((valor) => valor.startsWith('/') && !valor.startsWith('//'))
  .optional()
  .catch(undefined)

export const Route = createFileRoute('/login')({
  validateSearch: z.object({ redirect: caminhoInterno }),
  beforeLoad: async ({ context, search }) => {
    const usuario = await context.queryClient.ensureQueryData(consultaUsuarioAtual())
    if (usuario) throw redirect({ href: search.redirect ?? '/pacientes' })
  },
  component: PaginaLogin,
})

const esquema = z.object({
  email: z.email('Informe um e-mail válido'),
  senha: z.string().min(1, 'Informe a senha'),
})

function PaginaLogin() {
  const { redirect: destino } = Route.useSearch()
  const navigate = useNavigate()
  const login = useLogin()
  const form = useForm({ resolver: zodResolver(esquema), defaultValues: { email: '', senha: '' } })

  const entrar = form.handleSubmit(async (credenciais) => {
    try {
      await login.mutateAsync(credenciais)
      await navigate({ href: destino ?? '/pacientes', replace: true })
    } catch {
      // mensagem exibida a partir de login.error
    }
  })

  return (
    // A boca aberta: as arcadas emolduram o formulário. Decorativo, some em telas baixas.
    <main className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-campo p-4">
      <ArcadaDecorativa dentes={PERMANENTES.superior.flat()} className="top-0 slide-in-from-top-24" />
      <ArcadaDecorativa dentes={PERMANENTES.inferior.flat()} className="bottom-0 slide-in-from-bottom-24" />
      <Card className="z-10 w-full max-w-sm [--card-spacing:--spacing(6)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2.5 text-2xl">
            <Marca className="size-8 text-primary" />
            <h1>Clínica Odonto</h1>
          </CardTitle>
          <CardDescription>Entre com seu e-mail e senha.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={entrar} noValidate>
            <FieldGroup>
              {login.error && (
                <Alert variant="destructive">
                  <AlertDescription>
                    {ehErroDaApi(login.error, 401)
                      ? 'E-mail ou senha inválidos.'
                      : 'Não foi possível entrar. Tente novamente.'}
                  </AlertDescription>
                </Alert>
              )}
              <Field data-invalid={!!form.formState.errors.email}>
                <FieldLabel htmlFor="email">E-mail</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  aria-invalid={!!form.formState.errors.email}
                  {...form.register('email')}
                />
                <FieldError errors={[form.formState.errors.email]} />
              </Field>
              <Field data-invalid={!!form.formState.errors.senha}>
                <FieldLabel htmlFor="senha">Senha</FieldLabel>
                <Input
                  id="senha"
                  type="password"
                  autoComplete="current-password"
                  aria-invalid={!!form.formState.errors.senha}
                  {...form.register('senha')}
                />
                <FieldError errors={[form.formState.errors.senha]} />
              </Field>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? 'Entrando…' : 'Entrar'}
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}

function ArcadaDecorativa({ dentes, className }: { dentes: number[]; className: string }) {
  return (
    <div
      aria-hidden
      className={`absolute left-1/2 hidden w-[max(100%,64rem)] -translate-x-1/2 animate-in duration-700 ease-out motion-reduce:animate-none [@media(min-height:44rem)]:flex ${className}`}
    >
      {dentes.map((dente) => (
        <span key={dente} style={{ flex: `${larguraDo(dente)} 1 0` }}>
          <VistaFrontal dente={dente} />
        </span>
      ))}
    </div>
  )
}
