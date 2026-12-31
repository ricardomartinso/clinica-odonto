package br.dev.ricardomartins.odonto.odontograma;

import br.dev.ricardomartins.odonto.prontuario.ProcedimentoClinicoResponse;
import br.dev.ricardomartins.odonto.prontuario.ProcedimentosPorDente;
import br.dev.ricardomartins.odonto.prontuario.SituacaoDosDentes;
import br.dev.ricardomartins.odonto.prontuario.StatusProcedimento;
import br.dev.ricardomartins.odonto.shared.CondicaoDental;
import br.dev.ricardomartins.odonto.shared.Dente;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.TreeMap;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.stereotype.Component;

/**
 * Projeta o odontograma a partir das fontes de verdade (achados e procedimentos), sem guardar estado
 * próprio: corrigir ou anular qualquer uma delas já se reflete aqui.
 */
@Component
class MapaDentario implements SituacaoDosDentes {

    private final AchadoRepository achados;
    private final ProcedimentosPorDente procedimentos;

    MapaDentario(AchadoRepository achados, ProcedimentosPorDente procedimentos) {
        this.achados = achados;
        this.procedimentos = procedimentos;
    }

    @Override
    public boolean ausente(UUID pacienteId, Dente dente) {
        DenteNoOdontograma situacao = montar(pacienteId).get(dente.codigo());
        return situacao != null && situacao.ausente();
    }

    /** Situação por código FDI, em ordem; só dentes com algum registro vigente. */
    Map<Integer, DenteNoOdontograma> montar(UUID pacienteId) {
        List<ProcedimentoClinicoResponse> vigentes = procedimentos.vigentes(pacienteId);
        Map<UUID, StatusProcedimento> tratamentos = vigentes.stream()
                .collect(Collectors.toMap(ProcedimentoClinicoResponse::id, ProcedimentoClinicoResponse::status));

        Map<Integer, List<AchadoResponse>> achadosPorDente = achados.emAberto(pacienteId).stream()
                .filter(a -> situacaoDoTratamento(a, tratamentos) != StatusProcedimento.REALIZADO)
                .map(a -> AchadoResponse.de(a,
                        situacaoDoTratamento(a, tratamentos) == StatusProcedimento.PLANEJADO ? a.getTratamentoId() : null))
                .collect(Collectors.groupingBy(AchadoResponse::dente));
        Map<Integer, List<ProcedimentoClinicoResponse>> procedimentosPorDente = vigentes.stream()
                .collect(Collectors.groupingBy(ProcedimentoClinicoResponse::dente));

        return Stream.concat(achadosPorDente.keySet().stream(), procedimentosPorDente.keySet().stream())
                .distinct()
                .map(dente -> situacao(dente, achadosPorDente.getOrDefault(dente, List.of()),
                        procedimentosPorDente.getOrDefault(dente, List.of())))
                .collect(Collectors.toMap(DenteNoOdontograma::dente, Function.identity(), (a, b) -> a, TreeMap::new));
    }

    /** Nulo sem tratamento vinculado, ou quando ele foi cancelado/anulado: o achado volta a ficar em aberto. */
    private static StatusProcedimento situacaoDoTratamento(Achado achado, Map<UUID, StatusProcedimento> tratamentos) {
        return achado.getTratamentoId() == null ? null : tratamentos.get(achado.getTratamentoId());
    }

    private static DenteNoOdontograma situacao(int dente, List<AchadoResponse> achados,
            List<ProcedimentoClinicoResponse> procedimentos) {
        List<ProcedimentoClinicoResponse> realizados = procedimentos.stream()
                .filter(p -> p.status() == StatusProcedimento.REALIZADO).toList();
        List<ProcedimentoClinicoResponse> planejados = procedimentos.stream()
                .filter(p -> p.status() == StatusProcedimento.PLANEJADO).toList();

        Optional<LocalDate> perda = ultima(CondicaoDental.AUSENTE, achados, realizados);
        Optional<LocalDate> implante = ultima(CondicaoDental.IMPLANTE, achados, realizados);
        // extração e implante no mesmo dia (implante imediato): o dente não está ausente
        boolean ausente = perda.isPresent() && implante.filter(data -> !data.isBefore(perda.get())).isEmpty();

        // o que havia no dente foi embora com ele
        LocalDate desde = perda.orElse(LocalDate.MIN);
        return new DenteNoOdontograma(dente, ausente,
                achados.stream()
                        .filter(a -> !a.observadoEm().isBefore(desde))
                        .filter(a -> ausente == (a.condicao() == CondicaoDental.AUSENTE))
                        .toList(),
                planejados,
                realizados.stream().filter(p -> !p.realizadoEm().isBefore(desde)).toList());
    }

    private static Optional<LocalDate> ultima(CondicaoDental condicao, List<AchadoResponse> achados,
            List<ProcedimentoClinicoResponse> realizados) {
        return Stream.concat(
                        achados.stream().filter(a -> a.condicao() == condicao).map(AchadoResponse::observadoEm),
                        realizados.stream().filter(p -> p.procedimento().resultado() == condicao)
                                .map(ProcedimentoClinicoResponse::realizadoEm))
                .filter(Objects::nonNull)
                .max(LocalDate::compareTo);
    }
}
