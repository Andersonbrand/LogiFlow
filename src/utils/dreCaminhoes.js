// ─────────────────────────────────────────────────────────────────────────────
// DRE de CAMINHÕES — cálculo puro (sem React) + montagem do modelo de DRE.
// Usado pela tela Relatórios (Financeiro) e pela DRE Geral do Admin, para que
// os dois sempre mostrem exatamente os mesmos números.
// ─────────────────────────────────────────────────────────────────────────────
import { agruparEmpresas } from 'utils/empresasDre';
import { encontrarCustoDestino, calcularCustoDestino } from 'services/custosFrotaService';
import { expandirDespesaParcelas } from 'utils/despesasParcelasUtils';

const vazioMes = m => ({
    mes: m, mesLabel: m.slice(5),
    receita: 0, custoCombustivel: 0, custoPedagio: 0, custoMotorista: 0, custoBonus: 0,
    despesasCaminhoes: 0, custoRodagem: 0, viagens: 0,
});

/** Consolida romaneios finalizados, abastecimentos, diárias e despesas por mês. */
export function consolidarDreCaminhoes({ abastecimentosCaminhao = [], bonusCaminhao = [], dadosMargemCaminhao, despesasCaminhoes = [], diariasAvulsasCaminhao = [], dreFimISO, dreInicioISO, romFinalizados = [], romFinalizadosDre = [] }) {
    let comMatch = 0, semMatch = 0;
    if (dadosMargemCaminhao) {
        romFinalizados.forEach(r => {
            if (encontrarCustoDestino(r.destino, dadosMargemCaminhao.destinos)) comMatch++; else semMatch++;
        });
    }

    const map = {};
    const get = m => (map[m] = map[m] || vazioMes(m));

    romFinalizadosDre.forEach(r => {
        const m = r.saida?.slice(0, 7);
        if (!m) return;
        const x = get(m);
        x.receita        += r.valor_frete    || 0;
        x.custoPedagio   += r.custo_pedagio  || 0;
        x.custoMotorista += r.custo_motorista || 0;
        x.viagens++;
        if (dadosMargemCaminhao) {
            const destino = encontrarCustoDestino(r.destino, dadosMargemCaminhao.destinos);
            if (destino) {
                const { valorEstimado } = calcularCustoDestino(destino, dadosMargemCaminhao.custoPorKm, dadosMargemCaminhao.custoPorDia, dadosMargemCaminhao.margemPadrao);
                x.custoRodagem += valorEstimado;
            }
        }
    });

    diariasAvulsasCaminhao.forEach(d => {
        const dia = d.data_inicio?.slice(0, 10);
        if (!dia || dia < dreInicioISO || dia > dreFimISO) return;
        get(dia.slice(0, 7)).custoMotorista += Number(d.valor_total || 0);
    });

    // Bônus dos motoristas (Veículos → Bônus): custo de transporte, abate da receita
    bonusCaminhao.forEach(b => {
        if (!b.dia || b.dia < dreInicioISO || b.dia > dreFimISO) return;
        get(b.dia.slice(0, 7)).custoBonus += Number(b.valor || 0);
    });

    abastecimentosCaminhao.forEach(a => {
        const dia = (a.data_abastecimento || '').slice(0, 10);
        if (!dia || dia < dreInicioISO || dia > dreFimISO) return;
        get(dia.slice(0, 7)).custoCombustivel += Number(a.valor_total || 0);
    });

    despesasCaminhoes.forEach(d => {
        expandirDespesaParcelas(d).forEach(item => {
            const venc = item.vencimento;
            if (!venc || venc < dreInicioISO || venc > dreFimISO) return;
            get(venc.slice(0, 7)).despesasCaminhoes += item.valor;
        });
    });

    const dreMensal = Object.values(map)
        .sort((a, b) => a.mes.localeCompare(b.mes))
        .map(m => {
            const custoOperacional = m.custoCombustivel + m.custoPedagio + m.custoMotorista + m.custoBonus;
            const totalDespesas    = custoOperacional + m.despesasCaminhoes + m.custoRodagem;
            const margemBruta      = m.receita - custoOperacional;
            const resultadoLiquido = m.receita - totalDespesas;
            const margemPct        = m.receita > 0 ? (resultadoLiquido / m.receita) * 100 : 0;
            return { ...m, custoOperacional, totalDespesas, margemBruta, resultadoLiquido, margemPct };
        });

    const t = dreMensal.reduce((acc, m) => ({
        receita:           acc.receita           + m.receita,
        custoCombustivel:  acc.custoCombustivel  + m.custoCombustivel,
        custoPedagio:      acc.custoPedagio      + m.custoPedagio,
        custoMotorista:    acc.custoMotorista    + m.custoMotorista,
        custoBonus:        acc.custoBonus        + m.custoBonus,
        despesasCaminhoes: acc.despesasCaminhoes + m.despesasCaminhoes,
        custoRodagem:      acc.custoRodagem      + m.custoRodagem,
        totalDespesas:     acc.totalDespesas     + m.totalDespesas,
        margemBruta:       acc.margemBruta       + m.margemBruta,
        resultadoLiquido:  acc.resultadoLiquido  + m.resultadoLiquido,
        viagens:           acc.viagens           + m.viagens,
    }), { receita: 0, custoCombustivel: 0, custoPedagio: 0, custoMotorista: 0, custoBonus: 0, despesasCaminhoes: 0, custoRodagem: 0, totalDespesas: 0, margemBruta: 0, resultadoLiquido: 0, viagens: 0 });
    t.margemPct = t.receita > 0 ? (t.resultadoLiquido / t.receita) * 100 : 0;
    t.custoRodagemComMatch = comMatch;
    t.custoRodagemSemMatch = semMatch;
    return { dreMensal, dreTotais: t };
}

const dataBR = d => (d ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('pt-BR') : '');
const num = v => Number(v || 0);

/** Dados auxiliares do período (por empresa, diesel/arla, categorias, abas de conferência). */
export function extrasDreCaminhoes({ bonusCaminhao = [], romFinalizadosDre = [], abastecimentosCaminhao = [], despesasCaminhoes = [], diariasAvulsasCaminhao = [], dreInicioISO, dreFimISO }) {
    // Receita por empresa — pelos pedidos de cada romaneio (frete calculado de cada pedido)
    const porEmpresaMap = {};
    const detalheEmpresa = [];
    romFinalizadosDre.forEach(r => {
        const peds = r.romaneio_pedidos || [];
        const somaPed = peds.reduce((s, p) => s + num(p.frete_calculado), 0);
        if (peds.length && somaPed > 0) {
            peds.forEach(p => {
                const nome = p.empresa || 'Sem empresa';
                porEmpresaMap[nome] = (porEmpresaMap[nome] || 0) + num(p.frete_calculado);
                detalheEmpresa.push({ nome, valor: num(p.frete_calculado), caminhoes: num(p.frete_calculado), qtd: 1 });
            });
            // diferença entre o frete do romaneio e a soma dos pedidos (ajustes manuais)
            const dif = num(r.valor_frete) - somaPed;
            if (Math.abs(dif) > 0.009) { porEmpresaMap['Sem empresa'] = (porEmpresaMap['Sem empresa'] || 0) + dif; detalheEmpresa.push({ nome: 'Sem empresa', valor: dif, caminhoes: dif, qtd: 0 }); }
        } else {
            porEmpresaMap['Sem empresa'] = (porEmpresaMap['Sem empresa'] || 0) + num(r.valor_frete);
            detalheEmpresa.push({ nome: 'Sem empresa', valor: num(r.valor_frete), caminhoes: num(r.valor_frete), qtd: 1 });
        }
    });
    const porEmpresa = agruparEmpresas(detalheEmpresa);

    const abst = abastecimentosCaminhao.filter(a => {
        const dia = (a.data_abastecimento || '').slice(0, 10);
        return dia && dia >= dreInicioISO && dia <= dreFimISO;
    });
    const valorDiesel = abst.reduce((s, a) => s + num(a.valor_diesel), 0);
    const valorArla   = abst.reduce((s, a) => s + num(a.valor_arla), 0);
    const litrosDiesel = abst.reduce((s, a) => s + num(a.litros_diesel), 0);
    const litrosArla   = abst.reduce((s, a) => s + num(a.litros_arla), 0);

    const despCat = {};
    const despLinhas = [];
    despesasCaminhoes.forEach(d => {
        expandirDespesaParcelas(d).forEach(item => {
            if (!item.vencimento || item.vencimento < dreInicioISO || item.vencimento > dreFimISO) return;
            const cat = d.categoria || 'Outros';
            despCat[cat] = (despCat[cat] || 0) + item.valor;
            despLinhas.push([dataBR(item.vencimento), cat, d.descricao || '', d.nota_fiscal || '', d.placa || d.veiculo?.placa || '', item.valor]);
        });
    });
    const despesasPorCategoria = Object.entries(despCat).map(([nome, valor]) => ({ nome, valor })).sort((a, b) => b.valor - a.valor);

    const diarias = diariasAvulsasCaminhao.filter(d => {
        const dia = d.data_inicio?.slice(0, 10);
        return dia && dia >= dreInicioISO && dia <= dreFimISO;
    });

    const bonusPeriodo = bonusCaminhao.filter(b => b.dia && b.dia >= dreInicioISO && b.dia <= dreFimISO);
    const bonusRomaneios = bonusPeriodo.filter(b => b.tipo === 'Romaneio').reduce((s, b) => s + num(b.valor), 0);
    const bonusExtras = bonusPeriodo.filter(b => b.tipo === 'Extra').reduce((s, b) => s + num(b.valor), 0);

    const detalhes = [
        { nome: 'Romaneios', cab: ['Nº', 'Saída', 'Motorista', 'Placa', 'Destino', 'Frete (R$)', 'Pedágio (R$)', 'Motorista (R$)'],
          linhas: romFinalizadosDre.map(r => [r.numero ?? '', dataBR(r.saida), r.motorista || '', r.placa || '', r.destino || '', num(r.valor_frete), num(r.custo_pedagio), num(r.custo_motorista)]) },
        { nome: 'Abastecimentos', cab: ['Data', 'Motorista', 'Placa', 'Diesel (L)', 'R$ Diesel', 'Arla (L)', 'R$ Arla', 'Total R$'],
          linhas: abst.map(a => [dataBR(a.data_abastecimento), a.motorista?.name || '', a.veiculo?.placa || a.veiculo_caminhao_placa || '', num(a.litros_diesel), num(a.valor_diesel), num(a.litros_arla), num(a.valor_arla), num(a.valor_total)]) },
        { nome: 'Diárias', cab: ['Data', 'Motorista', 'Valor (R$)'],
          linhas: diarias.map(d => [dataBR(d.data_inicio), d.motorista?.name || '', num(d.valor_total)]) },
        { nome: 'Bônus', cab: ['Data', 'Motorista', 'Tipo', 'Referência', 'Valor (R$)'],
          linhas: bonusPeriodo.slice().sort((a, b) => a.dia.localeCompare(b.dia)).map(b => [dataBR(b.dia), b.motorista, b.tipo, b.ref || '', num(b.valor)]) },
        { nome: 'Despesas Caminhões', cab: ['Vencimento', 'Categoria', 'Descrição', 'NF', 'Placa', 'Valor (R$)'], linhas: despLinhas },
    ];
    return { porEmpresa, detalheEmpresa, bonusRomaneios, bonusExtras, valorDiesel, valorArla, litrosDiesel, litrosArla, despesasPorCategoria, detalhes };
}

/** Monta o modelo de DRE (layout das carretas) a partir do consolidado. */
export function montarDreCaminhoes({ dreMensal, dreTotais, extras, periodo, titulo = 'DRE — Transporte Caminhões' }) {
    const t = dreTotais;
    const custoOper = t.custoCombustivel + t.custoPedagio + t.custoMotorista + t.custoBonus;
    const rows = [
        { t: 'secao', label: 'Receitas', cor: '#15803D' },
        { t: 'linha', label: 'Receita de Fretes (Caminhões)', valor: t.receita, cor: '#15803D' },
        { t: 'sub', label: `Romaneios finalizados (${t.viagens})${t.viagens > 0 ? ` · média ${(t.receita / t.viagens).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}/viagem` : ''}`, valor: t.receita },
        ...(extras.porEmpresa.length > 1 || (extras.porEmpresa.length === 1 && extras.porEmpresa[0].nome !== 'Sem empresa')
            ? extras.porEmpresa.map(e => ({ t: 'sub', label: e.nome, valor: e.valor })) : []),

        { t: 'secao', label: 'Despesas', cor: '#B45309' },
        { t: 'linha', label: 'Combustível (Total)', valor: t.custoCombustivel, cor: '#B45309', neg: true },
        { t: 'sub', label: `Diesel: ${extras.litrosDiesel.toFixed(1)} L`, valor: extras.valorDiesel, cor: '#1D4ED8' },
        ...(extras.litrosArla > 0 ? [{ t: 'sub', label: `Arla 32: ${extras.litrosArla.toFixed(1)} L`, valor: extras.valorArla, cor: '#047857' }] : []),
        ...(t.custoPedagio > 0 ? [{ t: 'linha', label: 'Pedágio', valor: t.custoPedagio, cor: '#B45309', neg: true }] : []),
        ...(t.custoMotorista > 0 ? [{ t: 'linha', label: 'Diárias de Motoristas', valor: t.custoMotorista, cor: '#4F46E5', neg: true }] : []),
        ...(t.custoBonus > 0 ? [
            { t: 'linha', label: 'Bônus de Motoristas', valor: t.custoBonus, cor: '#7C3AED', neg: true },
            ...(extras.bonusRomaneios > 0 ? [{ t: 'sub', label: 'Bônus dos romaneios', valor: extras.bonusRomaneios }] : []),
            ...(extras.bonusExtras > 0 ? [{ t: 'sub', label: 'Bônus extras', valor: extras.bonusExtras }] : []),
        ] : []),
        ...(t.despesasCaminhoes > 0 ? [
            { t: 'linha', label: 'Despesas Caminhões (manutenção e outros)', valor: t.despesasCaminhoes, cor: '#EA580C', neg: true },
            ...extras.despesasPorCategoria.map(c => ({ t: 'sub', label: c.nome, valor: c.valor })),
        ] : []),
        ...(t.custoRodagem > 0 ? [{ t: 'linha', label: 'Custo de Rodagem (estimado)', valor: t.custoRodagem, cor: '#BE123C', neg: true }] : []),
        ...(t.custoRodagemSemMatch > 0 ? [{ t: 'nota', aviso: true, label: `↳ ${t.custoRodagemSemMatch} de ${t.custoRodagemSemMatch + t.custoRodagemComMatch} viagens sem destino cadastrado (não abatidas)` }] : []),

        { t: 'margem', kind: 'bruta', label: 'Margem Bruta (−Custos Operacionais)', valor: t.margemBruta },
        { t: 'margem', kind: 'liquida', label: 'Margem Líquida', valor: t.resultadoLiquido, pct: t.margemPct },
    ];
    return {
        titulo, periodo, rows,
        kpis: [
            { l: 'Receita Total', v: t.receita, c: '#065F46', bg: '#D1FAE5', i: 'TrendingUp', sub: `${t.viagens} viagens finalizadas` },
            { l: 'Desp. Combustível', v: t.custoCombustivel, c: '#B45309', bg: '#FEF9C3', i: 'Fuel', sub: `${extras.litrosDiesel.toFixed(0)}L diesel` },
            { l: 'Pedágio + Diárias + Bônus', v: t.custoPedagio + t.custoMotorista + t.custoBonus, c: '#7C3AED', bg: '#EDE9FE', i: 'Award', sub: 'custos de viagem' },
            { l: 'Despesas Caminhões', v: t.despesasCaminhoes, c: '#EA580C', bg: '#FEF3C7', i: 'Receipt', sub: `${extras.despesasPorCategoria.length} categoria(s)` },
            { l: 'Custo de Rodagem', v: t.custoRodagem, c: '#BE123C', bg: '#FFE4E6', i: 'Gauge', sub: 'estimado por destino' },
            { l: 'Margem Líquida', v: t.resultadoLiquido, c: t.resultadoLiquido >= 0 ? '#1D4ED8' : '#DC2626', bg: t.resultadoLiquido >= 0 ? '#DBEAFE' : '#FEE2E2', i: t.resultadoLiquido >= 0 ? 'TrendingUp' : 'TrendingDown', sub: `${t.margemPct >= 0 ? '+' : ''}${t.margemPct.toFixed(1)}%` },
        ],
        porEmpresa: extras.porEmpresa,
        mensal: {
            cab: ['Mês', 'Receita', 'Combustível', 'Pedágio', 'Diárias', 'Bônus', 'Desp. Caminhões', 'Custo Rodagem', 'Total Despesas', 'Resultado', 'Margem %'],
            linhas: [
                ...dreMensal.map(m => [m.mes, m.receita, m.custoCombustivel, m.custoPedagio, m.custoMotorista, m.custoBonus, m.despesasCaminhoes, m.custoRodagem, m.totalDespesas, m.resultadoLiquido, `${m.margemPct.toFixed(1)}%`]),
                ['TOTAL', t.receita, t.custoCombustivel, t.custoPedagio, t.custoMotorista, t.custoBonus, t.despesasCaminhoes, t.custoRodagem, t.totalDespesas, t.resultadoLiquido, `${t.margemPct.toFixed(1)}%`],
            ],
        },
        detalhes: extras.detalhes,
        _custoOper: custoOper,
    };
}
