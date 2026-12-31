package br.dev.ricardomartins.odonto.odontograma;

import br.dev.ricardomartins.odonto.shared.CondicaoDental;
import br.dev.ricardomartins.odonto.shared.Face;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.lang.Nullable;

public record AchadoResponse(
        UUID id,
        int dente,
        CondicaoDental condicao,
        List<Face> faces,
        @Nullable String observacao,
        LocalDate observadoEm,
        /** Procedimento planejado para tratar este achado, se houver. */
        @Nullable UUID tratamentoPlanejadoId) {

    static AchadoResponse de(Achado a, @Nullable UUID tratamentoPlanejadoId) {
        return new AchadoResponse(a.getId(), a.getDente().codigo(), a.getCondicao(), a.getFaces().ordenadas(),
                a.getObservacao(), a.getObservadoEm(), tratamentoPlanejadoId);
    }
}
