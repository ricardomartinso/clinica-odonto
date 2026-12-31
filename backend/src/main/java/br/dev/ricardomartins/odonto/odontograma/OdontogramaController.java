package br.dev.ricardomartins.odonto.odontograma;

import br.dev.ricardomartins.odonto.prontuario.DadosDoProcedimento;
import br.dev.ricardomartins.odonto.prontuario.Justificativa;
import br.dev.ricardomartins.odonto.prontuario.ProcedimentoClinicoResponse;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/pacientes/{pacienteId}/odontograma")
class OdontogramaController {

    private final OdontogramaService service;

    OdontogramaController(OdontogramaService service) {
        this.service = service;
    }

    @GetMapping
    OdontogramaResponse odontograma(@PathVariable UUID pacienteId) {
        return service.montar(pacienteId);
    }

    @PostMapping("/achados")
    @ResponseStatus(HttpStatus.CREATED)
    AchadoResponse registrarAchado(@PathVariable UUID pacienteId, @Valid @RequestBody DadosDoAchado dados) {
        return service.registrar(pacienteId, dados);
    }

    @PostMapping("/achados/{id}/tratamento")
    @ResponseStatus(HttpStatus.CREATED)
    ProcedimentoClinicoResponse planejarTratamento(@PathVariable UUID pacienteId, @PathVariable UUID id,
            @Valid @RequestBody DadosDoProcedimento dados) {
        return service.planejarTratamento(pacienteId, id, dados);
    }

    @PostMapping("/achados/{id}/resolver")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void resolverAchado(@PathVariable UUID pacienteId, @PathVariable UUID id,
            @Valid @RequestBody ResolucaoDeAchado resolucao) {
        service.resolver(pacienteId, id, resolucao);
    }

    @PostMapping("/achados/{id}/anular")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void anularAchado(@PathVariable UUID pacienteId, @PathVariable UUID id,
            @Valid @RequestBody Justificativa justificativa) {
        service.anular(pacienteId, id, justificativa);
    }
}
