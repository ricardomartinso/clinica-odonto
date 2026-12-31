import { useState } from 'react'
import { toast } from 'sonner'
import type { Achado } from '@/api/tipos'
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
import { mensagemDeErro } from '@/lib/erros-formulario'
import { hojeIso } from '@/lib/formatos'
import { useResolverAchado } from './api'
import { ROTULO_CONDICAO } from './condicoes'

interface Props {
  pacienteId: string
  achado: Achado
  aoFechar: () => void
}

export function ResolverAchadoDialog({ pacienteId, achado, aoFechar }: Props) {
  const resolver = useResolverAchado(pacienteId)
  const [data, setData] = useState(hojeIso)
  const [erro, setErro] = useState<string>()

  const confirmar = async () => {
    if (!data) return setErro('Informe a data')
    try {
      await resolver.mutateAsync({ id: achado.id, resolvidoEm: data })
      toast.success('Achado resolvido.')
      aoFechar()
    } catch (e) {
      setErro(mensagemDeErro(e))
    }
  }

  return (
    <Dialog open onOpenChange={(aberto) => !aberto && aoFechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Marcar como resolvido</DialogTitle>
          <DialogDescription>
            {ROTULO_CONDICAO[achado.condicao]} no dente {achado.dente}. Use quando o problema foi tratado sem
            um procedimento planejado aqui, por exemplo em outra clínica.
          </DialogDescription>
        </DialogHeader>
        <Field data-invalid={!!erro}>
          <FieldLabel htmlFor="resolvidoEm">Resolvido em</FieldLabel>
          <Input
            id="resolvidoEm"
            type="date"
            value={data}
            aria-invalid={!!erro}
            onChange={(e) => setData(e.target.value)}
          />
          <FieldError>{erro}</FieldError>
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={aoFechar}>
            Voltar
          </Button>
          <Button onClick={confirmar} disabled={resolver.isPending}>
            Marcar como resolvido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
