package br.dev.ricardomartins.odonto.prontuario;

import br.dev.ricardomartins.odonto.shared.Dente;
import java.util.UUID;

/**
 * O que o prontuário precisa saber do odontograma para aceitar um procedimento. Implementada pelo módulo
 * {@code odontograma}, que já depende deste: a inversão evita um ciclo entre os dois.
 */
public interface SituacaoDosDentes {

    boolean ausente(UUID pacienteId, Dente dente);
}
