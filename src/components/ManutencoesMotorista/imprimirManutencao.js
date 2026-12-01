// Modelo de impressão das manutenções dos motoristas (1 registro por página, com as fotos enviadas)
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const brl = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const fmtData = d => (d ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('pt-BR') : '—');

function paginaHtml(m) {
    const fotos = Array.isArray(m.fotos_urls) ? m.fotos_urls : [];
    return `<section class="folha">
<div class="emp">REGISTRO DE MANUTENÇÃO</div>
<div class="sub"><span>Emitido em ${new Date().toLocaleDateString('pt-BR')} ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span><span>${m.origem === 'carreta' ? 'Carreta' : 'Caminhão'}</span></div>
<table class="dados">
<tr><th>Data</th><td>${fmtData(m.data_manutencao)}</td><th>Placa</th><td class="mono">${esc(m.placa)}</td></tr>
<tr><th>Motorista</th><td>${esc(m.motorista?.name || '—')}</td><th>KM do veículo</th><td class="mono">${m.km != null && m.km !== '' ? Number(m.km).toLocaleString('pt-BR') : '—'}</td></tr>
<tr><th>Oficina</th><td colspan="3">${esc(m.oficina)}</td></tr>
<tr><th>Serviço realizado</th><td colspan="3">${esc(m.servico)}</td></tr>
${m.observacao ? `<tr><th>Observação</th><td colspan="3">${esc(m.observacao)}</td></tr>` : ''}
<tr class="tot"><th>Valor final</th><td colspan="3">${brl(m.valor)}</td></tr>
</table>
${fotos.length ? `<h3>Fotos anexadas (${fotos.length})</h3><div class="fotos">${fotos.map((u, i) => `<figure><img src="${esc(u)}" alt="Foto ${i + 1}"/><figcaption>Foto ${i + 1}</figcaption></figure>`).join('')}</div>` : '<p class="sem">Sem fotos anexadas.</p>'}
<div class="assin"><div><span></span>Motorista</div><div><span></span>Responsável / Administração</div></div>
</section>`;
}

/** Abre a janela de impressão com um ou vários registros (cada um em uma página A4). */
export function imprimirManutencoes(lista) {
    const regs = (Array.isArray(lista) ? lista : [lista]).filter(Boolean);
    if (!regs.length) return;
    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"/><title>Manutenções dos motoristas</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:Arial,Helvetica,sans-serif;font-size:10.5pt;color:#111;background:#fff}
.folha{width:186mm;margin:10mm auto;page-break-after:always}.folha:last-child{page-break-after:auto}
.emp{text-align:center;font-size:14pt;font-weight:bold;border:2px solid #222;padding:8px;letter-spacing:1px;margin-bottom:6px}
.sub{display:flex;justify-content:space-between;font-size:9pt;color:#444;margin-bottom:8px}
table.dados{width:100%;border-collapse:collapse;margin-bottom:10px}
.dados th,.dados td{border:1px solid #999;padding:6px 8px;text-align:left;vertical-align:top}
.dados th{background:#eee;width:26%;font-size:9pt;text-transform:uppercase;letter-spacing:.3px}
.mono{font-family:'Courier New',monospace;font-weight:bold}
.tot td{font-size:13pt;font-weight:bold}
h3{font-size:10.5pt;margin:12px 0 6px}
.fotos{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
figure{border:1px solid #bbb;padding:4px;break-inside:avoid;text-align:center}
figure img{width:100%;max-height:78mm;object-fit:contain}
figcaption{font-size:8pt;color:#555;margin-top:2px}
.sem{font-size:9pt;color:#777;font-style:italic}
.assin{display:flex;gap:30px;margin-top:34px}.assin div{flex:1;text-align:center;font-size:9pt;color:#333}
.assin span{display:block;border-top:1px solid #222;margin-bottom:3px}
@media print{@page{size:A4 portrait;margin:10mm 12mm}.folha{margin:0;width:auto}}
</style></head><body>${regs.map(paginaHtml).join('')}
<script>
(function(){var imgs=[].slice.call(document.images),n=imgs.length,feito=false;
function go(){if(feito)return;feito=true;window.print();}
if(!n){window.onload=go;return;}
var c=0;function ok(){c++;if(c>=n)go();}
imgs.forEach(function(i){if(i.complete)ok();else{i.onload=ok;i.onerror=ok;}});
setTimeout(go,8000);})();
</script></body></html>`;
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) { alert('Permita popups para este site e tente novamente.'); return; }
    win.document.write(html);
    win.document.close();
}
