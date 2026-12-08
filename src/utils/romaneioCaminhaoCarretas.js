/**
 * Romaneio lançado em Carretas com placa de CAMINHÃO.
 * Fica gravado em carretas_romaneios (veiculo_caminhao_id / placa_caminhao), mas o frete é receita
 * da frota de caminhões: entra na DRE de Caminhões e fica FORA da DRE de Carretas.
 */
export const ehRomaneioCaminhao = (r) => !!(r && (r.veiculo_caminhao_id || r.placa_caminhao));

export const placaDoRomaneio = (r) => r?.placa_caminhao || r?.veiculo?.placa || '';
export const modeloDoRomaneio = (r) => r?.modelo_caminhao || r?.veiculo?.modelo || '';

/** Converte para o formato dos romaneios de caminhão (tabela `romaneios`), usado nas DREs/relatórios. */
export function comoRomaneioCaminhao(r) {
    return {
        id: `car-${r.id}`,
        _origemCarretas: true,
        numero: r.numero,
        motorista: r.motorista?.name || '',
        motorista_id: r.motorista_id || null,
        placa: placaDoRomaneio(r),
        vehicle_id: r.veiculo_caminhao_id || null,
        destino: r.destino,
        status: r.status === 'Entrega finalizada' ? 'Finalizado' : r.status,
        saida: r.data_saida,
        chegada: r.data_chegada,
        peso_total: r.toneladas != null ? Number(r.toneladas) * 1000 : null,
        valor_frete: Number(r.valor_frete || 0),
        valor_total_carga: r.valor_carga,
        observacoes: r.observacoes,
        custo_pedagio: 0,
        romaneio_pedidos: (r.pedidos || []).map(p => ({ ...p })),
        romaneio_itens: [],
        created_at: r.created_at,
    };
}
