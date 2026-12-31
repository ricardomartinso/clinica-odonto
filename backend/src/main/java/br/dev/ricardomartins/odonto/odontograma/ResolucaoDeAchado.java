package br.dev.ricardomartins.odonto.odontograma;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/** Achado que deixou de existir sem um procedimento vinculado (ex.: tratado em outra clínica). */
public record ResolucaoDeAchado(@NotNull LocalDate resolvidoEm) {
}
