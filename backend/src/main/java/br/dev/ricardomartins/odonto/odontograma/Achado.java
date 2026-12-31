package br.dev.ricardomartins.odonto.odontograma;

import br.dev.ricardomartins.odonto.shared.CondicaoDental;
import br.dev.ricardomartins.odonto.shared.Dente;
import br.dev.ricardomartins.odonto.shared.EntidadeBase;
import br.dev.ricardomartins.odonto.shared.Faces;
import br.dev.ricardomartins.odonto.shared.RegraDeNegocioException;
import br.dev.ricardomartins.odonto.shared.UuidV7;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import org.hibernate.envers.Audited;

/**
 * Condição de um dente observada no exame. Nunca é apagada: deixa de valer quando o tratamento vinculado
 * é realizado, quando é marcada como resolvida ou quando é anulada (erro de registro).
 */
@Entity
@Table(name = "achado")
@Audited
class Achado extends EntidadeBase {

    private UUID pacienteId;

    private Dente dente;

    @Enumerated(EnumType.STRING)
    private CondicaoDental condicao;

    private Faces faces;

    private String observacao;

    private LocalDate observadoEm;

    private UUID registradoPor;

    private UUID tratamentoId;

    private LocalDate resolvidoEm;

    private Instant anuladoEm;

    private UUID anuladoPor;

    private String motivoAnulacao;

    protected Achado() {
        // exigido pelo JPA
    }

    Achado(UUID pacienteId, Dente dente, CondicaoDental condicao, Faces faces, String observacao,
            LocalDate observadoEm, UUID registradoPor, LocalDate hoje) {
        super(UuidV7.gerar());
        if (condicao.porFace() == faces.vazio()) {
            throw new RegraDeNegocioException(condicao.porFace()
                    ? "Marque ao menos uma face para este achado."
                    : "Este achado vale para o dente inteiro: não informe faces.");
        }
        exigirDataPassada(observadoEm, hoje);
        this.pacienteId = pacienteId;
        this.dente = dente;
        this.condicao = condicao;
        this.faces = faces;
        this.observacao = observacao;
        this.observadoEm = observadoEm;
        this.registradoPor = registradoPor;
    }

    void vincularTratamento(UUID procedimentoClinicoId) {
        this.tratamentoId = procedimentoClinicoId;
    }

    void resolver(LocalDate data, LocalDate hoje) {
        exigirDataPassada(data, hoje);
        if (data.isBefore(observadoEm)) {
            throw new RegraDeNegocioException("A resolução não pode ser anterior à observação do achado.");
        }
        this.resolvidoEm = data;
    }

    void anular(String motivo, UUID usuarioId, Instant agora) {
        this.anuladoEm = agora;
        this.anuladoPor = usuarioId;
        this.motivoAnulacao = motivo;
    }

    /** Mesma condição já registrada no dente (e, quando por face, em alguma das mesmas faces). */
    boolean repete(CondicaoDental outraCondicao, Faces outrasFaces) {
        return condicao == outraCondicao
                && (!condicao.porFace() || faces.valores().stream().anyMatch(outrasFaces.valores()::contains));
    }

    private static void exigirDataPassada(LocalDate data, LocalDate hoje) {
        if (data.isAfter(hoje)) {
            throw new RegraDeNegocioException("A data não pode estar no futuro.");
        }
    }

    UUID getPacienteId() {
        return pacienteId;
    }

    Dente getDente() {
        return dente;
    }

    CondicaoDental getCondicao() {
        return condicao;
    }

    Faces getFaces() {
        return faces;
    }

    String getObservacao() {
        return observacao;
    }

    LocalDate getObservadoEm() {
        return observadoEm;
    }

    UUID getTratamentoId() {
        return tratamentoId;
    }
}
