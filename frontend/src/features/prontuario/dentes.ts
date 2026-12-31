import type { Abrangencia, Arcada, Face } from '@/api/tipos'

/**
 * Notação FDI, espelhando o value object Dente do backend: dezena = quadrante, unidade = posição.
 * Disposição como o dentista vê o paciente de frente: o lado direito do paciente fica à esquerda.
 */
export const PERMANENTES = {
  superior: [
    [18, 17, 16, 15, 14, 13, 12, 11],
    [21, 22, 23, 24, 25, 26, 27, 28],
  ],
  inferior: [
    [48, 47, 46, 45, 44, 43, 42, 41],
    [31, 32, 33, 34, 35, 36, 37, 38],
  ],
}
export const DECIDUOS = {
  superior: [
    [55, 54, 53, 52, 51],
    [61, 62, 63, 64, 65],
  ],
  inferior: [
    [85, 84, 83, 82, 81],
    [71, 72, 73, 74, 75],
  ],
}

export const FACES: Face[] = ['M', 'D', 'O_I', 'V', 'L_P']

const superior = (dente: number) => [1, 2, 5, 6].includes(Math.floor(dente / 10))
const anterior = (dente: number) => dente % 10 <= 3

/** Nome da face no dente: incisal/oclusal e palatina/lingual dependem da posição. */
export function nomeDaFace(face: Face, dente: number | null): string {
  switch (face) {
    case 'M':
      return 'Mesial'
    case 'D':
      return 'Distal'
    case 'V':
      return 'Vestibular'
    case 'O_I':
      return dente === null ? 'Oclusal/Incisal' : anterior(dente) ? 'Incisal' : 'Oclusal'
    case 'L_P':
      return dente === null ? 'Lingual/Palatina' : superior(dente) ? 'Palatina' : 'Lingual'
  }
}

export const ROTULO_ARCADA: Record<Arcada, string> = {
  SUPERIOR: 'Arcada superior',
  INFERIOR: 'Arcada inferior',
}

/** Mesma descrição que o backend devolve em `local`, para itens ainda não enviados. */
export function descreverLocal(
  abrangencia: Abrangencia,
  dente: number | null,
  faces: Face[],
  arcada: Arcada | null,
): string {
  switch (abrangencia) {
    case 'FACE':
      return `${dente} · ${FACES.filter((f) => faces.includes(f))
        .map((f) => nomeDaFace(f, dente))
        .join(', ')}`
    case 'DENTE':
      return `Dente ${dente}`
    case 'ARCADA':
      return arcada ? ROTULO_ARCADA[arcada] : ''
    case 'BOCA':
      return 'Boca toda'
  }
}
