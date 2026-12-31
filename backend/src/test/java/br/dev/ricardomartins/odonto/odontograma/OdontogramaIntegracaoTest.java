package br.dev.ricardomartins.odonto.odontograma;

import static br.dev.ricardomartins.odonto.acesso.UsuariosDeTeste.como;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.dev.ricardomartins.odonto.Csrf;
import br.dev.ricardomartins.odonto.TesteDeIntegracao;
import br.dev.ricardomartins.odonto.acesso.UsuarioAutenticado;
import br.dev.ricardomartins.odonto.acesso.UsuariosDeTeste;
import com.jayway.jsonpath.JsonPath;
import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class OdontogramaIntegracaoTest extends TesteDeIntegracao {

    private static final String RADIOGRAFIA = "01920000-0000-7000-8000-000000000011"; // DENTE, sem resultado
    private static final String EXODONTIA = "01920000-0000-7000-8000-000000000013"; // DENTE → AUSENTE
    private static final String IMPLANTE = "01920000-0000-7000-8000-000000000018"; // DENTE → IMPLANTE
    private static final String RESTAURACAO = "01920000-0000-7000-8000-000000000019"; // FACE → RESTAURACAO

    private static final LocalDate HOJE = LocalDate.now(ZoneId.of("America/Sao_Paulo"));

    private UsuarioAutenticado dentista;
    private UsuarioAutenticado recepcao;
    private String pacienteId;

    @BeforeEach
    void setUp() throws Exception {
        UsuariosDeTeste usuarios = new UsuariosDeTeste(jdbc);
        dentista = usuarios.dentista();
        recepcao = usuarios.recepcao();
        pacienteId = criarPaciente();
    }

    @AfterEach
    void tearDown() {
        limparBanco();
    }

    @Test
    void recepcaoNaoAcessa() throws Exception {
        mvc.perform(get(url("")).with(como(recepcao))).andExpect(status().isForbidden());
        enviar(post(url("/achados")), recepcao, achado(16, "CARIE", "[\"M\"]", HOJE)).andExpect(status().isForbidden());
    }

    @Test
    void todoProcedimentoDoCatalogoQueMudaODenteTemResultado() {
        assertThat(jdbc.queryForList("select nome from procedimento where resultado is null and abrangencia in "
                + "('DENTE', 'FACE')", String.class))
                .containsExactlyInAnyOrder("Radiografia periapical", "Pulpotomia");
    }

    @Nested
    class Achados {

        @Test
        void registraEMostraSoOsDentesComRegistroEmOrdemFdi() throws Exception {
            registrar(achado(26, "CARIE", "[\"O_I\", \"M\"]", HOJE))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.faces", contains("M", "O_I")))
                    .andExpect(jsonPath("$.tratamentoPlanejadoId").value(nullValue()));
            registrar(achado(11, "COROA", null, HOJE)).andExpect(status().isCreated());

            odontograma()
                    .andExpect(jsonPath("$.dentes[*].dente", contains(11, 26)))
                    .andExpect(jsonPath("$.dentes[1].achados[0].condicao").value("CARIE"))
                    .andExpect(jsonPath("$.dentes[1].ausente").value(false));
        }

        @Test
        void validaFacesDataEDente() throws Exception {
            registrar(achado(16, "CARIE", null, HOJE))
                    .andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.detail").value("Marque ao menos uma face para este achado."));
            registrar(achado(16, "COROA", "[\"M\"]", HOJE)).andExpect(status().isUnprocessableEntity());
            registrar(achado(16, "COROA", null, HOJE.plusDays(1))).andExpect(status().isUnprocessableEntity());
            registrar(achado(19, "COROA", null, HOJE))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.erros[0].campo").value("dente"));
            odontograma().andExpect(jsonPath("$.dentes", empty()));
        }

        @Test
        void naoRepeteOMesmoAchadoMasAceitaOutraFace() throws Exception {
            registrar(achado(16, "CARIE", "[\"M\"]", HOJE)).andExpect(status().isCreated());
            registrar(achado(16, "CARIE", "[\"M\", \"D\"]", HOJE))
                    .andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.detail").value("Este achado já está registrado no dente 16."));
            registrar(achado(16, "CARIE", "[\"D\"]", HOJE)).andExpect(status().isCreated());
        }

        @Test
        void anularEResolverTiramDoOdontogramaSemApagar() throws Exception {
            String errado = idDe(registrar(achado(16, "FRATURA", null, HOJE)));
            String tratadoFora = idDe(registrar(achado(17, "CARIE", "[\"V\"]", HOJE.minusDays(10))));

            acao(errado, "anular", "{\"motivo\": \" \"}").andExpect(status().isBadRequest());
            acao(errado, "anular", "{\"motivo\": \"Dente errado\"}").andExpect(status().isNoContent());
            acao(tratadoFora, "resolver", "{\"resolvidoEm\": \"%s\"}".formatted(HOJE.minusDays(11)))
                    .andExpect(status().isUnprocessableEntity());
            acao(tratadoFora, "resolver", "{\"resolvidoEm\": \"%s\"}".formatted(HOJE)).andExpect(status().isNoContent());

            odontograma().andExpect(jsonPath("$.dentes", empty()));
            assertThat(jdbc.queryForObject("select count(*) from achado", Integer.class)).isEqualTo(2);
            assertThat(jdbc.queryForObject("select count(*) from achado_aud where id = ?::uuid", Integer.class, errado))
                    .isEqualTo(2);

            acao(errado, "anular", "{\"motivo\": \"De novo\"}")
                    .andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.detail").value("Este achado já foi resolvido ou anulado."));
        }

        @Test
        void achadoDeOutroPacienteNaoEhEncontrado() throws Exception {
            String id = idDe(registrar(achado(16, "COROA", null, HOJE)));
            pacienteId = criarPaciente();

            acao(id, "anular", "{\"motivo\": \"x\"}").andExpect(status().isNotFound());
        }

        @Test
        void pacienteInativoNaoEhAlterado() throws Exception {
            String id = idDe(registrar(achado(16, "COROA", null, HOJE)));
            mvc.perform(post("/api/pacientes/{id}/inativar", pacienteId).with(como(recepcao)).with(Csrf.token()));

            registrar(achado(17, "COROA", null, HOJE)).andExpect(status().isUnprocessableEntity());
            acao(id, "anular", "{\"motivo\": \"x\"}").andExpect(status().isUnprocessableEntity());
            odontograma().andExpect(jsonPath("$.dentes", hasSize(1)));
        }
    }

    @Nested
    class Tratamento {

        private String carie;

        @BeforeEach
        void registrarCarie() throws Exception {
            carie = idDe(registrar(achado(26, "CARIE", "[\"O_I\"]", HOJE.minusDays(5))));
        }

        @Test
        void achadoSomeQuandoOTratamentoEhRealizadoEVoltaSeAEvolucaoForAnulada() throws Exception {
            String restauracao = idDe(tratar(26));
            odontograma()
                    .andExpect(jsonPath("$.dentes[0].achados[0].tratamentoPlanejadoId").value(restauracao))
                    .andExpect(jsonPath("$.dentes[0].planejados[0].procedimento.resultado").value("RESTAURACAO"));

            String evolucao = idDe(atender(HOJE, restauracao));
            odontograma()
                    .andExpect(jsonPath("$.dentes[0].achados", empty()))
                    .andExpect(jsonPath("$.dentes[0].planejados", empty()))
                    .andExpect(jsonPath("$.dentes[0].realizados[0].id").value(restauracao));

            enviar(post("/api/pacientes/{p}/evolucoes/{id}/anular", pacienteId, evolucao), dentista,
                    "{\"motivo\": \"Paciente errado\"}").andExpect(status().isOk());
            odontograma()
                    .andExpect(jsonPath("$.dentes[0].achados[0].id").value(carie))
                    .andExpect(jsonPath("$.dentes[0].achados[0].tratamentoPlanejadoId").value(nullValue()))
                    .andExpect(jsonPath("$.dentes[0].realizados", empty()));
        }

        @Test
        void soUmTratamentoPorVezENoMesmoDente() throws Exception {
            tratar(27).andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.detail").value("O tratamento deve ser no mesmo dente do achado."));
            String primeiro = idDe(tratar(26));
            tratar(26).andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.detail").value("Este achado já tem um tratamento planejado."));

            enviar(post("/api/pacientes/{p}/procedimentos/{id}/cancelar", pacienteId, primeiro), dentista,
                    "{\"motivo\": \"Mudou o plano\"}").andExpect(status().isOk());
            tratar(26).andExpect(status().isCreated());
        }

        private ResultActions tratar(int dente) throws Exception {
            return acao(carie, "tratamento", procedimento(RESTAURACAO, dente, "[\"O_I\"]"));
        }
    }

    @Nested
    class DenteAusente {

        @Test
        void extracaoLevaOQueHaviaNoDenteEImpedeProcedimentoPorFace() throws Exception {
            registrar(achado(38, "CARIE", "[\"O_I\"]", HOJE.minusDays(30)));
            atender(HOJE.minusDays(20), planejar(RESTAURACAO, 38, "[\"M\"]"));
            atender(HOJE.minusDays(3), planejar(EXODONTIA, 38, null));

            odontograma()
                    .andExpect(jsonPath("$.dentes[0].ausente").value(true))
                    .andExpect(jsonPath("$.dentes[0].achados", empty()))
                    .andExpect(jsonPath("$.dentes[0].realizados", hasSize(1)));

            enviar(post("/api/pacientes/{p}/procedimentos", pacienteId), dentista,
                    procedimento(RESTAURACAO, 38, "[\"M\"]"))
                    .andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.detail")
                            .value("O dente 38 está ausente: não há faces para este procedimento."));
            registrar(achado(38, "CARIE", "[\"M\"]", HOJE)).andExpect(status().isUnprocessableEntity());
        }

        @Test
        void corrigirADataDaExtracaoMudaAProjecao() throws Exception {
            registrar(achado(38, "FRATURA", null, HOJE.minusDays(10)));
            String evolucao = idDe(atender(HOJE.minusDays(20), planejar(EXODONTIA, 38, null)));
            String implante = planejar(IMPLANTE, 38, null);
            atender(HOJE.minusDays(20), implante);
            // implante imediato: o que foi observado depois vale para ele
            odontograma()
                    .andExpect(jsonPath("$.dentes[0].ausente").value(false))
                    .andExpect(jsonPath("$.dentes[0].achados", hasSize(1)));

            enviar(put("/api/pacientes/{p}/evolucoes/{id}", pacienteId, evolucao).header(HttpHeaders.IF_MATCH, "\"0\""),
                    dentista, """
                            {"dataAtendimento": "%s", "texto": "Data corrigida"}
                            """.formatted(HOJE)).andExpect(status().isOk());
            odontograma()
                    .andExpect(jsonPath("$.dentes[0].ausente").value(true))
                    .andExpect(jsonPath("$.dentes[0].achados", empty()));
        }

        @Test
        void implanteSubstituiAAusencia() throws Exception {
            registrar(achado(14, "AUSENTE", null, HOJE.minusDays(10)));
            atender(HOJE, planejar(IMPLANTE, 14, null));

            odontograma()
                    .andExpect(jsonPath("$.dentes[0].ausente").value(false))
                    .andExpect(jsonPath("$.dentes[0].achados", empty()))
                    .andExpect(jsonPath("$.dentes[0].realizados[0].procedimento.resultado").value("IMPLANTE"));
        }

        @Test
        void procedimentoDeDenteInteiroContinuaPermitido() throws Exception {
            registrar(achado(14, "AUSENTE", null, HOJE));
            assertThat(planejar(RADIOGRAFIA, 14, null)).isNotBlank();
        }
    }

    private String url(String sufixo) {
        return "/api/pacientes/" + pacienteId + "/odontograma" + sufixo;
    }

    private ResultActions odontograma() throws Exception {
        return mvc.perform(get(url("")).with(como(dentista))).andExpect(status().isOk());
    }

    private ResultActions registrar(String corpo) throws Exception {
        return enviar(post(url("/achados")), dentista, corpo);
    }

    private ResultActions acao(String id, String acao, String corpo) throws Exception {
        return enviar(post(url("/achados/" + id + "/" + acao)), dentista, corpo);
    }

    private String planejar(String procedimentoId, int dente, String faces) throws Exception {
        return idDe(enviar(post("/api/pacientes/{p}/procedimentos", pacienteId), dentista,
                procedimento(procedimentoId, dente, faces)).andExpect(status().isCreated()));
    }

    private ResultActions atender(LocalDate data, String planejado) throws Exception {
        return enviar(post("/api/pacientes/{p}/evolucoes", pacienteId), dentista, """
                {"dataAtendimento": "%s", "texto": "Atendimento", "procedimentosRealizados": ["%s"]}
                """.formatted(data, planejado)).andExpect(status().isCreated());
    }

    private String criarPaciente() throws Exception {
        return idDe(enviar(post("/api/pacientes"), recepcao, """
                {"nome": "Paciente Odontograma", "dataNascimento": "1980-01-01", "celular": "11999990000"}
                """).andExpect(status().isCreated()));
    }

    private ResultActions enviar(MockHttpServletRequestBuilder requisicao, UsuarioAutenticado usuario, String corpo)
            throws Exception {
        return mvc.perform(requisicao.with(como(usuario)).with(Csrf.token())
                .contentType(MediaType.APPLICATION_JSON)
                .content(corpo));
    }

    private static String achado(int dente, String condicao, String faces, LocalDate observadoEm) {
        return """
                {"dente": %d, "condicao": "%s", "faces": %s, "observadoEm": "%s"}
                """.formatted(dente, condicao, faces, observadoEm);
    }

    private static String procedimento(String procedimentoId, int dente, String faces) {
        return """
                {"procedimentoId": "%s", "dente": %d, "faces": %s}
                """.formatted(procedimentoId, dente, faces);
    }

    private static String idDe(ResultActions resultado) throws Exception {
        return JsonPath.read(resultado.andReturn().getResponse().getContentAsString(), "$.id");
    }
}
