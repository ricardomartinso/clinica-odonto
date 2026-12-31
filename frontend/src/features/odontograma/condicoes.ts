import type { Achado, CondicaoDental, DenteNoOdontograma, Face } from '@/api/tipos'
import { FACES, nomeDaFace } from '@/features/prontuario/dentes'

export const ROTULO_CONDICAO: Record<CondicaoDental, string> = {
  CARIE: 'Cárie',
  FRATURA: 'Fratura',
  RESTAURACAO: 'Restauração',
  SELANTE: 'Selante',
  ENDODONTIA: 'Canal tratado',
  COROA: 'Coroa',
  IMPLANTE: 'Implante',
  AUSENTE: 'Dente ausente',
}

export const CONDICOES = Object.keys(ROTULO_CONDICAO) as CondicaoDental[]

/** Mesma regra do backend: só estas são localizadas por face. */
export const porFace = (condicao: CondicaoDental) => condicao === 'CARIE' || condicao === 'RESTAURACAO'

/** Doença pede tratamento; as demais descrevem o que já existe na boca. */
export const pedeTratamento = (condicao: CondicaoDental) => condicao === 'CARIE' || condicao === 'FRATURA'

/** achado = problema sem tratamento planejado; planejado = a fazer; feito = realizado ou já existente. */
export type Marca = 'achado' | 'planejado' | 'feito'

export interface Desenho {
  ausente: boolean
  extrair: boolean
  fratura?: Marca
  faces: Partial<Record<Face, Marca>>
  selante?: Marca
  endodontia?: Marca
  coroa?: Marca
  implante?: Marca
}

export const marcaDoAchado = (achado: Achado): Marca =>
  !pedeTratamento(achado.condicao) ? 'feito' : achado.tratamentoPlanejadoId ? 'planejado' : 'achado'

const PRIORIDADE: Record<Marca, number> = { feito: 0, achado: 1, planejado: 2 }

const maisUrgente = (a: Marca | undefined, b: Marca): Marca => (a && PRIORIDADE[a] >= PRIORIDADE[b] ? a : b)

/** Traduz a situação do dente no que é desenhado. Num mesmo lugar, o que falta fazer cobre o que foi feito. */
export function paraDesenho(situacao: DenteNoOdontograma | undefined): Desenho {
  const desenho: Desenho = { ausente: situacao?.ausente ?? false, extrair: false, faces: {} }
  if (!situacao) return desenho

  const marcar = (condicao: CondicaoDental | null, faces: Face[], marca: Marca) => {
    switch (condicao) {
      case null:
        return
      case 'CARIE':
      case 'RESTAURACAO':
        for (const face of faces) desenho.faces[face] = maisUrgente(desenho.faces[face], marca)
        return
      case 'FRATURA':
        desenho.fratura = maisUrgente(desenho.fratura, marca)
        return
      case 'AUSENTE':
        desenho.extrair ||= marca === 'planejado'
        return
      case 'SELANTE':
        desenho.selante = maisUrgente(desenho.selante, marca)
        return
      case 'ENDODONTIA':
        desenho.endodontia = maisUrgente(desenho.endodontia, marca)
        return
      case 'COROA':
        desenho.coroa = maisUrgente(desenho.coroa, marca)
        return
      case 'IMPLANTE':
        desenho.implante = maisUrgente(desenho.implante, marca)
    }
  }

  // ausente: só o que está planejado (ex.: implante) ainda diz respeito ao dente
  if (!situacao.ausente) {
    for (const p of situacao.realizados) marcar(p.procedimento.resultado, p.faces, 'feito')
    for (const a of situacao.achados) marcar(a.condicao, a.faces, marcaDoAchado(a))
  }
  for (const p of situacao.planejados) marcar(p.procedimento.resultado, p.faces, 'planejado')
  return desenho
}

export const listarFaces = (faces: Face[], dente: number) =>
  FACES.filter((f) => faces.includes(f))
    .map((f) => nomeDaFace(f, dente).toLowerCase())
    .join(', ')

/** O desenho em palavras, para leitores de tela. */
export function descreverDente(dente: number, situacao: DenteNoOdontograma | undefined): string {
  if (!situacao) return `Dente ${dente}, sem registros`
  const partes = [
    ...(situacao.ausente ? ['ausente'] : []),
    ...situacao.achados
      .filter((a) => a.condicao !== 'AUSENTE')
      .map((a) => ROTULO_CONDICAO[a.condicao].toLowerCase()),
    ...situacao.planejados.map((p) => `${p.procedimento.nome.toLowerCase()} a fazer`),
    ...(situacao.ausente ? [] : situacao.realizados.map((p) => `${p.procedimento.nome.toLowerCase()} feito`)),
  ]
  return `Dente ${dente}, ${partes.join(', ')}`
}

const POSICOES = [
  'Incisivo central',
  'Incisivo lateral',
  'Canino',
  '1º pré-molar',
  '2º pré-molar',
  '1º molar',
  '2º molar',
  '3º molar',
]

/** 26 → "1º molar superior esquerdo". Decíduos não têm pré-molares: as posições 4 e 5 são molares. */
export function nomeDoDente(dente: number): string {
  const quadrante = Math.floor(dente / 10)
  const posicao = dente % 10
  const deciduo = quadrante >= 5
  const nome = deciduo && posicao >= 4 ? `${posicao - 3}º molar` : POSICOES[posicao - 1]
  const arcada = [1, 2, 5, 6].includes(quadrante) ? 'superior' : 'inferior'
  const lado = [1, 4, 5, 8].includes(quadrante) ? 'direito' : 'esquerdo'
  return `${nome} ${deciduo ? 'decíduo ' : ''}${arcada} ${lado}`
}

export type Denticao = 'permanente' | 'mista' | 'decidua'

/** Pela idade, mas nunca escondendo um dente que tenha registro. */
export function denticaoSugerida(idade: number, dentesComRegistro: number[]): Denticao {
  const pelaIdade: Denticao = idade < 6 ? 'decidua' : idade < 13 ? 'mista' : 'permanente'
  const temDeciduo = dentesComRegistro.some((d) => d >= 50)
  const temPermanente = dentesComRegistro.some((d) => d < 50)
  if (pelaIdade === 'permanente' && temDeciduo) return 'mista'
  if (pelaIdade === 'decidua' && temPermanente) return 'mista'
  return pelaIdade
}
