// ─────────────────────────────────────────────────────────────────────────────
// IMPRESSÃO — Requisição de Troca de Óleo (módulo Carretas / Oficina)
//
// Serve para os dois momentos:
//  • Solicitação (admin): motorista, placa, serviços/óleos solicitados, fotos e
//    assinatura do admin. A tabela de execução sai com linhas em branco para o
//    mecânico preencher à mão, se preferirem papel.
//  • Retorno (mecânico): se a requisição já foi executada, imprime o que foi
//    trocado (óleo, litros, KM), peças, observações, fotos e assinatura.
// ─────────────────────────────────────────────────────────────────────────────
const NOMES_SISTEMA = { motor: 'Motor', diferencial: 'Diferencial', cambio: 'Caixa de cambio', direcao: 'Direcao hidraulica' };

export function printRequisicaoOleo(req, trocas = []) {
    const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const fmt = d => {
        if (!d) return '—';
        const dt = new Date(d);
        return dt.toLocaleDateString('pt-BR') + ' ' + dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    };
    const fmtDia = d => (d ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('pt-BR') : '—');

    const numero     = req.numero != null ? `TO-${String(req.numero).padStart(4, '0')}` : '—';
    const placa      = req.veiculo_placa || '—';
    const modelo     = req.veiculo_modelo || '';
    const motorista  = req.motorista_nome || '—';
    const mecanico   = req.mecanico?.name || 'Nao atribuido';
    const prioridade = req.prioridade || 'Normal';
    const sistemas   = req.sistemas || [];
    const fotosAdmin = (req.fotos_admin || []).slice(0, 6);
    const fotosMec   = (req.fotos_mecanico || []).slice(0, 6);
    const pecas      = req.pecas_solicitadas || [];
    const executada  = trocas.length > 0;

    const caixa = sistemas.length
        ? sistemas.map(s => `<span style="display:inline-block;margin-right:14px">[ ${executada && trocas.some(t => t.sistema === s) ? 'X' : '&nbsp;'} ] ${esc(NOMES_SISTEMA[s] || s)}</span>`).join('')
        : '—';

    const linhasExecucao = executada
        ? trocas.map(t => `<tr><td>${esc(NOMES_SISTEMA[t.sistema] || t.sistema)}</td><td>${esc(t.oleo)}</td><td>${t.litros != null ? esc(Number(t.litros).toLocaleString('pt-BR')) + ' L' : '—'}</td><td>${t.km_troca != null ? esc(Number(t.km_troca).toLocaleString('pt-BR')) + ' km' : '—'}</td><td>${esc(fmtDia(t.data_troca))}</td></tr>`).join('')
        : (sistemas.length ? sistemas : ['', '']).map(s => `<tr style="height:26px"><td>${esc(NOMES_SISTEMA[s] || '')}</td><td></td><td></td><td></td><td></td></tr>`).join('');

    const galeria = (fotos, titulo) => fotos.length ? `
<table style="margin-top:8px"><tr><td class="sec">${titulo}</td></tr>
<tr><td style="padding:6px"><div class="fotos">${fotos.map(f => `<img src="${f}" alt=""/>`).join('')}</div></td></tr></table>` : '';

    const assin = (nome, rotulo) => `
  <div style="width:48%">
    ${nome ? `
    <div style="border-bottom:1px solid #222;height:40px;display:flex;align-items:flex-end;justify-content:center;padding-bottom:4px">
      <span style="font-family:'Brush Script MT',cursive;font-size:16pt;color:#1D4ED8">${esc(nome)}</span>
    </div>
    <div style="text-align:center;font-size:8pt;color:#059669;padding-top:2px">✓ Assinado digitalmente</div>` : `
    <div style="border-bottom:1px solid #222;height:40px"></div>`}
    <div style="text-align:center;font-size:9pt;padding-top:3px">${rotulo}</div>
  </div>`;

    const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8"/>
<title>Requisicao de Troca de Oleo ${esc(numero)}</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{font-family:Arial,Helvetica,sans-serif;font-size:11pt;color:#111;background:#fff}
  .page{width:180mm;margin:10mm auto}
  table{width:100%;border-collapse:collapse;table-layout:fixed}
  td{border:1px solid #222;padding:5px 8px;vertical-align:top;word-break:break-word}
  .lbl{background:#f0f0f0;font-weight:bold;white-space:nowrap;width:28%}
  .sec{background:#e8e8e8;font-weight:bold;text-align:center;font-size:12pt;padding:7px 8px}
  .emp{text-align:center;font-size:14pt;font-weight:bold;border:2px solid #222;padding:8px;letter-spacing:2px}
  .urgente{color:#B91C1C;font-weight:bold}
  .fotos{display:flex;flex-wrap:wrap;gap:6px}
  .fotos img{width:56mm;height:42mm;object-fit:cover;border:1px solid #999}
  @media print{html,body{margin:0}@page{size:A4 portrait;margin:10mm 15mm}.page{margin:0;width:auto}}
</style>
</head>
<body><div class="page">

<table style="margin-bottom:8px"><tr><td class="emp">REQUISICAO DE TROCA DE OLEO - OFICINA</td></tr></table>

<table>
  <tr><td class="lbl">No da requisicao:</td><td>${esc(numero)}</td></tr>
  <tr><td class="lbl">Data de abertura:</td><td>${esc(fmt(req.created_at))}</td></tr>
  <tr><td class="lbl">Veiculo / Placa:</td><td>${esc(placa)}${modelo ? ' - ' + esc(modelo) : ''}</td></tr>
  <tr><td class="lbl">Motorista:</td><td>${esc(motorista)}</td></tr>
  <tr><td class="lbl">Mecanico responsavel:</td><td>${esc(mecanico)}</td></tr>
  <tr><td class="lbl">Prioridade:</td><td class="${prioridade === 'Urgente' ? 'urgente' : ''}">${esc(prioridade)}${prioridade === 'Urgente' ? ' !' : ''}</td></tr>
  <tr><td class="lbl">Status:</td><td>${esc(req.status || 'Pendente')}</td></tr>
</table>

<table style="margin-top:8px">
  <tr><td class="sec">Servicos / Trocas de Oleo Solicitados</td></tr>
  <tr><td>${caixa}</td></tr>
  ${req.servicos_solicitados ? `<tr><td>${esc(req.servicos_solicitados)}</td></tr>` : ''}
</table>

${galeria(fotosAdmin, 'Fotos da Solicitacao')}

<table style="margin-top:8px">
  <tr><td class="sec" colspan="5">${executada ? 'Execucao (retorno do mecanico)' : 'Execucao (preencher pelo mecanico)'}</td></tr>
  <tr>
    <td class="lbl" style="width:24%">Sistema</td><td class="lbl" style="width:30%">Oleo usado</td>
    <td class="lbl" style="width:14%">Litros</td><td class="lbl" style="width:18%">KM na troca</td><td class="lbl" style="width:14%">Data</td>
  </tr>
  ${linhasExecucao}
</table>

${pecas.length ? `
<table style="margin-top:8px">
  <tr><td class="sec" colspan="3">Pecas / Acessorios Complementares</td></tr>
  <tr><td class="lbl" style="width:55%">Item</td><td class="lbl" style="width:15%">Qtd.</td><td class="lbl" style="width:30%">Status</td></tr>
  ${pecas.map(p => `<tr><td>${esc(p.item)}</td><td>${esc(p.quantidade)}</td><td>${esc(p.status || 'Pendente')}</td></tr>`).join('')}
</table>` : ''}

${req.necessita_compra ? `
<table style="margin-top:8px">
  <tr><td class="sec">Necessidade de Compra</td></tr>
  <tr><td>${esc(req.compra_descricao || 'Mecanico informou necessidade de compra.')}</td></tr>
</table>` : ''}

${req.problema_encontrado ? `
<table style="margin-top:8px"><tr><td class="sec">Problema Reportado pelo Mecanico</td></tr><tr><td>${esc(req.problema_encontrado)}</td></tr></table>` : ''}

<table style="margin-top:8px">
  <tr><td class="sec">Observacoes</td></tr>
  <tr><td style="min-height:40px;height:${req.obs_mecanico ? 'auto' : '40px'}">${esc(req.obs_mecanico || '')}</td></tr>
  ${req.finalizada_em ? `<tr><td><b>Finalizada em:</b> ${esc(fmt(req.finalizada_em))}</td></tr>` : ''}
</table>

${galeria(fotosMec, 'Fotos da Execucao')}

<div style="margin-top:34px;display:flex;justify-content:space-between;align-items:flex-start">
  ${assin(req.assinatura_mecanico, 'ASSINATURA DO MECANICO')}
  ${assin(req.assinatura_admin, 'ASSINATURA DO RESPONSAVEL / ADMIN')}
</div>

</div>
<script>
  window.onload=function(){window.print();window.onfocus=function(){setTimeout(function(){window.close();},500);}};
</script>
</body></html>`;

    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) { alert('Permita popups para este site e tente novamente.'); return; }
    win.document.write(html);
    win.document.close();
}
