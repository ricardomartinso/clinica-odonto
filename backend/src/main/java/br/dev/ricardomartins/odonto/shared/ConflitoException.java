package br.dev.ricardomartins.odonto.shared;

/**
 * Resulta em 409: o valor de um campo conflita com outro registro (duplicidade). O campo segue na
 * resposta, em {@code erros}, para o cliente não precisar deduzir a causa pelo status.
 * A mensagem é exibida ao cliente: não incluir dados pessoais.
 */
public class ConflitoException extends RuntimeException {

    private final String campo;

    public ConflitoException(String campo, String mensagem) {
        super(mensagem);
        this.campo = campo;
    }

    public String getCampo() {
        return campo;
    }
}
