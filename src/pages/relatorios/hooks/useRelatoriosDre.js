import { useMemo } from 'react';
import { consolidarDreCaminhoes } from 'utils/dreCaminhoes';

/** Estado e ações extraídos da tela — ver o componente que usa este hook. */
export function useRelatoriosDre({ abastecimentosCaminhao, dadosMargemCaminhao, despesasCaminhoes, diariasAvulsasCaminhao, dreFimISO, dreInicioISO, romFinalizados, romFinalizadosDre }) {
    // O cálculo vive em utils/dreCaminhoes (compartilhado com a DRE Geral do Admin)
    return useMemo(
        () => consolidarDreCaminhoes({ abastecimentosCaminhao, dadosMargemCaminhao, despesasCaminhoes, diariasAvulsasCaminhao, dreFimISO, dreInicioISO, romFinalizados, romFinalizadosDre }),
        [romFinalizadosDre, romFinalizados, despesasCaminhoes, diariasAvulsasCaminhao, abastecimentosCaminhao, dadosMargemCaminhao, dreInicioISO, dreFimISO],
    );
}
