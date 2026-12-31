import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, type Control } from 'react-hook-form'
import type { DadosDoPaciente } from '@/api/tipos'
import { AvisoDeAlteracoes } from '@/components/AvisoDeAlteracoes'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useEdicaoConcorrente } from '@/lib/edicao-concorrente'
import { aplicarErrosDaApi } from '@/lib/erros-formulario'
import { formatarData, mascararCep, mascararCpf, mascararTelefone } from '@/lib/formatos'
import { esquemaPaciente, paraDadosDoPaciente, ROTULOS, type ValoresPaciente } from './formulario'

interface Props {
  /** Se mudarem junto com a versão, são conciliados com o que já foi digitado. */
  valores: ValoresPaciente
  versao?: string | null
  rotuloEnviar: string
  aoEnviar: (dados: DadosDoPaciente) => Promise<unknown>
  aoCancelar: () => void
}

export function PacienteForm({ valores, versao = null, rotuloEnviar, aoEnviar, aoCancelar }: Props) {
  const form = useForm<ValoresPaciente>({
    resolver: zodResolver(esquemaPaciente),
    defaultValues: valores,
    mode: 'onTouched',
  })
  const edicao = useEdicaoConcorrente(form, valores, versao)

  const enviar = form.handleSubmit(async (preenchidos) => {
    try {
      await aoEnviar(paraDadosDoPaciente(preenchidos))
    } catch (erro) {
      const mensagem = aplicarErrosDaApi(erro, form.setError)
      if (mensagem) form.setError('root', { message: mensagem })
    }
  })

  const { control } = form
  return (
    <form onSubmit={enviar} noValidate className="space-y-8">
      <FieldSet>
        <FieldLegend>Identificação</FieldLegend>
        <FieldGroup className="grid gap-4 sm:grid-cols-2">
          <Campo control={control} nome="nome" autoComplete="off" />
          <Campo control={control} nome="nomeSocial" descricao="Será exibido no lugar do nome civil." />
          <Campo control={control} nome="dataNascimento" type="date" />
          <Campo control={control} nome="cpf" mascara={mascararCpf} inputMode="numeric" />
        </FieldGroup>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Contato</FieldLegend>
        <FieldGroup className="grid gap-4 sm:grid-cols-2">
          <Campo control={control} nome="celular" mascara={mascararTelefone} inputMode="tel" />
          <Campo control={control} nome="email" type="email" />
        </FieldGroup>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Endereço</FieldLegend>
        <FieldGroup className="grid gap-4 sm:grid-cols-6">
          <Campo
            control={control}
            nome="endereco.cep"
            mascara={mascararCep}
            inputMode="numeric"
            className="sm:col-span-2"
          />
          <Campo control={control} nome="endereco.logradouro" className="sm:col-span-4" />
          <Campo control={control} nome="endereco.numero" className="sm:col-span-2" />
          <Campo control={control} nome="endereco.complemento" className="sm:col-span-4" />
          <Campo control={control} nome="endereco.bairro" className="sm:col-span-2" />
          <Campo control={control} nome="endereco.cidade" className="sm:col-span-3" />
          <Campo
            control={control}
            nome="endereco.uf"
            mascara={(v) => v.toUpperCase().slice(0, 2)}
            className="sm:col-span-1"
          />
        </FieldGroup>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Responsável legal</FieldLegend>
        <FieldDescription>Obrigatório para pacientes menores de 18 anos.</FieldDescription>
        <FieldGroup className="grid gap-4 sm:grid-cols-2">
          <Campo control={control} nome="responsavel.nome" />
          <Campo control={control} nome="responsavel.parentesco" />
          <Campo control={control} nome="responsavel.cpf" mascara={mascararCpf} inputMode="numeric" />
          <Campo control={control} nome="responsavel.telefone" mascara={mascararTelefone} inputMode="tel" />
        </FieldGroup>
      </FieldSet>

      <Controller
        control={control}
        name="observacoes"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor="observacoes">{ROTULOS.observacoes}</FieldLabel>
            <Textarea id="observacoes" rows={3} aria-invalid={fieldState.invalid} {...field} />
            <FieldError errors={[fieldState.error]} />
          </Field>
        )}
      />

      {form.formState.errors.root && (
        <Alert variant="destructive">
          <AlertDescription>{form.formState.errors.root.message}</AlertDescription>
        </Alert>
      )}

      <AvisoDeAlteracoes
        edicao={edicao}
        rotulos={ROTULOS}
        formatar={(campo, valor) => (campo === 'dataNascimento' ? formatarData(valor) : valor)}
      />

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={aoCancelar}>
          Cancelar
        </Button>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Salvando…' : rotuloEnviar}
        </Button>
      </div>
    </form>
  )
}

interface CampoProps extends Omit<React.ComponentProps<typeof Input>, 'name'> {
  control: Control<ValoresPaciente>
  nome: keyof typeof ROTULOS
  descricao?: string
  mascara?: (valor: string) => string
}

function Campo({ control, nome, descricao, mascara, className, ...input }: CampoProps) {
  const id = nome.replace('.', '-')
  return (
    <Controller
      control={control}
      name={nome}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid} className={className}>
          <FieldLabel htmlFor={id}>{ROTULOS[nome]}</FieldLabel>
          <Input
            id={id}
            aria-invalid={fieldState.invalid}
            {...input}
            {...field}
            value={field.value}
            onChange={(e) => field.onChange(mascara ? mascara(e.target.value) : e.target.value)}
          />
          {descricao && <FieldDescription>{descricao}</FieldDescription>}
          <FieldError errors={[fieldState.error]} />
        </Field>
      )}
    />
  )
}
