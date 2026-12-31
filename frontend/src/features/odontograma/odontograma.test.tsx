import { within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import type { DenteNoOdontograma, PacienteResponse } from '@/api/tipos'
import { apiFalsa } from '@/test/api-falsa'
import { renderizarApp } from '@/test/renderizar'
import { denticaoSugerida, nomeDoDente, paraDesenho } from './condicoes'

let paciente: PacienteResponse

beforeEach(() => {
  apiFalsa.entrarComo('DENTISTA')
  paciente = apiFalsa.adicionarPaciente({ nome: 'Paciente Odontograma' })
})

const abrir = () => renderizarApp(`/pacientes/${paciente.id}?aba=prontuario`)
const envio = (sufixo: string) => apiFalsa.recebidos().find((r) => r.caminho.endsWith(sufixo))

describe('odontograma', () => {
  it('registra um achado tocando no dente e nas faces', async () => {
    const { screen, usuario } = abrir()

    await usuario.click(await screen.findByRole('button', { name: 'Dente 26, sem registros' }))
    const painel = screen.getByRole('region', { name: 'Dente 26' })
    expect(painel).toHaveTextContent('1º molar superior esquerdo')
    expect(painel).toHaveTextContent('Nenhum registro neste dente.')

    await usuario.click(within(painel).getByRole('button', { name: 'Registrar achado' }))
    const dialogo = await screen.findByRole('dialog')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Registrar achado' }))
    expect(await within(dialogo).findByText('Escolha o achado')).toBeInTheDocument()

    await usuario.selectOptions(within(dialogo).getByLabelText('Achado'), 'Cárie')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Registrar achado' }))
    expect(await within(dialogo).findByText('Marque ao menos uma face')).toBeInTheDocument()

    await usuario.click(within(dialogo).getByRole('checkbox', { name: 'Oclusal' }))
    await usuario.click(dialogo.querySelector('[data-face="M"]')!)
    expect(within(dialogo).getByRole('checkbox', { name: 'Mesial' })).toBeChecked()
    await usuario.click(within(dialogo).getByRole('button', { name: 'Registrar achado' }))

    const dente = await screen.findByRole('button', { name: 'Dente 26, cárie' })
    expect(dente.querySelectorAll('[data-marca="achado"]')).toHaveLength(2)
    expect(envio('/achados')?.corpo).toMatchObject({ dente: 26, condicao: 'CARIE', faces: ['O_I', 'M'] })
  })

  it('planeja o tratamento do achado já no dente e nas faces certas', async () => {
    apiFalsa.registrarAchado(paciente.id, { dente: 36, condicao: 'CARIE', faces: ['D', 'O_I'] })
    const { screen, usuario } = abrir()

    await usuario.click(await screen.findByRole('button', { name: 'Dente 36, cárie' }))
    await usuario.click(screen.getByRole('button', { name: 'Planejar tratamento' }))
    const dialogo = await screen.findByRole('dialog')
    const procedimento = await within(dialogo).findByLabelText('Procedimento')
    // só o que se aplica a um dente
    expect(within(procedimento).queryByText('Profilaxia (limpeza)')).not.toBeInTheDocument()
    await usuario.selectOptions(procedimento, 'Restauração em resina composta')
    expect(within(dialogo).getByRole('checkbox', { name: 'Distal' })).toBeChecked()
    await usuario.click(within(dialogo).getByRole('button', { name: 'Adicionar ao plano' }))

    const dente = await screen.findByRole('button', {
      name: 'Dente 36, cárie, restauração em resina composta a fazer',
    })
    expect(dente.querySelectorAll('[data-marca="planejado"]')).toHaveLength(2)
    expect(screen.queryByRole('button', { name: 'Planejar tratamento' })).not.toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Procedimentos planejados' })).toHaveTextContent(
      '36 · Distal, Oclusal',
    )
    expect(envio('/tratamento')?.corpo).toMatchObject({ dente: 36, faces: ['D', 'O_I'] })
  })

  it('anular exige motivo; resolver pede a data', async () => {
    apiFalsa.registrarAchado(paciente.id, { dente: 11, condicao: 'FRATURA' })
    apiFalsa.registrarAchado(paciente.id, { dente: 21, condicao: 'FRATURA' })
    const { screen, usuario } = abrir()

    await usuario.click(await screen.findByRole('button', { name: 'Dente 11, fratura' }))
    const painel = screen.getByRole('region', { name: 'Dente 11' })
    await usuario.click(within(painel).getByRole('button', { name: 'Anular' }))
    let dialogo = await screen.findByRole('dialog')
    await usuario.type(within(dialogo).getByLabelText('Motivo'), 'Dente errado')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Anular achado' }))
    expect(await screen.findByRole('button', { name: 'Dente 11, sem registros' })).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Dente 21, fratura' }))
    await usuario.click(screen.getByRole('button', { name: 'Resolvido' }))
    dialogo = await screen.findByRole('dialog')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Marcar como resolvido' }))
    expect(await screen.findByRole('button', { name: 'Dente 21, sem registros' })).toBeInTheDocument()
  })

  it('num dente ausente só oferece implante como achado e nenhum procedimento por face', async () => {
    apiFalsa.registrarAchado(paciente.id, { dente: 14, condicao: 'AUSENTE' })
    const { screen, usuario } = abrir()

    await usuario.click(await screen.findByRole('button', { name: 'Dente 14, ausente' }))
    await usuario.click(screen.getByRole('button', { name: 'Registrar achado' }))
    const achado = await screen.findByLabelText('Achado')
    expect(
      within(achado)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Selecione…', 'Implante'])
    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }))

    await usuario.click(screen.getByRole('button', { name: 'Planejar no dente 14' }))
    const procedimento = await screen.findByLabelText('Procedimento')
    expect(within(procedimento).queryByText('Restauração em resina composta')).not.toBeInTheDocument()
  })

  it('criança começa na dentição mista e permite trocar', async () => {
    const hoje = new Date()
    const crianca = apiFalsa.adicionarPaciente({
      nome: 'Criança',
      dataNascimento: `${hoje.getFullYear() - 8}-01-01`,
    })
    const { screen, usuario } = renderizarApp(`/pacientes/${crianca.id}?aba=prontuario`)

    expect(await screen.findByRole('button', { name: 'Dente 75, sem registros' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Dente 36, sem registros' })).toBeInTheDocument()
    await usuario.click(screen.getByRole('radio', { name: 'Permanente' }))
    expect(screen.queryByRole('button', { name: 'Dente 75, sem registros' })).not.toBeInTheDocument()
  })

  it('paciente inativo: consulta sem poder alterar', async () => {
    paciente = apiFalsa.adicionarPaciente({ nome: 'Inativo', ativo: false })
    apiFalsa.registrarAchado(paciente.id, { dente: 11, condicao: 'FRATURA' })
    const { screen, usuario } = abrir()

    await usuario.click(await screen.findByRole('button', { name: 'Dente 11, fratura' }))
    expect(screen.queryByRole('button', { name: 'Registrar achado' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Anular' })).not.toBeInTheDocument()
  })
})

describe('regras do desenho', () => {
  const situacao = (parcial: Partial<DenteNoOdontograma>): DenteNoOdontograma => ({
    dente: 16,
    ausente: false,
    achados: [],
    planejados: [],
    realizados: [],
    ...parcial,
  })
  const achado = (condicao: 'CARIE' | 'RESTAURACAO' | 'COROA', faces: ('M' | 'D')[] = []) => ({
    id: condicao,
    dente: 16,
    condicao,
    faces,
    observacao: null,
    observadoEm: '2026-09-01',
    tratamentoPlanejadoId: null,
  })

  it('cárie sobre restauração antiga aparece como problema', () => {
    const desenho = paraDesenho(
      situacao({ achados: [achado('CARIE', ['M']), achado('RESTAURACAO', ['M', 'D']), achado('COROA')] }),
    )
    expect(desenho.faces).toEqual({ M: 'achado', D: 'feito' })
    expect(desenho.coroa).toBe('feito')
  })

  it('dente ausente não desenha o que havia nele', () => {
    expect(paraDesenho(situacao({ ausente: true, achados: [achado('COROA')] })).coroa).toBeUndefined()
  })

  it('nomeia permanentes e decíduos', () => {
    expect(nomeDoDente(48)).toBe('3º molar inferior direito')
    expect(nomeDoDente(65)).toBe('2º molar decíduo superior esquerdo')
    expect(nomeDoDente(83)).toBe('Canino decíduo inferior direito')
  })

  it('a dentição sugerida nunca esconde um dente com registro', () => {
    expect(denticaoSugerida(4, [])).toBe('decidua')
    expect(denticaoSugerida(4, [36])).toBe('mista')
    expect(denticaoSugerida(9, [])).toBe('mista')
    expect(denticaoSugerida(40, [11])).toBe('permanente')
    expect(denticaoSugerida(14, [55])).toBe('mista')
  })
})
