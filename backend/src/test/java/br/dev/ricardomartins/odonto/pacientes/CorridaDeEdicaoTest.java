package br.dev.ricardomartins.odonto.pacientes;

import static br.dev.ricardomartins.odonto.acesso.UsuariosDeTeste.como;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import br.dev.ricardomartins.odonto.Csrf;
import br.dev.ricardomartins.odonto.TesteDeIntegracao;
import br.dev.ricardomartins.odonto.acesso.UsuarioAutenticado;
import br.dev.ricardomartins.odonto.acesso.UsuariosDeTeste;
import com.jayway.jsonpath.JsonPath;
import java.time.LocalDate;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Reproduz a corrida que a conferência do If-Match sozinha não pega: duas edições leem a mesma versão,
 * as duas passam pela conferência, e só o {@code @Version} (UPDATE ... WHERE versao = ?) barra a segunda.
 *
 * <pre>
 * 1ª pessoa (thread do teste)             2ª pessoa (outra thread, via HTTP)
 * BEGIN; SELECT → versão 0; confere ✓
 * UPDATE ... WHERE versao = 0  (trava a linha, sem commit)
 *                                         BEGIN; SELECT → versão 0; confere ✓
 *                                         UPDATE ... WHERE versao = 0  ⏸ espera a trava
 * COMMIT  ──────────────────────────────▶ reavalia WHERE contra a versão 1 → 0 linhas
 *                                         ObjectOptimisticLockingFailureException → 409
 * </pre>
 */
class CorridaDeEdicaoTest extends TesteDeIntegracao {

    @Autowired
    private PacienteService pacientes;

    @Autowired
    private TransactionTemplate transacao;

    @AfterEach
    void tearDown() {
        limparBanco();
    }

    @Test
    void edicaoQuePassouPelaConferenciaEhBarradaPeloVersion() throws Exception {
        UsuarioAutenticado recepcao = new UsuariosDeTeste(jdbc).recepcao();
        UUID id = cadastrarPaciente(recepcao); // versão 0
        ExecutorService segundaPessoa = Executors.newSingleThreadExecutor();

        try {
            Future<MvcResult> edicaoDaSegunda = transacao.execute(status -> {
                // 1ª pessoa: o service entra NESTA transação (propagação REQUIRED) e o flush já executa
                // o UPDATE. A linha fica travada com a versão 1, ainda sem commit.
                pacientes.atualizar(id, 0, dados("Primeira Edição"));

                // 2ª pessoa: mesmo If-Match "0", por HTTP, em outra thread e outra conexão. Como a
                // transação acima não fez commit, ela ainda lê a versão 0 e passa pela conferência.
                Future<MvcResult> segunda = segundaPessoa.submit(() -> mvc.perform(
                                put("/api/pacientes/{id}", id).with(como(recepcao)).with(Csrf.token())
                                        .header(HttpHeaders.IF_MATCH, "\"0\"")
                                        .contentType(MediaType.APPLICATION_JSON)
                                        .content(json("Segunda Edição")))
                        .andReturn());

                esperarUpdateBloqueado();
                return segunda;
            }); // ← commit da 1ª: o UPDATE da 2ª acorda, reavalia "WHERE versao = 0" e afeta 0 linhas

            MvcResult resposta = edicaoDaSegunda.get(10, TimeUnit.SECONDS);
            String corpo = resposta.getResponse().getContentAsString();

            assertThat(resposta.getResponse().getStatus()).isEqualTo(409);
            assertThat((String) JsonPath.read(corpo, "$.detail"))
                    .isEqualTo("O registro foi alterado por outra pessoa. Confira a versão atual e tente novamente.");
            assertThat(corpo).doesNotContain("\"erros\""); // não é problema de um campo (ex.: CPF)
            assertThat(jdbc.queryForMap("select nome, versao from paciente where id = ?", id))
                    .containsEntry("nome", "Primeira Edição") // a 1ª não foi sobrescrita
                    .containsEntry("versao", 1L);
        } finally {
            segundaPessoa.shutdownNow();
        }
    }

    /**
     * Espera o Postgres mostrar uma sessão parada aguardando lock num UPDATE de paciente: só então a corrida
     * está montada. Um sleep fixo deixaria o teste instável (se a 2ª atrasasse, viraria o caso sequencial, 412).
     */
    private void esperarUpdateBloqueado() {
        for (int tentativa = 0; tentativa < 100; tentativa++) {
            // Dentro de uma transação o Postgres congela o retrato do pg_stat_activity; sem limpar, a
            // consulta repetiria o primeiro resultado para sempre.
            jdbc.execute("select pg_stat_clear_snapshot()");
            Integer bloqueadas = jdbc.queryForObject("""
                    select count(*) from pg_stat_activity
                    where wait_event_type = 'Lock' and query ilike 'update paciente%'
                    """, Integer.class);
            if (bloqueadas != null && bloqueadas > 0) {
                return;
            }
            try {
                Thread.sleep(50);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IllegalStateException(e);
            }
        }
        throw new AssertionError("A segunda edição não chegou a esperar a trava da linha.");
    }

    private UUID cadastrarPaciente(UsuarioAutenticado usuario) throws Exception {
        String resposta = mvc.perform(post("/api/pacientes").with(como(usuario)).with(Csrf.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("Nome Original")))
                .andReturn().getResponse().getContentAsString();
        return UUID.fromString(JsonPath.read(resposta, "$.id"));
    }

    private static DadosDoPaciente dados(String nome) {
        return new DadosDoPaciente(nome, null, LocalDate.of(1985, 3, 20), null, "11987654321", null, null, null,
                null);
    }

    private static String json(String nome) {
        return """
                {"nome": "%s", "dataNascimento": "1985-03-20", "celular": "11987654321"}
                """.formatted(nome);
    }
}
