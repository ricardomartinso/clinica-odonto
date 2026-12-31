package br.dev.ricardomartins.odonto.shared;

/**
 * Condição de um dente no odontograma: observada no exame (achado) ou deixada por um procedimento
 * realizado (ex.: exodontia → {@link #AUSENTE}).
 */
public enum CondicaoDental {
    CARIE(true),
    FRATURA(false),
    RESTAURACAO(true),
    SELANTE(false),
    ENDODONTIA(false),
    COROA(false),
    IMPLANTE(false),
    AUSENTE(false);

    private final boolean porFace;

    CondicaoDental(boolean porFace) {
        this.porFace = porFace;
    }

    /** Condições por face exigem ao menos uma; as demais valem para o dente inteiro. */
    public boolean porFace() {
        return porFace;
    }
}
