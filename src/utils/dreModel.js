// ─────────────────────────────────────────────────────────────────────────────
// DRE — modelo único (carretas / caminhões / geral) para tela, Excel e impressão
//
// Um "modelo de DRE" é um objeto simples:
// {
//   titulo:   'DRE — Transporte Caminhões',
//   periodo:  '2026-11' | '2026-10 a 2026-11',
//   kpis:     [{ l, v, c, bg, i, sub }]            (v = número em R$)
//   rows:     [ linhas — ver tipos abaixo ],
//   mensal:   { cab: [...], linhas: [[...]] }      (opcional — quadro mês a mês)
//   detalhes: [{ nome, cab: [...], linhas: [[...]] }]  (opcional — abas p/ conferência)
// }
//
// Tipos de linha (rows):
//   { t:'secao',  label, cor }
//   { t:'linha',  label, valor, cor, neg }         neg = mostra entre parênteses
//   { t:'sub',    label, valor, cor }              detalhe recuado (↳)
//   { t:'nota',   label, aviso }                   texto solto
//   { t:'margem', label, valor, pct, kind }        kind: 'bruta' | 'liquida'
// ─────────────────────────────────────────────────────────────────────────────
import * as XLSX from 'xlsx-js-style'; // mesma API do xlsx, com suporte a estilos de célula

export const brl = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const fmtPctDre = v => `${Number(v) >= 0 ? '+' : ''}${Number(v || 0).toFixed(1)}%`;

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Remove caracteres inválidos em nome de aba do Excel e limita a 31 chars. */
const nomeAba = n => String(n || 'Dados').replace(/[\\/?*[\]:]/g, ' ').slice(0, 31);

/** Converte as linhas do DRE numa matriz para planilha. (`tipos` = tipo de cada linha, para a formatação) */
export function dreParaMatriz(dre) {
    const out = [[String(dre.titulo || 'DRE').toUpperCase(), '']];
    const tipos = ['titulo'];
    const add = (linha, tipo) => { out.push(linha); tipos.push(tipo); };
    add(['Período:', dre.periodo || ''], 'periodo');
    add(['', ''], 'vazio');
    (dre.rows || []).forEach(r => {
        if (r.t === 'secao') { add(['', ''], 'vazio'); add([String(r.label).toUpperCase(), ''], 'secao'); }
        else if (r.t === 'linha') add([r.label, r.neg ? -Math.abs(Number(r.valor || 0)) : Number(r.valor || 0)], 'linha');
        else if (r.t === 'sub') add([`   → ${r.label}`, Number(r.valor || 0)], 'sub');
        else if (r.t === 'nota') add([r.label, ''], r.aviso ? 'aviso' : 'nota');
        else if (r.t === 'margem') {
            add([r.label, Number(r.valor || 0)], 'margem');
            if (r.pct != null) add([`${r.label} %`, `${Number(r.pct).toFixed(2)}%`], 'pct');
        }
    });
    out._tipos = tipos;
    return out;
}

// ─── Padrão de formatação dos Excel de DRE (Carretas, Caminhões e Geral) ─────
// Fonte 12, tudo centralizado, valores em formato contábil R$, títulos e linhas
// principais em negrito, avisos em vermelho e larguras ajustadas ao conteúdo.
const FMT_CONTABIL = '_-"R$"\\ * #,##0.00_-;\\-"R$"\\ * #,##0.00_-;_-"R$"\\ * "-"??_-;_-@_-';
// colunas numéricas que NÃO são dinheiro (ficam no formato Geral)
const NAO_MOEDA = /\((l|km|kg|un|t)\)|viagens|carregamentos|toneladas|unidade|\bkm\b|litros|qtd|quantidade|peso|^nº|^n°|pedidos|%/i;

const estiloBase = (extra = {}) => ({ font: { sz: 12, ...(extra.font || {}) }, alignment: { horizontal: 'center', vertical: 'center', wrapText: false } });

function larguraAuto(matriz, minimo = 8, maximo = 80) {
    const n = Math.max(0, ...matriz.map(l => l.length));
    return Array.from({ length: n }, (_, c) => {
        const tam = Math.max(...matriz.map(l => {
            const v = l[c];
            if (v == null) return 0;
            return typeof v === 'number' ? v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).length + 5 : String(v).length;
        }));
        return { wch: Math.min(maximo, Math.max(minimo, tam + 3)) };
    });
}

/** Aplica o padrão às células da aba. `moedaCol(c)` diz se a coluna c é dinheiro; `negrito(r, c)` / `vermelho(r)` opcionais. */
function aplicarPadrao(ws, { moedaCol = () => true, negrito = () => false, vermelho = () => false } = {}) {
    const ref = ws['!ref']; if (!ref) return;
    const r = XLSX.utils.decode_range(ref);
    for (let R = r.s.r; R <= r.e.r; R++) {
        for (let C = r.s.c; C <= r.e.c; C++) {
            const end = XLSX.utils.encode_cell({ r: R, c: C });
            const cel = ws[end] || (ws[end] = { t: 's', v: '' });
            const st = estiloBase({ font: { bold: negrito(R, C) || undefined, color: vermelho(R) ? { rgb: 'FFFF0000' } : undefined } });
            cel.s = st;
            if (cel.t === 'n' && moedaCol(C)) cel.z = FMT_CONTABIL;
        }
    }
}

/** Aba de tabela simples: cabeçalho na 1ª linha; colunas de dinheiro pelo nome do cabeçalho. */
export function abaTabelaPadrao(cab, linhas) {
    const matriz = [cab, ...linhas];
    const ws = XLSX.utils.aoa_to_sheet(matriz);
    ws['!cols'] = larguraAuto(matriz);
    aplicarPadrao(ws, { moedaCol: c => !NAO_MOEDA.test(String(cab[c] ?? '')) });
    return ws;
}

/**
 * Aba de resumo (coluna A = rótulo, B = valor) no padrão: tipos deduzidos do rótulo
 * (título, período, SEÇÃO EM MAIÚSCULAS, "  → detalhe", linhas principais e margens).
 */
export function abaResumoPadrao(matriz) {
    const cont = /^(total de viagens|viagens finalizadas|carregamentos)$/i;
    const tipo = (l, i) => {
        const t = String(l ?? '');
        if (i === 0) return 'titulo';
        if (/^per[ií]odo/i.test(t)) return 'periodo';
        if (!t.trim()) return 'vazio';
        if (/^\s*→/.test(t) || /^\s{2,}/.test(t)) return 'sub';
        if (/[A-ZÀ-Ú]/.test(t) && t === t.toUpperCase() && !/\d/.test(t.replace(/[—-]/g, ''))) return 'secao';
        if (/^margem/i.test(t)) return 'margem';
        return 'linha';
    };
    const tipos = matriz.map((l, i) => tipo(l[0], i));
    const ws = XLSX.utils.aoa_to_sheet(matriz);
    ws['!cols'] = [{ wch: 56.8 }, { wch: 20.8 }];
    aplicarPadrao(ws, {
        negrito: R => ['titulo', 'periodo', 'secao', 'linha', 'margem'].includes(tipos[R]),
        moedaCol: () => true,
    });
    // linhas de contagem (viagens etc.) não são dinheiro
    matriz.forEach((l, R) => { if (cont.test(String(l[0] ?? '').trim())) { const c = ws[XLSX.utils.encode_cell({ r: R, c: 1 })]; if (c) delete c.z; } });
    return ws;
}

/** Exporta o DRE completo (resumo + quadro mensal + abas de conferência) no padrão visual único. */
export function exportDreExcel(dre, nomeArquivo) {
    const wb = XLSX.utils.book_new();
    const matriz = dreParaMatriz(dre);
    const tipos = matriz._tipos || [];
    const ws = XLSX.utils.aoa_to_sheet(matriz);
    ws['!cols'] = [{ wch: 56.8 }, { wch: 20.8 }];
    aplicarPadrao(ws, {
        negrito: R => ['titulo', 'periodo', 'secao', 'linha', 'margem'].includes(tipos[R]),
        vermelho: R => tipos[R] === 'aviso',
    });
    XLSX.utils.book_append_sheet(wb, ws, 'DRE');

    if (dre.mensal?.linhas?.length) XLSX.utils.book_append_sheet(wb, abaTabelaPadrao(dre.mensal.cab, dre.mensal.linhas), 'Mensal');
    const usados = new Set(['DRE', 'Mensal']);
    (dre.detalhes || []).forEach(d => {
        if (!d.linhas?.length) return;
        let nome = nomeAba(d.nome);
        let n = 2;
        while (usados.has(nome)) nome = nomeAba(`${d.nome} ${n++}`);
        usados.add(nome);
        XLSX.utils.book_append_sheet(wb, abaTabelaPadrao(d.cab, d.linhas), nome);
    });
    const base = String(nomeArquivo || `dre_${dre.periodo || ''}`).replace(/[^\w.-]+/g, '_');
    XLSX.writeFile(wb, base.endsWith('.xlsx') ? base : `${base}.xlsx`);
}

/** Impressão no mesmo padrão dos demais impressos do sistema (janela + window.print). */
export function printDre(dre) {
    const linhasHtml = (dre.rows || []).map(r => {
        if (r.t === 'secao') return `<tr><td colspan="2" class="sec" style="color:${esc(r.cor || '#111')}">${esc(r.label)}</td></tr>`;
        if (r.t === 'linha') return `<tr><td class="l1">${esc(r.label)}</td><td class="v" style="color:${esc(r.cor || '#111')}">${r.neg ? '(' + brl(r.valor) + ')' : brl(r.valor)}</td></tr>`;
        if (r.t === 'sub') return `<tr><td class="l2">↳ ${esc(r.label)}</td><td class="v2">${brl(r.valor)}</td></tr>`;
        if (r.t === 'nota') return `<tr><td colspan="2" class="nota${r.aviso ? ' aviso' : ''}">${esc(r.label)}</td></tr>`;
        if (r.t === 'margem') {
            const neg = Number(r.valor) < 0;
            return `<tr class="mg ${r.kind === 'bruta' ? 'mgb' : (neg ? 'mgn' : 'mgl')}"><td>${esc(r.label)}${r.pct != null ? ` <small>(${fmtPctDre(r.pct)})</small>` : ''}</td><td class="v">${brl(r.valor)}</td></tr>`;
        }
        return '';
    }).join('');

    const tab = (cab, linhas) => `<table class="dados"><thead><tr>${cab.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${linhas.map(l => `<tr>${l.map((c, i) => `<td${i > 0 && typeof c === 'number' ? ' class="r"' : ''}>${typeof c === 'number' ? esc(c.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })) : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

    const kpis = (dre.kpis || []).length ? `<div class="kpis">${dre.kpis.map(k => `<div class="kpi"><small>${esc(k.l)}</small><b style="color:${esc(k.c || '#111')}">${brl(k.v)}</b>${k.sub ? `<small>${esc(k.sub)}</small>` : ''}</div>`).join('')}</div>` : '';

    const html = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="UTF-8"/>
<title>${esc(dre.titulo || 'DRE')}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:Arial,Helvetica,sans-serif;font-size:10.5pt;color:#111;background:#fff}
.page{width:186mm;margin:10mm auto}
.emp{text-align:center;font-size:14pt;font-weight:bold;border:2px solid #222;padding:8px;letter-spacing:1px;margin-bottom:8px}
.per{display:flex;justify-content:space-between;font-size:9.5pt;margin-bottom:8px;color:#333}
.kpis{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.kpi{flex:1 1 30%;border:1px solid #bbb;padding:5px 8px;border-radius:4px;display:flex;flex-direction:column}
.kpi small{color:#555;font-size:8pt}.kpi b{font-size:11pt}
table{width:100%;border-collapse:collapse}
.dre td{padding:4px 8px;border-bottom:1px solid #eee}
.sec{background:#e8e8e8;font-weight:bold;text-transform:uppercase;font-size:9.5pt;letter-spacing:.5px;padding:6px 8px!important}
.l1{padding-left:14px!important}.l2{padding-left:30px!important;color:#555;font-size:9.5pt}
.v{text-align:right;font-weight:bold;white-space:nowrap}.v2{text-align:right;color:#555;font-size:9.5pt;white-space:nowrap}
.nota{font-size:9pt;color:#555;padding-left:30px!important}.aviso{color:#92400E}
.mg td{padding:7px 8px;font-weight:bold;border:1px solid #999}
.mgb td{background:#F0FDF4}.mgl td{background:#EFF6FF}.mgn td{background:#FEF2F2;color:#B91C1C}
h3{margin:14px 0 4px;font-size:11pt}
.dados th{background:#eee;border:1px solid #999;padding:4px 6px;font-size:8.5pt;text-align:left}
.dados td{border:1px solid #bbb;padding:3px 6px;font-size:8.5pt}.dados td.r{text-align:right}
.rod{margin-top:14px;font-size:8pt;color:#666;text-align:right}
@media print{html,body{margin:0}@page{size:A4 portrait;margin:10mm 12mm}.page{margin:0;width:auto}}
</style></head><body><div class="page">
<div class="emp">${esc(dre.titulo || 'DEMONSTRATIVO DE RESULTADO (DRE)')}</div>
<div class="per"><span>Período: <b>${esc(dre.periodo || '')}</b></span><span>Emitido em ${new Date().toLocaleDateString('pt-BR')} ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span></div>
${kpis}
<table class="dre"><tbody>${linhasHtml}</tbody></table>
${dre.mensal?.linhas?.length ? `<h3>Resultado mês a mês</h3>${tab(dre.mensal.cab, dre.mensal.linhas)}` : ''}
<div class="rod">LogiFlow — valores em R$; despesas abatidas pela data de vencimento</div>
</div>
<script>window.onload=function(){window.print();window.onfocus=function(){setTimeout(function(){window.close();},500);}};</script>
</body></html>`;
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) { alert('Permita popups para este site e tente novamente.'); return; }
    win.document.write(html);
    win.document.close();
}
