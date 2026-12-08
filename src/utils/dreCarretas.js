// ─────────────────────────────────────────────────────────────────────────────
// DRE de CARRETAS — cálculo puro (sem React).
// Extraído da aba Relatório Financeiro para ser reutilizado pela DRE Geral do
// Admin. A tela de Carretas e a DRE Geral passam a usar exatamente a mesma conta.
// ─────────────────────────────────────────────────────────────────────────────
import { somarEmpresa } from 'utils/empresasDre';
import { ehRomaneioCaminhao } from 'utils/romaneioCaminhaoCarretas';
import { fetchCarreteirosPropriosOnly, fetchCarregamentos, fetchAbastecimentos, fetchViagens, fetchDespesasExtras, fetchDiarias, fetchRomaneios, fetchBonificacoesExtras, calcularBonusCarreteiro } from 'services/carretas';
import { fetchDadosMargemFrete, calcularAbatimentoCustosFrota } from 'services/custosFrotaService';
import { fetchCaminhoesPlacas } from 'services/vehicleService';
import { parseTipo } from 'pages/carretas/components/TabVolume/utils/helpers';
import { somarDespesasPorVencimento, agruparDespesasPorCategoriaVencimento } from 'utils/despesasParcelasUtils';

/** dataInicio/dataFim = 'YYYY-MM-DD'. Retorna o mesmo objeto `dados` da aba de Carretas. */
export async function calcularDreCarretas({ dataInicio, dataFim, periodoLabel, empresaId, bonusConfig, captacaoConfig }) {
            const filtros = { dataInicio, dataFim, is_terceiro: false };
            if (empresaId) filtros.empresaId = empresaId;

            // Busca IDs de carreteiros para filtrar as diárias — evita que diárias de
            // motoristas de caminhão sejam contabilizadas na DRE das carretas
            const carreteiros = await fetchCarreteirosPropriosOnly();
            const idsCarretas = carreteiros.map(x => x.id);
            const filtrosDiarias = { dataInicio, dataFim };
            if (idsCarretas.length > 0) filtrosDiarias.motoristasIds = idsCarretas;

            const [carregamentos, abastecimentosRaw, viagens, despesasExtras, diariasLancadas, romaneiosCargaTodos, bonificacoesExtras, dadosMargem, camPlacasDre] = await Promise.all([
                fetchCarregamentos(filtros),
                fetchAbastecimentos({ dataInicio, dataFim, apenasCarretas: true }),
                fetchViagens({ dataInicio, dataFim }),
                fetchDespesasExtras({}),
                fetchDiarias(filtrosDiarias),
                fetchRomaneios({ dataInicio, dataFim }),
                fetchBonificacoesExtras({ dataInicio, dataFim }),
                fetchDadosMargemFrete('carreta').catch(() => null),
                fetchCaminhoesPlacas().catch(() => []),
            ]);
            // Romaneio lançado em Carretas com placa de CAMINHÃO: frete é da DRE de Caminhões, não desta
            const romaneiosCarga = (romaneiosCargaTodos || []).filter(r => !ehRomaneioCaminhao(r));
            const placasCaminhaoDre = new Set((camPlacasDre || []).map(c => (c.placa || '').toUpperCase().trim()));
            const abastecimentos = (abastecimentosRaw || []).filter(r => {
                const placa = (r.veiculo?.placa || r.veiculo_caminhao_placa || '').toUpperCase().trim();
                return !placa || !placasCaminhaoDre.has(placa);
            });

            // ── Receitas (fretes de carregamentos) ────────────────────────
            const receitaCarregamentos = carregamentos.reduce((s, c) => s + Number(c.valor_frete_calculado || 0), 0);

            // ── Receitas (fretes de romaneios de carga) ───────────────────
            const receitaRomaneios = romaneiosCarga
                .filter(r => r.status !== 'Cancelado')
                .reduce((s, r) => s + Number(r.valor_frete || 0), 0);

            const receitaTotal = receitaCarregamentos + receitaRomaneios;

            const receitaPorEmpresa = {};
            // origem de cada valor, para explicar a "Receita por Empresa" na tela
            const detalheEmpresa = [];
            carregamentos.forEach(c => {
                const nome = c.empresa?.nome || 'Sem empresa';
                somarEmpresa(receitaPorEmpresa, nome, Number(c.valor_frete_calculado || 0));
                detalheEmpresa.push({ nome, valor: Number(c.valor_frete_calculado || 0), carregamentos: Number(c.valor_frete_calculado || 0), qtd: 1 });
            });
            // Incluir romaneios na receita por empresa
            // Romaneio com várias empresas: o frete é dividido entre elas pelos pedidos
            // (percentual por pedido → frete calculado; demais modos → rateio pelo valor).
            romaneiosCarga.filter(r => r.status !== 'Cancelado').forEach(r => {
                const peds = r.pedidos || [];
                const total = Number(r.valor_frete || 0);
                const multi = new Set(peds.map(p => p.empresa).filter(Boolean)).size > 1 || (Array.isArray(r.empresas) && r.empresas.length > 1);
                if (!multi || !peds.length) {
                    const nome = (peds.find(p => p.empresa)?.empresa) || r.empresa || 'Sem empresa';
                    somarEmpresa(receitaPorEmpresa, nome, total);
                    detalheEmpresa.push({ nome, valor: total, romaneios: total, qtd: 1 });
                    return;
                }
                const modo = r.tipo_calculo_frete || 'percentual_pedido';
                const somaValor = peds.reduce((s, p) => s + Number(p.valor_pedido || 0), 0);
                peds.forEach(p => {
                    const nome = p.empresa || 'Sem empresa';
                    const parte = modo === 'percentual_pedido'
                        ? Number(p.frete_calculado || 0)
                        : (somaValor > 0 ? total * (Number(p.valor_pedido || 0) / somaValor) : 0);
                    somarEmpresa(receitaPorEmpresa, nome, parte);
                    detalheEmpresa.push({ nome, valor: parte, romaneios: parte, qtd: 1 });
                });
            });

            // ── Custo de Rodagem estimado (abate a receita por veículo/destino) ──
            const fretesParaCusto = [
                ...carregamentos.map(c => ({ destino: c.destino, valor_frete: c.valor_frete_calculado, placa: c.veiculo?.placa })),
                ...romaneiosCarga.filter(r => r.status !== 'Cancelado').map(r => ({ destino: r.destino, valor_frete: r.valor_frete, placa: r.veiculo?.placa })),
            ];
            const abatimentoCustos = dadosMargem
                ? calcularAbatimentoCustosFrota(fretesParaCusto, dadosMargem)
                : { custoTotalEstimado: 0, porVeiculo: {}, semMatch: 0, totalFretes: fretesParaCusto.length };
            const custoRodagemEstimado = abatimentoCustos.custoTotalEstimado;

            // ── Despesas combustível ───────────────────────────────────────
            const valorDiesel        = abastecimentos.reduce((s, a) => s + Number(a.valor_diesel || 0), 0);
            const valorArla          = abastecimentos.reduce((s, a) => s + Number(a.valor_arla   || 0), 0);
            const despesaCombustivel = valorDiesel + valorArla;
            const litrosDiesel       = abastecimentos.reduce((s, a) => s + Number(a.litros_diesel || 0), 0);
            const litrosArla         = abastecimentos.reduce((s, a) => s + Number(a.litros_arla   || 0), 0);

            // ── Despesas extras por veículo ──────────────────────────────────
            // Abate pela data de VENCIMENTO de cada boleto/parcela, não pela
            // data de emissão da NF — uma despesa a prazo pode ter parcelas
            // vencendo em meses diferentes do lançamento.
            const totalDespesasExtras = somarDespesasPorVencimento(despesasExtras, dataInicio, dataFim);
            const despesasPorCategoria = agruparDespesasPorCategoriaVencimento(despesasExtras, dataInicio, dataFim);

            // ── Diárias lançadas ─────────────────────────────────────────────
            const totalDiariasLancadas = diariasLancadas.reduce((s, d) => s + Number(d.valor_total || 0), 0);

            // ── Bônus por motorista ────────────────────────────────────────
            const viagensFinalizadas = viagens.filter(v => v.status === 'Entrega finalizada');
            const bonusPorMotorista = {};

            // Bônus de viagens: calculado por carregamento (igual à aba Bonificações).
            // Exclui carregamentos avulsos de caminhão da frota (fora da frota de
            // carretas — ex: Montes Claros), que não geram bônus.
            carregamentos
                .filter(c => !(!c.veiculo_id && c.placa_terceiro))
                .forEach(c => {
                const id   = c.motorista_id || 'sem_id';
                const nome = c.motorista?.name || 'Sem motorista';
                if (!bonusPorMotorista[id]) bonusPorMotorista[id] = { nome, viagens: 0, bonusViagens: 0, bonusExtras: 0 };
                bonusPorMotorista[id].viagens++;
                bonusPorMotorista[id].bonusViagens += calcularBonusCarreteiro(c.destino, bonusConfig);
            });

            // Bônus extras registrados manualmente
            bonificacoesExtras.forEach(e => {
                const id   = e.motorista_id || 'sem_id';
                const nome = e.motorista?.name || 'Sem motorista';
                if (!bonusPorMotorista[id]) bonusPorMotorista[id] = { nome, viagens: 0, bonusViagens: 0, bonusExtras: 0 };
                bonusPorMotorista[id].bonusExtras += Number(e.valor || 0);
            });

            const bonusTotalViagens = Object.values(bonusPorMotorista).reduce((s, m) => s + m.bonusViagens, 0);
            const bonusTotalExtras  = Object.values(bonusPorMotorista).reduce((s, m) => s + m.bonusExtras, 0);
            const bonusTotal        = bonusTotalViagens + bonusTotalExtras;

            // ── Margens ───────────────────────────────────────────────────
            const despesaTotal  = despesaCombustivel + bonusTotal + totalDiariasLancadas + totalDespesasExtras + custoRodagemEstimado;
            const margemBruta   = receitaTotal - (despesaCombustivel + bonusTotal + totalDiariasLancadas); // receita − custos operacionais
            const margemLiquida = receitaTotal - despesaTotal;                // receita − combustível − bônus − diárias − despesas extras − custo de rodagem
            const margemPct     = receitaTotal > 0 ? (margemLiquida / receitaTotal) * 100 : 0;

            // ── Por motorista (frete + bônus) ─────────────────────────────
            const fretePorMotorista = {};
            carregamentos.forEach(c => {
                const id   = c.motorista_id || 'sem_id';
                const nome = c.motorista?.name || 'Sem motorista';
                if (!fretePorMotorista[id]) fretePorMotorista[id] = { nome, carregamentos: 0, frete: 0 };
                fretePorMotorista[id].carregamentos++;
                fretePorMotorista[id].frete += Number(c.valor_frete_calculado || 0);
            });

            // Consolida motoristas
            const todosIds = new Set([
                ...Object.keys(bonusPorMotorista),
                ...Object.keys(fretePorMotorista),
            ]);
            const consolidadoMotoristas = Array.from(todosIds).map(id => ({
                nome:          bonusPorMotorista[id]?.nome  || fretePorMotorista[id]?.nome || '—',
                viagens:       bonusPorMotorista[id]?.viagens || 0,
                bonus:         (bonusPorMotorista[id]?.bonusViagens || 0) + (bonusPorMotorista[id]?.bonusExtras || 0),
                bonusViagens:  bonusPorMotorista[id]?.bonusViagens || 0,
                bonusExtras:   bonusPorMotorista[id]?.bonusExtras  || 0,
                carregamentos: fretePorMotorista[id]?.carregamentos || 0,
                frete:         fretePorMotorista[id]?.frete   || 0,
            })).sort((a, b) => b.frete - a.frete);

            // ── Captação x Distribuição (frete de cimento — frota própria) ─
            // Capta​ção = frete usado para buscar o cimento em MOC e trazer até o
            // Estoque (valor fixo por saco, configurável em Fretes > Fretes da Frota).
            // Distribuição = Receita de Carregamentos − Captação total do período.
            const totalSacosCarregamentos = carregamentos.reduce((s, c) => s + (Number(c.quantidade) || 0), 0);
            // "Carregamento no Estoque" não gera captação (o cimento já está em estoque) — só distribuição
            const sacosComCaptacao        = carregamentos.reduce((s, c) => s + (parseTipo(c).tipo === 'ESTOQUE' ? 0 : (Number(c.quantidade) || 0)), 0);
            const valorCaptacaoTotal      = sacosComCaptacao * Number(captacaoConfig.valorPorSaco || 0);
            const valorDistribuicaoTotal  = Math.max(0, receitaCarregamentos - valorCaptacaoTotal);
            const percentualDistribuicao  = receitaCarregamentos > 0 ? (valorDistribuicaoTotal / receitaCarregamentos) * 100 : 0;

            return {
                periodo: periodoLabel || `${dataInicio} a ${dataFim}`,
                periodoDataInicio: dataInicio, periodoDataFim: dataFim,
                receitaTotal, receitaCarregamentos, receitaRomaneios,
                totalRomaneios: romaneiosCarga.filter(r => r.status !== 'Cancelado').length,
                receitaPorEmpresa,
                receitaPorEmpresaDetalhe: detalheEmpresa,
                totalSacosCarregamentos, valorCaptacaoTotal, valorDistribuicaoTotal, percentualDistribuicao,
                valorCaptacaoPorSaco: Number(captacaoConfig.valorPorSaco || 0),
                _romaneios: romaneiosCarga,
                despesaCombustivel, litrosDiesel, litrosArla, valorDiesel, valorArla,
                bonusTotal, bonusTotalViagens, bonusTotalExtras, despesaTotal,
                margemBruta, margemLiquida, margemPct,
                consolidadoMotoristas,
                totalCarregamentos: carregamentos.length,
                totalViagens: viagens.length,
                viagensFinalizadas: viagensFinalizadas.length,
                totalDespesasExtras, despesasPorCategoria,
                totalDiariasLancadas,
                custoRodagemEstimado,
                custoRodagemPorVeiculo: abatimentoCustos.porVeiculo,
                custoRodagemSemMatch: abatimentoCustos.semMatch,
                custoRodagemTotalFretes: abatimentoCustos.totalFretes,
                // raw data for placa filter (item 7)
                _carregamentos: carregamentos,
                _abastecimentos: abastecimentos,
                _viagens: viagens,
                _despesasExtras: despesasExtras,
                _diarias: diariasLancadas,
            };
}
