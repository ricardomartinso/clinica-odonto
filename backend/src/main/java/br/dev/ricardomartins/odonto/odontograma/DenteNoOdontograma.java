package br.dev.ricardomartins.odonto.odontograma;

import br.dev.ricardomartins.odonto.prontuario.ProcedimentoClinicoResponse;
import java.util.List;

/** Situação atual de um dente. O que aconteceu antes de uma perda do dente não aparece mais. */
public record DenteNoOdontograma(
        int dente,
        boolean ausente,
        List<AchadoResponse> achados,
        List<ProcedimentoClinicoResponse> planejados,
        List<ProcedimentoClinicoResponse> realizados) {
}
