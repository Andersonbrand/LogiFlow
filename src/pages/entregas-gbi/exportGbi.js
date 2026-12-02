import * as XLSX from 'xlsx';
import { calcularFreteGbi, rotuloPctGbi, resumoPorEmpresaGbi } from 'services/entregasGbiService';

const FMT = d => (d ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('pt-BR') : '');
const FMT_HORA = d => (d ? new Date(d).toLocaleString('pt-BR') : '');
const larg = (ws, ws_) => { ws['!cols'] = ws_.map(w => ({ wch: w })); return ws; };

/** Excel completo das Entregas em Guanambi: resumo por empresa, pedidos, itens, pendências e rankings. */
export function exportarGbiExcel(entregas, nomeArquivo = 'entregas_gbi') {
    const wb = XLSX.utils.book_new();
    const validas = entregas.filter(e => e.status !== 'Cancelado');
    const calc = e => calcularFreteGbi(e.itens);

    // 1) Resumo por empresa
    const emp = resumoPorEmpresaGbi(entregas);
    const tot = emp.reduce((a, e) => ({ p: a.p + e.pedidos, v: a.v + e.valor, fc: a.fc + e.freteCimento, fo: a.fo + e.freteOutros, f: a.f + e.frete, pe: a.pe + e.pendentes, al: a.al + e.alertas }), { p: 0, v: 0, fc: 0, fo: 0, f: 0, pe: 0, al: 0 });
    const wsE = XLSX.utils.aoa_to_sheet([
        ['Empresa', 'Pedidos', 'Pendentes/parciais', 'Com alerta', 'Valor dos pedidos (R$)', `Frete cimento ${rotuloPctGbi('Cimento')} (R$)`, `Frete demais ${rotuloPctGbi('Outros')} (R$)`, 'Frete total (R$)', '% do frete'],
        ...emp.map(e => [e.nome, e.pedidos, e.pendentes, e.alertas, e.valor, e.freteCimento, e.freteOutros, e.frete, tot.f ? e.frete / tot.f : 0]),
        ['TOTAL', tot.p, tot.pe, tot.al, tot.v, tot.fc, tot.fo, tot.f, 1],
    ]);
    XLSX.utils.book_append_sheet(wb, larg(wsE, [28, 9, 18, 11, 20, 20, 20, 16, 10]), 'Por empresa');

    // 2) Pedidos
    const wsP = XLSX.utils.aoa_to_sheet([
        ['Pedido', 'Empresa', 'Data', 'Cliente', 'Cidade', 'Status', 'Alerta', 'Motoristas / Placas', 'Valor (R$)', 'Frete cimento (R$)', 'Frete demais (R$)', 'Frete total (R$)', 'Baixa em', 'Baixa por', 'Observação da baixa'],
        ...entregas.map(e => { const c = calc(e); return [e.numero_pedido, e.empresa || 'Sem empresa', FMT(e.data_entrega), e.cliente || '', e.cidade || '', e.status, e.alerta ? 'SIM' : '',
            (e.motoristas || []).map(m => `${m.nome} (${m.placa || 's/ placa'})`).join('; '), c.valorTotal, c.freteCimento, c.freteOutros, c.freteTotal, FMT_HORA(e.baixa_em), e.baixa_por_nome || '', e.baixa_obs || '']; }),
    ]);
    XLSX.utils.book_append_sheet(wb, larg(wsP, [12, 24, 12, 24, 18, 11, 8, 40, 14, 16, 16, 16, 18, 18, 40]), 'Pedidos');

    // 3) Itens
    const wsI = XLSX.utils.aoa_to_sheet([
        ['Pedido', 'Empresa', 'Item', 'Qtd', 'Unid.', 'Categoria', 'Valor (R$)', '%', 'Frete (R$)'],
        ...entregas.flatMap(e => calc(e).itens.map(i => [e.numero_pedido, e.empresa || 'Sem empresa', i.descricao, i.quantidade ?? '', i.unidade || '', i.categoria === 'Cimento' ? 'Cimento' : 'Demais', i.valor, `${(i.percentual * 100).toFixed(0)}%`, i.frete])),
    ]);
    XLSX.utils.book_append_sheet(wb, larg(wsI, [12, 24, 36, 8, 8, 12, 14, 6, 14]), 'Itens');

    // 4) Pendências / alertas
    const pend = entregas.filter(e => e.alerta || e.status === 'Parcial' || e.status === 'Pendente');
    const wsA = XLSX.utils.aoa_to_sheet([
        ['Pedido', 'Empresa', 'Cliente', 'Cidade', 'Data', 'Status', 'Alerta', 'Itens que faltaram', 'Observação', 'Baixa em', 'Baixa por'],
        ...pend.map(e => [e.numero_pedido, e.empresa || 'Sem empresa', e.cliente || '', e.cidade || '', FMT(e.data_entrega), e.status, e.alerta ? 'SIM' : '',
            (e.itens_faltantes || []).map(i => `${i.descricao}${i.quantidade ? ` (${i.quantidade} ${i.unidade || ''})` : ''}`).join('; '), e.baixa_obs || '', FMT_HORA(e.baixa_em), e.baixa_por_nome || '']),
    ]);
    XLSX.utils.book_append_sheet(wb, larg(wsA, [12, 24, 24, 18, 12, 11, 8, 40, 40, 18, 18]), 'Pendências');

    // 5) Motorista / placa
    const acum = (fn) => { const m = new Map(); validas.forEach(e => { const c = calc(e); const ks = fn(e); ks.forEach(k => { const a = m.get(k) || { pedidos: 0, valor: 0, frete: 0 }; a.pedidos += 1 / ks.length; a.valor += c.valorTotal / ks.length; a.frete += c.freteTotal / ks.length; m.set(k, a); }); }); return [...m.entries()].sort((a, b) => b[1].frete - a[1].frete).map(([k, a]) => [k, Math.round(a.pedidos * 100) / 100, a.valor, a.frete]); };
    const wsM = XLSX.utils.aoa_to_sheet([['Motorista', 'Pedidos', 'Valor (R$)', 'Frete (R$)'], ...acum(e => { const l = (e.motoristas || []).filter(m => m.nome).map(m => m.nome); return l.length ? l : ['Sem motorista']; })]);
    XLSX.utils.book_append_sheet(wb, larg(wsM, [28, 10, 16, 16]), 'Por motorista');
    const wsPl = XLSX.utils.aoa_to_sheet([['Placa', 'Pedidos', 'Valor (R$)', 'Frete (R$)'], ...acum(e => { const l = (e.motoristas || []).filter(m => m.placa).map(m => m.placa); return l.length ? l : ['Sem placa']; })]);
    XLSX.utils.book_append_sheet(wb, larg(wsPl, [14, 10, 16, 16]), 'Por placa');

    XLSX.writeFile(wb, `${nomeArquivo}.xlsx`);
}
