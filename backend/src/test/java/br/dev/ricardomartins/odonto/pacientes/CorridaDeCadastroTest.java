package br.dev.ricardomartins.odonto.pacientes;

import static br.dev.ricardomartins.odonto.acesso.UsuariosDeTeste.como;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import br.dev.ricardomartins.odonto.Csrf;
import br.dev.ricardomartins.odonto.TesteDeIntegracao;
import br.dev.ricardomartins.odonto.acesso.UsuarioAutenticado;
import br.dev.ricardomartins.odonto.acesso.UsuariosDeTeste;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDate;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Dois cadastros simultâneos com o mesmo CPF: o segundo não enxerga o primeiro (ainda sem commit), passa
 * pela conferência de duplicidade e só é barrado pelo índice único. O erro do Postgres traz o CPF no
 * "Detail" ("Key (cpf)=(...) already exists"), que não pode chegar aos logs.
 */
class CorridaDeCadastroTest extends TesteDeIntegracao {

    private static final String CPF = "10433218100";

    @Autowired
    private PacienteService pacientes;

    @Autowired
    private TransactionTemplate transacao;

    @AfterEach
    void tearDown() {
        limparBanco();
    }

    @Test
    @ExtendWith(OutputCaptureExtension.class)
    void cpfDuplicadoBarradoPeloBancoNaoApareceNosLogs(CapturedOutput saida) throws Exception {
        UsuarioAutenticado recepcao = new UsuariosDeTeste(jdbc).recepcao();
        ExecutorService segundaPessoa = Executors.newSingleThreadExecutor();
        try {
            Future<MvcResult> segundoCadastro = transacao.execute(status -> {
                pacientes.cadastrar(new DadosDoPaciente("Primeiro Cadastro", null, LocalDate.of(1985, 3, 20), CPF,
                        "11987654321", null, null, null, null));
                Future<MvcResult> segundo = segundaPessoa.submit(() -> mvc.perform(
                                post("/api/pacientes").with(como(recepcao)).with(Csrf.token())
                                        .contentType(MediaType.APPLICATION_JSON)
                                        .content("""
                                                {"nome": "Segundo Cadastro", "dataNascimento": "1985-03-20",
                                                 "cpf": "%s", "celular": "11987654321"}
                                                """.formatted(CPF)))
                        .andReturn());
                esperarInsertBloqueado();
                return segundo;
            });

            MvcResult resposta = segundoCadastro.get(10, TimeUnit.SECONDS);

            assertThat(resposta.getResponse().getStatus()).isEqualTo(409);
            assertThat(resposta.getResponse().getContentAsString(StandardCharsets.UTF_8))
                    .contains("Já existe um paciente cadastrado com este CPF.", "\"campo\":\"cpf\"")
                    .doesNotContain(CPF);
            assertThat(saida.getAll())
                    .contains("uk_paciente_cpf") // a causa continua identificável
                    .doesNotContain(CPF);
        } finally {
            segundaPessoa.shutdownNow();
        }
    }

    /** Só depois que o segundo INSERT espera pelo primeiro a corrida está montada. */
    private void esperarInsertBloqueado() {
        for (int tentativa = 0; tentativa < 100; tentativa++) {
            // dentro da transação o Postgres congela o retrato do pg_stat_activity
            jdbc.execute("select pg_stat_clear_snapshot()");
            Integer bloqueados = jdbc.queryForObject("""
                    select count(*) from pg_stat_activity
                    where wait_event_type = 'Lock' and query ilike 'insert into paciente%'
                    """, Integer.class);
            if (bloqueados != null && bloqueados > 0) {
                return;
            }
            try {
                Thread.sleep(Duration.ofMillis(50));
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IllegalStateException(e);
            }
        }
        throw new AssertionError("O segundo cadastro não chegou a esperar pelo primeiro.");
    }
}
