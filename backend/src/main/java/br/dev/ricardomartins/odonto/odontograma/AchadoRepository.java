package br.dev.ricardomartins.odonto.odontograma;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface AchadoRepository extends JpaRepository<Achado, UUID> {

    /** Nem anulados nem resolvidos à mão; os resolvidos pelo tratamento são descartados na projeção. */
    @Query("""
            select a from Achado a
            where a.pacienteId = :pacienteId and a.anuladoEm is null and a.resolvidoEm is null
            order by a.observadoEm, a.criadoEm
            """)
    List<Achado> emAberto(UUID pacienteId);
}
