package br.dev.ricardomartins.odonto.prontuario;

import br.dev.ricardomartins.odonto.shared.CondicaoDental;
import java.util.UUID;
import org.springframework.lang.Nullable;

public record ProcedimentoDoCatalogo(
        UUID id,
        String nome,
        Abrangencia abrangencia,
        /** Condição que o procedimento deixa no dente quando realizado. */
        @Nullable CondicaoDental resultado) {

    static ProcedimentoDoCatalogo de(Procedimento procedimento) {
        return new ProcedimentoDoCatalogo(procedimento.getId(), procedimento.getNome(),
                procedimento.getAbrangencia(), procedimento.getResultado());
    }
}
