import type { Face } from '@/api/tipos'
import { Checkbox } from '@/components/ui/checkbox'
import { FieldError, FieldLegend, FieldSet } from '@/components/ui/field'
import { FACES, nomeDaFace } from '@/features/prontuario/dentes'
import { VistaDasFaces } from './DesenhoDoDente'

interface Props {
  dente: number | null
  selecionadas: Face[]
  aoMudar: (faces: Face[]) => void
  erro?: { message?: string }
}

/** Faces por checkbox (teclado e leitor de tela) ou tocando direto no desenho do dente. */
export function CampoDeFaces({ dente, selecionadas, aoMudar, erro }: Props) {
  const alternar = (face: Face) =>
    aoMudar(selecionadas.includes(face) ? selecionadas.filter((f) => f !== face) : [...selecionadas, face])

  return (
    <FieldSet data-invalid={!!erro} className="sm:col-span-2">
      <FieldLegend variant="label">Faces</FieldLegend>
      <div className="flex items-center gap-5">
        {dente !== null && (
          <div className="w-24 shrink-0">
            <VistaDasFaces
              dente={dente}
              desenho={{
                ausente: false,
                extrair: false,
                faces: Object.fromEntries(selecionadas.map((f) => [f, 'achado'])),
              }}
              aoClicar={alternar}
            />
          </div>
        )}
        <div className="flex flex-wrap gap-x-4 gap-y-2.5">
          {FACES.map((face) => (
            <label key={face} className="flex items-center gap-2 text-sm">
              <Checkbox checked={selecionadas.includes(face)} onCheckedChange={() => alternar(face)} />
              {nomeDaFace(face, dente)}
            </label>
          ))}
        </div>
      </div>
      <FieldError errors={[erro]} />
    </FieldSet>
  )
}
