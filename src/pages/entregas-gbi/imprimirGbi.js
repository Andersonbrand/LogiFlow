import { calcularFreteGbi, rotuloPctGbi, chaveEmpresaGbi } from 'services/entregasGbiService';

const esc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const BRL = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const NUM = v => Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const FMT = d => (d ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('pt-BR') : '—');
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Converte o filtro (diário/semanal/mensal + data escolhida) em intervalo { inicio, fim, rotulo }. */
export function intervaloImpressaoGbi(tipo, valor) {
    if (tipo === 'mensal') {
        const [y, m] = String(valor).split('-').map(Number);
        if (!y || !m) return null;
        return { inicio: `${y}-${String(m).padStart(2, '0')}-01`, fim: iso(new Date(y, m, 0)), rotulo: `Mês de ${new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}` };
    }
    if (!valor) return null;
    const d = new Date(`${valor}T00:00:00`);
    if (tipo === 'semanal') {
        const dow = (d.getDay() + 6) % 7; // segunda = 0
        const ini = new Date(d); ini.setDate(d.getDate() - dow);
        const fim = new Date(ini); fim.setDate(ini.getDate() + 6);
        return { inicio: iso(ini), fim: iso(fim), rotulo: `Semana de ${FMT(iso(ini))} a ${FMT(iso(fim))}` };
    }
    return { inicio: valor, fim: valor, rotulo: `Dia ${FMT(valor)}` };
}

/** Agrupa por empresa (mesma regra de nome da DRE), ordenado pelo nome. */
export function agruparPorEmpresaGbi(entregas) {
    const m = new Map();
    entregas.forEach(e => {
        const k = chaveEmpresaGbi(e.empresa) || '__sem__';
        const g = m.get(k) || { nome: (e.empresa || '').trim() || 'Sem empresa', pedidos: [] };
        g.pedidos.push(e); m.set(k, g);
    });
    return [...m.values()].sort((a, b) => a.nome.localeCompare(b.nome));
}

function secaoEmpresa(g, { rotulo, campoData, detalhar }) {
    const pedidos = g.pedidos.slice().sort((a, b) => String(a[campoData] || a.data_entrega).localeCompare(String(b[campoData] || b.data_entrega)) || String(a.numero_pedido).localeCompare(String(b.numero_pedido), 'pt-BR', { numeric: true }));
    const calc = pedidos.map(p => calcularFreteGbi(p.itens));
    const validos = pedidos.map((p, i) => ({ p, c: calc[i] })).filter(x => x.p.status !== 'Cancelado');
    const tot = validos.reduce((a, { c }) => ({ v: a.v + c.valorTotal, fc: a.fc + c.freteCimento, fo: a.fo + c.freteOutros, f: a.f + c.freteTotal }), { v: 0, fc: 0, fo: 0, f: 0 });

    const porForma = new Map();
    validos.forEach(({ p, c }) => {
        const k = (p.forma_pagamento || '').trim() || 'Não informada';
        const a = porForma.get(k) || { n: 0, v: 0 }; a.n += 1; a.v += c.valorTotal; porForma.set(k, a);
    });

    const linhas = pedidos.map((p, i) => {
        const c = calc[i];
        const cancel = p.status === 'Cancelado';
        const mots = (p.motoristas || []).map(m => `${esc(m.nome)}${m.placa ? ` (${esc(m.placa)})` : ''}`).join('<br>');
        const det = detalhar && (c.itens || []).length
            ? `<tr class="det"><td></td><td colspan="9">${c.itens.map(it => `${esc(it.descricao)} — ${esc(it.quantidade ?? '')} ${esc(it.unidade || '')} · ${BRL(it.valor)}`).join(' &nbsp;|&nbsp; ')}</td></tr>` : '';
        return `<tr class="${cancel ? 'cancel' : ''}">
            <td class="b">${esc(p.numero_pedido)}</td><td>${FMT(p.data_pedido)}</td><td>${FMT(p.data_entrega)}</td>
            <td>${esc(p.cliente || '—')}</td><td>${esc(p.cidade || '—')}</td><td>${esc(p.forma_pagamento || '—')}</td>
            <td>${mots || '—'}</td><td class="c">${esc(p.status)}</td>
            <td class="r">${NUM(c.valorTotal)}</td><td class="r">${NUM(c.freteTotal)}</td></tr>${det}`;
    }).join('');

    const formas = [...porForma.entries()].sort((a, b) => b[1].v - a[1].v)
        .map(([k, a]) => `<tr><td>${esc(k)}</td><td class="c">${a.n}</td><td class="r">${NUM(a.v)}</td></tr>`).join('');

    return `<section class="empresa">
        <header><div><h1>Entregas em Guanambi</h1><h2>${esc(g.nome)}</h2></div>
            <div class="per"><b>${esc(rotulo)}</b><br><span>Filtrado pela data ${campoData === 'data_pedido' ? 'do pedido' : 'da entrega'}</span></div></header>
        <table class="main"><thead><tr>
            <th>Pedido</th><th>Data pedido</th><th>Data entrega</th><th>Cliente</th><th>Cidade</th><th>Forma de pagamento</th><th>Motorista / placa</th><th>Status</th><th class="r">Valor (R$)</th><th class="r">Frete (R$)</th>
        </tr></thead><tbody>${linhas || '<tr><td colspan="10" class="c">Nenhum pedido no período.</td></tr>'}</tbody>
        <tfoot><tr><td colspan="8" class="r">TOTAL (${validos.length} pedido(s), sem cancelados)</td><td class="r">${NUM(tot.v)}</td><td class="r">${NUM(tot.f)}</td></tr></tfoot></table>
        <div class="rodape">
            <table class="mini"><thead><tr><th>Forma de pagamento</th><th class="c">Pedidos</th><th class="r">Valor (R$)</th></tr></thead><tbody>${formas || '<tr><td colspan="3" class="c">—</td></tr>'}</tbody></table>
            <table class="mini"><thead><tr><th colspan="2">Frete</th></tr></thead><tbody>
                <tr><td>Cimento (${rotuloPctGbi('Cimento')})</td><td class="r">${NUM(tot.fc)}</td></tr>
                <tr><td>Demais itens (${rotuloPctGbi('Outros')})</td><td class="r">${NUM(tot.fo)}</td></tr>
                <tr class="tot"><td>Frete total</td><td class="r">${NUM(tot.f)}</td></tr></tbody></table>
        </div>
        <div class="assin"><div>Responsável pela conferência</div><div>Data: ____/____/______</div></div>
    </section>`;
}

const CSS = `
@page { size: A4 landscape; margin: 10mm; }
* { box-sizing: border-box; }
body { font-family: Arial, Helvetica, sans-serif; color: #111; font-size: 10px; margin: 0; }
section.empresa { page-break-after: always; }
section.empresa:last-child { page-break-after: auto; }
header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #1E3A8A; padding-bottom: 6px; margin-bottom: 8px; }
h1 { font-size: 11px; margin: 0; color: #475569; text-transform: uppercase; letter-spacing: .08em; }
h2 { font-size: 20px; margin: 2px 0 0; color: #1E3A8A; }
.per { text-align: right; font-size: 11px; } .per span { color: #64748B; font-size: 9px; }
table { width: 100%; border-collapse: collapse; }
table.main th { background: #1E3A8A; color: #fff; text-align: left; padding: 5px 6px; font-size: 9px; }
table.main td { padding: 4px 6px; border-bottom: 1px solid #E2E8F0; vertical-align: top; }
table.main tbody tr:nth-child(even) td { background: #F8FAFC; }
table.main tr.cancel td { color: #94A3B8; text-decoration: line-through; }
table.main tr.det td { font-size: 9px; color: #475569; background: #fff !important; }
table.main tfoot td { font-weight: bold; padding: 6px; border-top: 2px solid #1E3A8A; background: #EFF6FF; }
.r { text-align: right; font-variant-numeric: tabular-nums; } .c { text-align: center; } .b { font-weight: bold; }
.rodape { display: flex; gap: 16px; margin-top: 12px; align-items: flex-start; }
table.mini { width: auto; min-width: 260px; } table.mini th { background: #E2E8F0; padding: 4px 8px; text-align: left; font-size: 9px; } table.mini td { padding: 3px 8px; border-bottom: 1px solid #E2E8F0; }
table.mini tr.tot td { font-weight: bold; background: #EFF6FF; }
.assin { display: flex; justify-content: space-between; margin-top: 34px; font-size: 10px; } .assin div:first-child { border-top: 1px solid #111; padding-top: 3px; width: 280px; }
thead { display: table-header-group; } tr { page-break-inside: avoid; }
`;

/**
 * Imprime (ou salva em PDF pelo diálogo do navegador) um modelo por empresa: uma página (ou mais)
 * para cada empresa, com os pedidos do período, totais, resumo por forma de pagamento e frete.
 * Usa um iframe oculto — não depende de pop-up liberado.
 */
export function imprimirEntregasGbi(entregas, { rotulo, campoData = 'data_entrega', detalhar = false } = {}) {
    const grupos = agruparPorEmpresaGbi(entregas);
    if (!grupos.length) return false;
    const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Entregas em Guanambi — ${esc(rotulo)}</title><style>${CSS}</style></head><body>${grupos.map(g => secaoEmpresa(g, { rotulo, campoData, detalhar })).join('')}</body></html>`;
    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow.document;
    doc.open(); doc.write(html); doc.close();
    const limpar = () => setTimeout(() => iframe.remove(), 1000);
    iframe.onload = () => { try { iframe.contentWindow.focus(); iframe.contentWindow.print(); } finally { limpar(); } };
    // alguns navegadores já terminam de carregar no write(): garante a impressão uma única vez
    setTimeout(() => { if (iframe.isConnected && !iframe.dataset.impresso) { iframe.dataset.impresso = '1'; try { iframe.contentWindow.focus(); iframe.contentWindow.print(); } finally { limpar(); } } }, 600);
    return true;
}
