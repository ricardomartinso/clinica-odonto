package br.dev.ricardomartins.odonto.odontograma;

import java.util.List;

/** Só os dentes com algum registro, em ordem FDI; os demais estão hígidos ou não foram examinados. */
public record OdontogramaResponse(List<DenteNoOdontograma> dentes) {
}
