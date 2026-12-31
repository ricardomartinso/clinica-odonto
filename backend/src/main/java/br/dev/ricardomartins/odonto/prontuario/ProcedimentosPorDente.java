package br.dev.ricardomartins.odonto.prontuario;

import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Component;

/** Procedimentos vigentes (planejados e realizados) que se aplicam a um dente, para montar o odontograma. */
@Component
public class ProcedimentosPorDente {

    private final ProcedimentoClinicoRepository procedimentos;

    ProcedimentosPorDente(ProcedimentoClinicoRepository procedimentos) {
        this.procedimentos = procedimentos;
    }

    public List<ProcedimentoClinicoResponse> vigentes(UUID pacienteId) {
        return procedimentos.porDente(pacienteId, Set.of(StatusProcedimento.PLANEJADO, StatusProcedimento.REALIZADO))
                .stream().map(ProcedimentoClinicoResponse::de).toList();
    }
}
