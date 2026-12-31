import { describe, expect, it } from 'vitest'
import { achatar, compararEdicoes } from './edicao-concorrente'

describe('edição concorrente', () => {
  it('separa o que só a outra pessoa mudou do que as duas mudaram', () => {
    const base = { nome: 'Ana', cep: '1', email: 'a', uf: 'SP' }
    expect(
      compararEdicoes(
        base,
        { ...base, nome: 'Ana B', uf: 'RJ' },
        { ...base, nome: 'Ana C', cep: '2', uf: 'RJ' },
      ),
    ).toEqual({ incluidos: ['cep'], conflitos: ['nome'] })
  })

  it('um conflito pendente continua listado quando chega outra versão', () => {
    const v1 = { nome: 'Ana C', cep: '1' }
    expect(
      compararEdicoes(
        v1,
        { nome: 'Ana B', cep: '1' },
        { nome: 'Ana C', cep: '2' },
        {
          incluidos: [],
          conflitos: ['nome'],
        },
      ),
    ).toEqual({ incluidos: ['cep'], conflitos: ['nome'] })
  })

  it('identifica campos aninhados pelo caminho usado no formulário', () => {
    expect(achatar({ nome: 'Ana', endereco: { cep: '1' } })).toEqual({ nome: 'Ana', 'endereco.cep': '1' })
  })
})
