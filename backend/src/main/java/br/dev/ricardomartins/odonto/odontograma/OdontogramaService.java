package br.dev.ricardomartins.odonto.odontograma;

import br.dev.ricardomartins.odonto.pacientes.PacienteService;
import br.dev.ricardomartins.odonto.prontuario.DadosDoProcedimento;
import br.dev.ricardomartins.odonto.prontuario.Justificativa;
import br.dev.ricardomartins.odonto.prontuario.ProcedimentoClinicoResponse;
import br.dev.ricardomartins.odonto.prontuario.ProcedimentoClinicoService;
import br.dev.ricardomartins.odonto.shared.CondicaoDental;
import br.dev.ricardomartins.odonto.shared.Dente;
import br.dev.ricardomartins.odonto.shared.Faces;
import br.dev.ricardomartins.odonto.shared.RecursoNaoEncontradoException;
import br.dev.ricardomartins.odonto.shared.RegraDeNegocioException;
import br.dev.ricardomartins.odonto.shared.UsuarioIdentificado;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Odontograma e achados do exame. Prontuário é restrito a dentistas. */
@Service
@Transactional
@PreAuthorize("hasRole('DENTISTA')")
public class OdontogramaService {

    private final AchadoRepository achados;
    private final MapaDentario mapa;
    private final ProcedimentoClinicoService procedimentos;
    private final PacienteService pacientes;
    private final Clock clock;

    OdontogramaService(AchadoRepository achados, MapaDentario mapa, ProcedimentoClinicoService procedimentos,
            PacienteService pacientes, Clock clock) {
        this.achados = achados;
        this.mapa = mapa;
        this.procedimentos = procedimentos;
        this.pacientes = pacientes;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public OdontogramaResponse montar(UUID pacienteId) {
        pacientes.buscar(pacienteId);
        return new OdontogramaResponse(List.copyOf(mapa.montar(pacienteId).values()));
    }

    public AchadoResponse registrar(UUID pacienteId, DadosDoAchado dados) {
        exigirPacienteAtivo(pacienteId);
        Dente dente = new Dente(dados.dente());
        Faces faces = Faces.de(dados.faces());
        if (dados.condicao() != CondicaoDental.IMPLANTE && mapa.ausente(pacienteId, dente)) {
            throw new RegraDeNegocioException("O dente " + dente.codigo() + " está ausente.");
        }
        Achado novo = new Achado(pacienteId, dente, dados.condicao(), faces, textoOuNulo(dados.observacao()),
                dados.observadoEm(), usuarioAtual(), hoje());
        if (repetido(pacienteId, novo)) {
            throw new RegraDeNegocioException("Este achado já está registrado no dente " + dente.codigo() + ".");
        }
        return AchadoResponse.de(achados.saveAndFlush(novo), null);
    }

    /** Planeja o tratamento e o vincula ao achado: quando for realizado, o achado deixa de aparecer. */
    public ProcedimentoClinicoResponse planejarTratamento(UUID pacienteId, UUID id, DadosDoProcedimento dados) {
        exigirPacienteAtivo(pacienteId);
        Achado achado = carregarVigente(pacienteId, id);
        if (vigente(achado).tratamentoPlanejadoId() != null) {
            throw new RegraDeNegocioException("Este achado já tem um tratamento planejado.");
        }
        if (dados.dente() == null || dados.dente() != achado.getDente().codigo()) {
            throw new RegraDeNegocioException("O tratamento deve ser no mesmo dente do achado.");
        }
        ProcedimentoClinicoResponse tratamento = procedimentos.planejar(pacienteId, dados);
        achado.vincularTratamento(tratamento.id());
        achados.flush();
        return tratamento;
    }

    public void resolver(UUID pacienteId, UUID id, ResolucaoDeAchado resolucao) {
        exigirPacienteAtivo(pacienteId);
        carregarVigente(pacienteId, id).resolver(resolucao.resolvidoEm(), hoje());
        achados.flush();
    }

    /** Erro de registro. O odontograma é do paciente, não do autor: qualquer dentista corrige (fica auditado). */
    public void anular(UUID pacienteId, UUID id, Justificativa justificativa) {
        exigirPacienteAtivo(pacienteId);
        carregarVigente(pacienteId, id).anular(justificativa.motivo().strip(), usuarioAtual(), Instant.now(clock));
        achados.flush();
    }

    /** Só achados que aparecem no odontograma podem ser alterados. */
    private Achado carregarVigente(UUID pacienteId, UUID id) {
        Achado achado = achados.findById(id)
                .filter(a -> a.getPacienteId().equals(pacienteId))
                .orElseThrow(() -> new RecursoNaoEncontradoException("Achado não encontrado."));
        vigente(achado);
        return achado;
    }

    private AchadoResponse vigente(Achado achado) {
        return achadosNoDente(achado.getPacienteId(), achado.getDente()).stream()
                .filter(a -> a.id().equals(achado.getId()))
                .findFirst()
                .orElseThrow(() -> new RegraDeNegocioException("Este achado já foi resolvido ou anulado."));
    }

    private boolean repetido(UUID pacienteId, Achado novo) {
        return achadosNoDente(pacienteId, novo.getDente()).stream()
                .anyMatch(a -> novo.repete(a.condicao(), Faces.de(a.faces())));
    }

    private List<AchadoResponse> achadosNoDente(UUID pacienteId, Dente dente) {
        DenteNoOdontograma situacao = mapa.montar(pacienteId).get(dente.codigo());
        return situacao == null ? List.of() : situacao.achados();
    }

    private void exigirPacienteAtivo(UUID pacienteId) {
        if (!pacientes.buscar(pacienteId).ativo()) {
            throw new RegraDeNegocioException("Paciente inativo. Reative o cadastro antes de alterar o prontuário.");
        }
    }

    private static String textoOuNulo(String texto) {
        return texto == null || texto.isBlank() ? null : texto.strip();
    }

    private static UUID usuarioAtual() {
        return UsuarioIdentificado.atual().orElseThrow();
    }

    private LocalDate hoje() {
        return LocalDate.now(clock);
    }
}
