import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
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
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { aplicarErrosDaApi } from '@/lib/erros-formulario'
import { hojeIso } from '@/lib/formatos'
import { useRegistrarAchado } from './api'
import { CampoDeFaces } from './CampoDeFaces'
import { CONDICOES, nomeDoDente, porFace, ROTULO_CONDICAO } from './condicoes'

const esquema = z
  .object({
    condicao: z.enum(['', ...CONDICOES]).refine((v): boolean => v !== '', 'Escolha o achado'),
    faces: z.array(z.enum(['M', 'D', 'O_I', 'V', 'L_P'])),
    observadoEm: z
      .string()
      .min(1, 'Informe a data')
      .refine((v) => v <= hojeIso(), 'A data não pode estar no futuro'),
    observacao: z.string().trim().max(500),
  })
  .refine((v) => v.condicao === '' || !porFace(v.condicao) || v.faces.length > 0, {
    path: ['faces'],
    message: 'Marque ao menos uma face',
  })
type Valores = z.infer<typeof esquema>

interface Props {
  pacienteId: string
  dente: number
  /** Num dente ausente só cabe registrar um implante. */
  ausente: boolean
  aoFechar: () => void
}

export function AchadoDialog({ pacienteId, dente, ausente, aoFechar }: Props) {
  const registrar = useRegistrarAchado(pacienteId)
  const form = useForm<Valores>({
    resolver: zodResolver(esquema),
    defaultValues: { condicao: '', faces: [], observadoEm: hojeIso(), observacao: '' },
  })
  const condicao = useWatch({ control: form.control, name: 'condicao' })

  const salvar = form.handleSubmit(async (v) => {
    if (v.condicao === '') return
    try {
      await registrar.mutateAsync({
        dente,
        condicao: v.condicao,
        faces: porFace(v.condicao) ? v.faces : [],
        observadoEm: v.observadoEm,
        observacao: v.observacao || null,
      })
      toast.success('Achado registrado.')
      aoFechar()
    } catch (erro) {
      const mensagem = aplicarErrosDaApi(erro, form.setError)
      if (mensagem) form.setError('root', { message: mensagem })
    }
  })

  return (
    <Dialog open onOpenChange={(aberto) => !aberto && aoFechar()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Registrar achado no dente {dente}</DialogTitle>
          <DialogDescription>{nomeDoDente(dente)}</DialogDescription>
        </DialogHeader>
        <form onSubmit={salvar} noValidate className="grid gap-4">
          {form.formState.errors.root && (
            <Alert variant="destructive">
              <AlertDescription>{form.formState.errors.root.message}</AlertDescription>
            </Alert>
          )}
          <FieldGroup className="grid gap-4 sm:grid-cols-2">
            <Controller
              control={form.control}
              name="condicao"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="condicao">Achado</FieldLabel>
                  <NativeSelect id="condicao" className="w-full" aria-invalid={fieldState.invalid} {...field}>
                    <NativeSelectOption value="">Selecione…</NativeSelectOption>
                    {CONDICOES.filter((c) => !ausente || c === 'IMPLANTE').map((c) => (
                      <NativeSelectOption key={c} value={c}>
                        {ROTULO_CONDICAO[c]}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="observadoEm"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="observadoEm">Observado em</FieldLabel>
                  <Input id="observadoEm" type="date" aria-invalid={fieldState.invalid} {...field} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            {condicao !== '' && porFace(condicao) && (
              <Controller
                control={form.control}
                name="faces"
                render={({ field, fieldState }) => (
                  <CampoDeFaces
                    dente={dente}
                    selecionadas={field.value}
                    aoMudar={field.onChange}
                    erro={fieldState.error}
                  />
                )}
              />
            )}
            <Controller
              control={form.control}
              name="observacao"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid} className="sm:col-span-2">
                  <FieldLabel htmlFor="observacaoAchado">Observação</FieldLabel>
                  <Input id="observacaoAchado" aria-invalid={fieldState.invalid} {...field} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={aoFechar}>
              Cancelar
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              Registrar achado
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
