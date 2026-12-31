import { act, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import type { PacienteResponse } from '@/api/tipos'
import { apiFalsa, SENHA } from '@/test/api-falsa'
import { renderizarApp } from '@/test/renderizar'

describe('sessão expirada durante o uso', () => {
  let paciente: PacienteResponse
  beforeEach(() => {
    apiFalsa.entrarComo('DENTISTA')
    paciente = apiFalsa.adicionarPaciente({ nome: 'Joana Prado' })
  })

  const dialogoDeSessao = (screen: ReturnType<typeof renderizarApp>['screen']) =>
    screen.findByRole('dialog', { name: 'Sua sessão expirou' })

  it('ao salvar o atendimento, pede a senha e mantém o que foi digitado', async () => {
    const { screen, usuario, urlAtual } = renderizarApp(`/pacientes/${paciente.id}/atendimento`)
    const texto = await screen.findByLabelText('Evolução')
    await usuario.type(texto, 'Restauração do 26.')

    apiFalsa.expirarSessao()
    await usuario.click(screen.getByRole('button', { name: 'Registrar atendimento' }))

    const dialogo = await dialogoDeSessao(screen)
    await usuario.keyboard('{Escape}')
    await usuario.type(within(dialogo).getByLabelText('Senha'), 'errada')
    await usuario.click(within(dialogo).getByRole('button', { name: 'Continuar' }))
    expect(await within(dialogo).findByText('Senha inválida.')).toBeInTheDocument()

    await usuario.clear(within(dialogo).getByLabelText('Senha'))
    await usuario.type(within(dialogo).getByLabelText('Senha'), SENHA)
    await usuario.click(within(dialogo).getByRole('button', { name: 'Continuar' }))

    await waitFor(() => expect(dialogo).not.toBeInTheDocument())
    expect(urlAtual()).toBe(`/pacientes/${paciente.id}/atendimento`)
    expect(texto).toBeInTheDocument()
    expect(texto).toHaveValue('Restauração do 26.')
    expect(screen.getByText(/nada foi salvo/)).toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Registrar atendimento' }))
    expect(await screen.findByText('Restauração do 26.')).toBeInTheDocument()
  })

  it('numa atualização em segundo plano, não tira a pessoa da página', async () => {
    const { screen, usuario, queryClient } = renderizarApp(`/pacientes/${paciente.id}/editar`)
    const observacoes = await screen.findByLabelText('Observações')
    await usuario.type(observacoes, 'Prefere manhã')

    apiFalsa.expirarSessao()
    await act(() => queryClient.invalidateQueries({ queryKey: ['pacientes'] }))
    const dialogo = await dialogoDeSessao(screen)
    await usuario.type(within(dialogo).getByLabelText('Senha'), `${SENHA}{Enter}`)

    await waitFor(() => expect(dialogo).not.toBeInTheDocument())
    expect(observacoes).toBeInTheDocument()
    expect(observacoes).toHaveValue('Prefere manhã')
  })

  it('por cima de um diálogo aberto, preserva o texto dele', async () => {
    apiFalsa.registrarEvolucao(paciente.id, 'Texto original.')
    const { screen, usuario } = renderizarApp(`/pacientes/${paciente.id}?aba=prontuario`)
    await usuario.click(await screen.findByRole('button', { name: 'Editar' }))
    const texto = await screen.findByLabelText('Evolução')
    await usuario.type(texto, ' Complemento.')

    apiFalsa.expirarSessao()
    await usuario.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    const dialogo = await dialogoDeSessao(screen)
    await usuario.type(within(dialogo).getByLabelText('Senha'), `${SENHA}{Enter}`)

    await waitFor(() => expect(dialogo).not.toBeInTheDocument())
    expect(texto).toHaveValue('Texto original. Complemento.')
    await usuario.click(await screen.findByRole('button', { name: 'Salvar alterações' }))
    expect(await screen.findByText('Texto original. Complemento.')).toBeInTheDocument()
  })

  it('se outra conta entrar em outra aba, não grava em nome dela', async () => {
    const { screen, usuario } = renderizarApp(`/pacientes/${paciente.id}/editar`)
    const observacoes = await screen.findByLabelText('Observações')
    await usuario.type(observacoes, 'Prefere manhã')

    apiFalsa.entrarComo('RECEPCAO')
    await usuario.click(screen.getByRole('button', { name: 'Salvar alterações' }))

    const dialogo = await dialogoDeSessao(screen)
    expect(dialogo).toHaveTextContent('Dra. Helena Duarte')
    expect(apiFalsa.paciente(paciente.id)?.observacoes).toBeNull()
    await usuario.type(within(dialogo).getByLabelText('Senha'), `${SENHA}{Enter}`)
    await waitFor(() => expect(dialogo).not.toBeInTheDocument())
    expect(observacoes).toHaveValue('Prefere manhã')
  })

  it('página que não chegou a carregar é recarregada depois de entrar', async () => {
    const { screen, usuario } = renderizarApp('/pacientes')
    const link = await screen.findByRole('link', { name: 'Joana Prado' })
    apiFalsa.expirarSessao()
    await usuario.click(link)

    const dialogo = await dialogoDeSessao(screen)
    await usuario.type(within(dialogo).getByLabelText('Senha'), `${SENHA}{Enter}`)

    expect(await screen.findByRole('heading', { name: 'Joana Prado' })).toBeInTheDocument()
  })

  it('"Descartar e sair" leva ao login sem deixar dados no cache', async () => {
    const { screen, usuario, queryClient, urlAtual } = renderizarApp(`/pacientes/${paciente.id}/editar`)
    await screen.findByLabelText('Observações')
    apiFalsa.expirarSessao()
    await act(() => queryClient.invalidateQueries({ queryKey: ['pacientes'] }))

    await usuario.click(
      within(await dialogoDeSessao(screen)).getByRole('button', { name: 'Descartar e sair' }),
    )

    await screen.findByRole('button', { name: 'Entrar' })
    expect(urlAtual()).toBe('/login')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(queryClient.getQueriesData({ queryKey: ['pacientes'] })).toHaveLength(0)
  })
})
