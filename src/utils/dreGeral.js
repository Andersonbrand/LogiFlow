// ─────────────────────────────────────────────────────────────────────────────
// DRE GERAL (Admin) — consolida Carretas + Caminhões.
//   Receitas : fretes de carretas (carregamentos + romaneios) + romaneios de caminhões
//   Custos   : combustível, bônus, diárias, pedágio e custo de rodagem de cada frota
//   Despesas : despesas extras de carretas + despesas de caminhões
//              (despesas ADMINISTRATIVAS ficam de fora, conforme combinado)
// Reaproveita os mesmos cálculos das telas de origem — os números batem.
// ─────────────────────────────────────────────────────────────────────────────
import { agruparEmpresas } from 'utils/empresasDre';
import { fetchRomaneios } from 'services/romaneio';
import { fetchDespesasCaminhoes } from 'services/despesas/caminhoesDespesas';
import { fetchMotoristasCaminhao, fetchDiarias, fetchAbastecimentos, fetchRomaneiosCarretasCaminhao } from 'services/carretas';
import { fetchDadosMargemFrete } from 'services/custosFrotaService';
import { fetchBonusCaminhaoDre } from 'services/bonificacaoService';
import { calcularDreCarretas } from 'utils/dreCarretas';
import { consolidarDreCaminhoes, extrasDreCaminhoes } from 'utils/dreCaminhoes';

const num = v => Number(v || 0);
const dataBR = d => (d ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('pt-BR') : '');

export function intervaloDeMeses(mesIni, mesFim) {
    const [ay, am] = mesFim.split('-').map(Number);
    return {
        dataInicio: `${mesIni}-01`,
        dataFim: `${mesFim}-${String(new Date(ay, am, 0).getDate()).padStart(2, '0')}`,
    };
}

/** Busca e calcula as duas DREs do período. */
export async function calcularDreGeral({ mesIni, mesFim, bonusConfig, captacaoConfig }) {
    const { dataInicio, dataFim } = intervaloDeMeses(mesIni, mesFim);
    const periodoLabel = mesIni === mesFim ? mesIni : `${mesIni} a ${mesFim}`;

    const carretas = await calcularDreCarretas({ dataInicio, dataFim, periodoLabel, bonusConfig, captacaoConfig });

    const [romBase, desp, motorCaminhao, todosAbast, dadosMargemCaminhao, romCarretasCam, bonusCaminhao] = await Promise.all([
        fetchRomaneios(), fetchDespesasCaminhoes(), fetchMotoristasCaminhao(),
        fetchAbastecimentos(), fetchDadosMargemFrete('caminhao').catch(() => null),
        fetchRomaneiosCarretasCaminhao({ dataInicio, dataFim }).catch(() => []),
        fetchBonusCaminhaoDre({ dataInicio, dataFim }),
    ]);
    // inclui os romaneios de caminhão lançados pelo módulo de Carretas
    const rom = [...(romBase || []), ...(romCarretasCam || [])];
    const idsCaminhao = (motorCaminhao || []).map(m => m.id);
    const diarias = idsCaminhao.length ? await fetchDiarias({ motoristasIds: idsCaminhao }) : [];
    const setIds = new Set(idsCaminhao);
    const abastecimentosCaminhao = (todosAbast || []).filter(a => setIds.has(a.motorista_id));
    const romFinalizadosDre = (rom || []).filter(r => (r.status === 'Finalizado' || r._origemCarretas) && r.saida && r.saida.slice(0, 10) >= dataInicio && r.saida.slice(0, 10) <= dataFim);

    const args = { abastecimentosCaminhao, bonusCaminhao: bonusCaminhao || [], dadosMargemCaminhao, despesasCaminhoes: desp || [], diariasAvulsasCaminhao: diarias || [], dreFimISO: dataFim, dreInicioISO: dataInicio, romFinalizados: romFinalizadosDre, romFinalizadosDre };
    const { dreMensal, dreTotais } = consolidarDreCaminhoes(args);
    const extras = extrasDreCaminhoes(args);

    return { periodoLabel, carretas, caminhoes: { dreMensal, dreTotais, extras } };
}

/** Monta o modelo de DRE geral (layout das carretas). */
export function montarDreGeral({ periodoLabel, carretas: c, caminhoes: { dreTotais: k, dreMensal, extras: ex } }) {
    const recCar = num(c.receitaTotal), recCam = num(k.receita);
    const receita = recCar + recCam;

    const combCar = num(c.despesaCombustivel), combCam = num(k.custoCombustivel);
    const bonusCar = num(c.bonusTotal), bonusCam = num(k.custoBonus);
    const bonus = bonusCar + bonusCam;
    const diariasCar = num(c.totalDiariasLancadas), diariasCam = num(k.custoMotorista);
    const pedagio = num(k.custoPedagio);
    const despCar = num(c.totalDespesasExtras), despCam = num(k.despesasCaminhoes);
    const rodCar = num(c.custoRodagemEstimado), rodCam = num(k.custoRodagem);

    const combustivel = combCar + combCam;
    const diarias = diariasCar + diariasCam;
    const despesasVeic = despCar + despCam;
    const rodagem = rodCar + rodCam;
    const custosOper = combustivel + bonus + diarias + pedagio;
    const totalDesp = custosOper + despesasVeic + rodagem;
    const margemBruta = receita - custosOper;
    const margemLiq = receita - totalDesp;
    const pct = receita > 0 ? (margemLiq / receita) * 100 : 0;

    // despesas por categoria (carretas + caminhões)
    const cats = {};
    Object.entries(c.despesasPorCategoria || {}).forEach(([n, v]) => { cats[n] = (cats[n] || 0) + num(v); });
    (ex.despesasPorCategoria || []).forEach(({ nome, valor }) => { cats[nome] = (cats[nome] || 0) + num(valor); });

    // receita por empresa (carretas + caminhões) — agrupa nomes iguais (acento/espaço/maiúscula) e guarda a origem
    const detCar = c.receitaPorEmpresaDetalhe || Object.entries(c.receitaPorEmpresa || {}).map(([nome, valor]) => ({ nome, valor, carregamentos: valor }));
    const detCam = ex.detalheEmpresa || (ex.porEmpresa || []).map(({ nome, valor }) => ({ nome, valor, caminhoes: valor }));
    const porEmpresa = agruparEmpresas([...detCar, ...detCam]);
    const somaEmpresas = porEmpresa.reduce((a, x) => a + x.valor, 0);
    const difEmpresas = receita - somaEmpresas;

    const resCar = recCar - (combCar + bonusCar + diariasCar + despCar + rodCar);
    const resCam = num(k.resultadoLiquido);

    const rows = [
        { t: 'secao', label: 'Receitas (Faturamento)', cor: '#15803D' },
        { t: 'linha', label: 'Faturamento Total de Fretes', valor: receita, cor: '#15803D' },
        { t: 'sub', label: `Carretas — carregamentos (${c.totalCarregamentos}) + romaneios (${c.totalRomaneios || 0})`, valor: recCar },
        { t: 'sub', label: `Caminhões — romaneios finalizados (${k.viagens})`, valor: recCam },

        { t: 'secao', label: 'Custos de Operação', cor: '#B45309' },
        { t: 'linha', label: 'Combustível (Total)', valor: combustivel, cor: '#B45309', neg: true },
        { t: 'sub', label: 'Carretas', valor: combCar },
        { t: 'sub', label: 'Caminhões', valor: combCam },
        ...(diarias > 0 ? [
            { t: 'linha', label: 'Diárias de Motoristas', valor: diarias, cor: '#4F46E5', neg: true },
            { t: 'sub', label: 'Carretas', valor: diariasCar },
            { t: 'sub', label: 'Caminhões', valor: diariasCam },
        ] : []),
        { t: 'linha', label: 'Bônus de Motoristas', valor: bonus, cor: '#7C3AED', neg: true },
        { t: 'sub', label: 'Carretas', valor: bonusCar },
        { t: 'sub', label: 'Caminhões', valor: bonusCam },
        ...(pedagio > 0 ? [{ t: 'linha', label: 'Pedágio (Caminhões)', valor: pedagio, cor: '#B45309', neg: true }] : []),

        { t: 'margem', kind: 'bruta', label: 'Margem Bruta (−Custos Operacionais)', valor: margemBruta },

        { t: 'secao', label: 'Custo de Rodagem e Despesas', cor: '#BE123C' },
        { t: 'linha', label: 'Custo de Rodagem (estimado por destino)', valor: rodagem, cor: '#BE123C', neg: true },
        { t: 'sub', label: 'Carretas', valor: rodCar },
        { t: 'sub', label: 'Caminhões', valor: rodCam },
        { t: 'linha', label: 'Despesas de Veículos', valor: despesasVeic, cor: '#EA580C', neg: true },
        { t: 'sub', label: 'Carretas (despesas extras)', valor: despCar },
        { t: 'sub', label: 'Caminhões (manutenção e outros)', valor: despCam },
        ...Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([n, v]) => ({ t: 'sub', label: `Categoria: ${n}`, valor: v })),
        { t: 'nota', label: 'Despesas administrativas NÃO fazem parte desta DRE.' },
        ...(c.custoRodagemSemMatch > 0 || k.custoRodagemSemMatch > 0 ? [{ t: 'nota', aviso: true, label: `Fretes sem destino cadastrado (não abatidos no custo de rodagem): carretas ${c.custoRodagemSemMatch || 0} · caminhões ${k.custoRodagemSemMatch || 0}` }] : []),

        { t: 'secao', label: 'Resultado por Frota', cor: '#1D4ED8' },
        { t: 'linha', label: 'Resultado Carretas', valor: resCar, cor: resCar >= 0 ? '#1D4ED8' : '#DC2626' },
        { t: 'linha', label: 'Resultado Caminhões', valor: resCam, cor: resCam >= 0 ? '#1D4ED8' : '#DC2626' },
        { t: 'margem', kind: 'liquida', label: 'Margem Líquida', valor: margemLiq, pct },
    ];

    const mensal = { cab: ['Mês (Caminhões)', 'Receita', 'Combustível', 'Pedágio', 'Diárias', 'Bônus', 'Desp. Caminhões', 'Custo Rodagem', 'Resultado'], linhas: dreMensal.map(m => [m.mes, m.receita, m.custoCombustivel, m.custoPedagio, m.custoMotorista, m.custoBonus, m.despesasCaminhoes, m.custoRodagem, m.resultadoLiquido]) };

    const detalhes = [
        { nome: 'Resumo por Frota', cab: ['Item', 'Carretas', 'Caminhões', 'Total'], linhas: [
            ['Receita de fretes', recCar, recCam, receita],
            ['Combustível', combCar, combCam, combustivel],
            ['Bônus motoristas', bonusCar, bonusCam, bonus],
            ['Diárias', diariasCar, diariasCam, diarias],
            ['Pedágio', 0, pedagio, pedagio],
            ['Despesas de veículos', despCar, despCam, despesasVeic],
            ['Custo de rodagem (estimado)', rodCar, rodCam, rodagem],
            ['Resultado', resCar, resCam, margemLiq],
        ] },
        { nome: 'CAR Fretes', cab: ['Data', 'Pedido', 'NF', 'Empresa', 'Destino', 'Motorista', 'Frete (R$)'],
          linhas: (c._carregamentos || []).map(x => [dataBR(x.data_carregamento), x.numero_pedido || '', x.numero_nota_fiscal || '', x.empresa?.nome || '', x.destino || '', x.motorista?.name || '', num(x.valor_frete_calculado)]) },
        { nome: 'CAR Romaneios', cab: ['Nº', 'Status', 'Motorista', 'Empresa', 'Destino', 'Saída', 'Frete (R$)'],
          linhas: (c._romaneios || []).filter(r => r.status !== 'Cancelado').map(r => [r.numero ?? '', r.status || '', r.motorista?.name || '', r.empresa || '', r.destino || '', dataBR(r.data_saida), num(r.valor_frete)]) },
        { nome: 'CAR Abastecimentos', cab: ['Data', 'Motorista', 'Placa', 'Diesel (L)', 'R$ Diesel', 'Arla (L)', 'R$ Arla', 'Total R$'],
          linhas: (c._abastecimentos || []).map(a => [dataBR(a.data_abastecimento), a.motorista?.name || '', a.veiculo?.placa || '', num(a.litros_diesel), num(a.valor_diesel), num(a.litros_arla), num(a.valor_arla), num(a.valor_total)]) },
        { nome: 'CAR Bônus', cab: ['Motorista', 'Viagens', 'Bônus viagens', 'Bônus extras', 'Total'],
          linhas: (c.consolidadoMotoristas || []).map(m => [m.nome, m.viagens, m.bonusViagens, m.bonusExtras, m.bonus]) },
        ...(ex.detalhes || []).map(d => ({ ...d, nome: `CAM ${d.nome}` })),
    ];

    return {
        titulo: 'DRE GERAL — Carretas + Caminhões',
        periodo: periodoLabel,
        rows, mensal, detalhes, porEmpresa,
        porEmpresaNota: Math.abs(difEmpresas) > 0.5 ? `Diferença de ${num(difEmpresas).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} entre o faturamento total e a soma por empresa (fretes sem empresa informada ou ajustes manuais).` : null,
        kpis: [
            { l: 'Faturamento', v: receita, c: '#065F46', bg: '#D1FAE5', i: 'TrendingUp', sub: `Carretas + Caminhões` },
            { l: 'Combustível', v: combustivel, c: '#B45309', bg: '#FEF9C3', i: 'Fuel', sub: 'as duas frotas' },
            { l: 'Bônus + Diárias', v: bonus + diarias + pedagio, c: '#7C3AED', bg: '#EDE9FE', i: 'Award', sub: 'motoristas e pedágio' },
            { l: 'Despesas Veículos', v: despesasVeic, c: '#EA580C', bg: '#FEF3C7', i: 'Receipt', sub: 'sem administrativas' },
            { l: 'Custo de Rodagem', v: rodagem, c: '#BE123C', bg: '#FFE4E6', i: 'Gauge', sub: 'estimado por destino' },
            { l: 'Margem Líquida', v: margemLiq, c: margemLiq >= 0 ? '#1D4ED8' : '#DC2626', bg: margemLiq >= 0 ? '#DBEAFE' : '#FEE2E2', i: margemLiq >= 0 ? 'TrendingUp' : 'TrendingDown', sub: `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%` },
        ],
    };
}
