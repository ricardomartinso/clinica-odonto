import { queryOptions } from '@tanstack/react-query'
import { requisitar } from '@/api/cliente'
import type {
  Achado,
  DadosDoAchado,
  DadosDoProcedimento,
  Odontograma,
  ProcedimentoClinico,
} from '@/api/tipos'
import { chavesProntuario, useMutacaoDoProntuario } from '@/features/prontuario/api'

const base = (pacienteId: string) => `/api/pacientes/${pacienteId}/odontograma`

/** Fica sob a chave do prontuário: planejar, atender ou anular também atualiza o odontograma. */
export const consultaOdontograma = (pacienteId: string) =>
  queryOptions({
    queryKey: [...chavesProntuario.doPaciente(pacienteId), 'odontograma'] as const,
    queryFn: async () => (await requisitar<Odontograma>(base(pacienteId))).dados,
  })

export const useRegistrarAchado = (pacienteId: string) =>
  useMutacaoDoProntuario(pacienteId, (dados: DadosDoAchado) =>
    requisitar<Achado>(`${base(pacienteId)}/achados`, { method: 'POST', corpo: dados }),
  )

/** O tratamento fica vinculado ao achado, que some do odontograma quando ele for realizado. */
export const usePlanejarTratamento = (pacienteId: string) =>
  useMutacaoDoProntuario(pacienteId, ({ id, dados }: { id: string; dados: DadosDoProcedimento }) =>
    requisitar<ProcedimentoClinico>(`${base(pacienteId)}/achados/${id}/tratamento`, {
      method: 'POST',
      corpo: dados,
    }),
  )

export const useResolverAchado = (pacienteId: string) =>
  useMutacaoDoProntuario(pacienteId, ({ id, resolvidoEm }: { id: string; resolvidoEm: string }) =>
    requisitar<void>(`${base(pacienteId)}/achados/${id}/resolver`, {
      method: 'POST',
      corpo: { resolvidoEm },
    }),
  )

export const useAnularAchado = (pacienteId: string) =>
  useMutacaoDoProntuario(pacienteId, ({ id, motivo }: { id: string; motivo: string }) =>
    requisitar<void>(`${base(pacienteId)}/achados/${id}/anular`, { method: 'POST', corpo: { motivo } }),
  )
