import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiFalsa, servidor } from '@/test/api-falsa'
import { renderizarApp } from '@/test/renderizar'

describe('anamnese', () => {
  it('dentista registra respostas; "não informado" segue como null', async () => {
    apiFalsa.entrarComo('DENTISTA')
    const paciente = apiFalsa.adicionarPaciente({ nome: 'Paciente Anamnese' })
    const { screen, usuario } = renderizarApp(`/pacientes/${paciente.id}`)

    await usuario.click(await screen.findByRole('link', { name: 'Registrar anamnese' }))
    const alergia = await screen.findByRole('radiogroup', { name: 'Possui alguma alergia?' })
    await usuario.click(opcao(alergia, 'Sim'))
    await usuario.click(opcao(screen.getByRole('radiogroup', { name: 'Tem diabetes?' }), 'Não'))
    await usuario.type(screen.getByLabelText('Alérgico a'), 'Penicilina')
    await usuario.click(screen.getByRole('button', { name: 'Salvar anamnese' }))

    expect(await screen.findByRole('list', { name: 'Alertas clínicos' })).toHaveTextContent('Alergia')
    const envio = apiFalsa.recebidos().find((r) => r.metodo === 'PUT')
    expect(envio?.ifMatch).toBeNull()
    expect(envio?.corpo).toMatchObject({
      alergico: true,
      alergiasDescricao: 'Penicilina',
      diabetes: false,
      hipertensao: null,
      semanasGestacao: null,
    })
  })

  it('se outro dentista registrar primeiro, junta as respostas em vez de perder as digitadas', async () => {
    apiFalsa.entrarComo('DENTISTA')
    const paciente = apiFalsa.adicionarPaciente({ nome: 'Paciente Anamnese' })
    const { screen, usuario } = renderizarApp(`/pacientes/${paciente.id}/anamnese`)
    await usuario.type(await screen.findByLabelText('Observações'), 'Relata ansiedade')
    const diabetes = screen.getByRole('radiogroup', { name: 'Tem diabetes?' })
    await usuario.click(opcao(diabetes, 'Não'))

    apiFalsa.definirAnamnese(paciente.id, ['ALERGIA', 'DIABETES'], {
      alergico: true,
      alergiasDescricao: 'Penicilina',
      diabetes: true,
    })
    await usuario.click(screen.getByRole('button', { name: 'Salvar anamnese' }))

    expect(await screen.findByText('Valor atual: Sim')).toBeInTheDocument()
    expect(screen.getByLabelText('Alérgico a')).toHaveValue('Penicilina')
    expect(screen.getByLabelText('Observações')).toHaveValue('Relata ansiedade')
    expect(opcao(diabetes, 'Não')).toBeChecked()

    await usuario.click(screen.getByRole('button', { name: 'Usar o valor atual de Tem diabetes?' }))
    await usuario.click(screen.getByRole('button', { name: 'Salvar anamnese' }))

    expect(await screen.findByRole('list', { name: 'Alertas clínicos' })).toHaveTextContent('Diabetes')
    expect(apiFalsa.recebidos().findLast((r) => r.metodo === 'PUT')).toMatchObject({
      ifMatch: '"0"',
      corpo: {
        alergico: true,
        alergiasDescricao: 'Penicilina',
        diabetes: true,
        observacoes: 'Relata ansiedade',
      },
    })
  })

  it('exige descrição quando há alergia', async () => {
    apiFalsa.entrarComo('DENTISTA')
    const paciente = apiFalsa.adicionarPaciente({ nome: 'Paciente Anamnese' })
    const { screen, usuario } = renderizarApp(`/pacientes/${paciente.id}/anamnese`)

    await usuario.click(
      opcao(await screen.findByRole('radiogroup', { name: 'Possui alguma alergia?' }), 'Sim'),
    )
    await usuario.click(screen.getByRole('button', { name: 'Salvar anamnese' }))

    expect(await screen.findByText('Informe a quais substâncias')).toBeInTheDocument()
    expect(apiFalsa.recebidos().filter((r) => r.metodo === 'PUT')).toHaveLength(0)
  })

  it('anamnese salva sem respostas não é apresentada como "nenhum alerta"', async () => {
    apiFalsa.entrarComo('DENTISTA')
    const paciente = apiFalsa.adicionarPaciente({ nome: 'Paciente Anamnese' })
    const { screen, usuario } = renderizarApp(`/pacientes/${paciente.id}/anamnese`)

    await usuario.click(await screen.findByRole('button', { name: 'Salvar anamnese' }))

    expect(await screen.findByText(/Sem resposta na anamnese.*Alergia, Anticoagulante/)).toBeInTheDocument()
    expect(screen.queryByText('Nenhum alerta clínico.')).not.toBeInTheDocument()
  })

  it('só afirma "nenhum alerta" quando todas as perguntas de alerta foram respondidas', async () => {
    apiFalsa.entrarComo('DENTISTA')
    const paciente = apiFalsa.adicionarPaciente({ nome: 'Paciente Anamnese' })
    const { screen, usuario } = renderizarApp(`/pacientes/${paciente.id}/anamnese`)

    // "É fumante?" fica sem resposta: não gera alerta, então não é pendência
    const fumante = await screen.findByRole('radiogroup', { name: 'É fumante?' })
    for (const grupo of screen.getAllByRole('radiogroup')) {
      if (grupo !== fumante) await usuario.click(opcao(grupo, 'Não'))
    }
    await usuario.click(screen.getByRole('button', { name: 'Salvar anamnese' }))

    expect(await screen.findByText('Nenhum alerta clínico.')).toBeInTheDocument()
    expect(screen.queryByText(/Sem resposta na anamnese/)).not.toBeInTheDocument()
  })

  it('falha ao carregar é avisada no prontuário e não vira "ainda não registrada" no cadastro', async () => {
    apiFalsa.entrarComo('DENTISTA')
    const paciente = apiFalsa.adicionarPaciente({ nome: 'Paciente Anamnese' })
    servidor.use(
      http.get('*/api/pacientes/:id/anamnese', () => HttpResponse.json({ status: 500 }, { status: 500 })),
    )
    const { screen, usuario } = renderizarApp(`/pacientes/${paciente.id}`)

    expect(await screen.findByText('Não foi possível carregar a anamnese.')).toBeInTheDocument()
    expect(screen.queryByText('Ainda não registrada.')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Registrar anamnese' })).not.toBeInTheDocument()

    await usuario.click(screen.getByRole('tab', { name: 'Prontuário' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os alertas clínicos',
    )
  })

  it('recepção que acessa a URL da anamnese volta para o detalhe', async () => {
    apiFalsa.entrarComo('RECEPCAO')
    const paciente = apiFalsa.adicionarPaciente({ nome: 'Paciente Anamnese' })
    const { screen, urlAtual } = renderizarApp(`/pacientes/${paciente.id}/anamnese`)

    await screen.findByRole('heading', { name: 'Paciente Anamnese' })
    expect(urlAtual()).toBe(`/pacientes/${paciente.id}`)
  })
})

/** O botão de rádio da opção ("Sim", "Não", "Não informado") dentro do grupo da pergunta. */
function opcao(grupo: HTMLElement, texto: string): HTMLElement {
  const rotulo = [...grupo.querySelectorAll('label')].find((l) => l.textContent?.trim() === texto)
  return rotulo!.querySelector('button')!
}
