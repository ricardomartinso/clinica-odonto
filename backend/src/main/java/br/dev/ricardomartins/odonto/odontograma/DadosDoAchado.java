package br.dev.ricardomartins.odonto.odontograma;

import br.dev.ricardomartins.odonto.shared.CondicaoDental;
import br.dev.ricardomartins.odonto.shared.DenteValido;
import br.dev.ricardomartins.odonto.shared.Face;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.Set;
import org.springframework.lang.Nullable;

/** Condição observada no exame. Dente em notação FDI; faces só para cárie e restauração. */
public record DadosDoAchado(
        @NotNull @DenteValido Integer dente,
        @NotNull CondicaoDental condicao,
        @Nullable Set<Face> faces,
        @NotNull LocalDate observadoEm,
        @Size(max = 500) @Nullable String observacao) {
}
