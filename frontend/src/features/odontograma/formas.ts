/** Contornos com a raiz para cima (arcada superior); a inferior é espelhada. Colo do dente em y = 54. */
const FORMAS = {
  incisivo: {
    largura: 38,
    coroa: 'M10 54C7 64 6 78 7 86Q7 90 11 90L27 90Q31 90 31 86C32 78 31 64 28 54Q19 48 10 54Z',
    raiz: 'M10 54C11 38 14 20 19 10C24 20 27 38 28 54Q19 48 10 54Z',
    canais: 'M19 58V18',
  },
  canino: {
    largura: 40,
    coroa: 'M11 54C7 64 6 74 8 80L18 90Q20 92 22 90L32 80C34 74 33 64 29 54Q20 47 11 54Z',
    raiz: 'M11 54C12 34 15 14 20 4C25 14 28 34 29 54Q20 47 11 54Z',
    canais: 'M20 58V12',
  },
  premolar: {
    largura: 44,
    coroa: 'M11 54C6 62 5 74 8 82Q10 88 16 87L22 83L28 87Q34 88 36 82C39 74 38 62 33 54Q22 48 11 54Z',
    raiz: 'M11 54C13 38 17 20 22 10C27 20 31 38 33 54Q22 48 11 54Z',
    canais: 'M22 58V18',
  },
  molarSuperior: {
    largura: 58,
    coroa: 'M10 54C4 62 3 74 6 82Q9 89 17 87L29 83L41 87Q49 89 52 82C55 74 54 62 48 54Q29 47 10 54Z',
    raiz: 'M10 54C9 40 8 24 13 10C19 16 21 32 24 42Q26 24 29 14Q32 24 34 42C37 32 39 16 45 10C50 24 49 40 48 54Q29 47 10 54Z',
    canais: 'M29 60V22M29 60Q17 48 14 18M29 60Q41 48 44 18',
  },
  molarInferior: {
    largura: 58,
    coroa: 'M10 54C4 62 3 74 6 82Q9 89 17 87L29 83L41 87Q49 89 52 82C55 74 54 62 48 54Q29 47 10 54Z',
    raiz: 'M10 54C9 38 10 22 15 8C22 18 25 34 29 44C33 34 36 18 43 8C48 22 49 38 48 54Q29 47 10 54Z',
    canais: 'M29 60Q19 46 16 16M29 60Q39 46 42 16',
  },
}
export const ALTURA = 92

export const ehSuperior = (dente: number) => [1, 2, 5, 6].includes(Math.floor(dente / 10))
/** Lado direito do paciente, desenhado à esquerda. */
export const ladoDireito = (dente: number) => [1, 4, 5, 8].includes(Math.floor(dente / 10))

export function formaDo(dente: number) {
  const posicao = dente % 10
  if (posicao <= 2) return FORMAS.incisivo
  if (posicao === 3) return FORMAS.canino
  if (dente < 50 && posicao <= 5) return FORMAS.premolar
  return ehSuperior(dente) ? FORMAS.molarSuperior : FORMAS.molarInferior
}

/** Dentes vizinhos com larguras proporcionais ficam na mesma escala. */
export const larguraDo = (dente: number) => formaDo(dente).largura
