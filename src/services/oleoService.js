import { useState, useEffect, useCallback } from 'react';
import { supabase, subscribeTabela } from './supabaseClient';
import { SISTEMAS_OLEO, SISTEMAS_OLEO_PADRAO, CORES_SISTEMA_NOVO, setSistemasOleo, veiculoKey } from 'config/oleoConfig';

// ─────────────────────────────────────────────────────────────────────────────
// TROCA DE ÓLEO — requisições (OS de óleo), trocas executadas, planos e catálogo
// ─────────────────────────────────────────────────────────────────────────────

const agora = () => new Date().toISOString();

// ─── Catálogo de óleos e aditivos (com marca) ────────────────────────────────
export const TIPOS_CATALOGO = [
    { id: 'oleo',    label: 'Óleo' },
    { id: 'aditivo', label: 'Aditivo' },
];

export async function fetchOleoCatalogo({ incluirInativos = false } = {}) {
    let q = supabase.from('oleo_catalogo').select('*').order('nome', { ascending: true });
    if (!incluirInativos) q = q.eq('ativo', true);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
}

export async function addOleoCatalogo(nome, sistema = 'todos', extra = {}) {
    const { data, error } = await supabase.from('oleo_catalogo').insert({ nome: nome.trim(), sistema, ...extra }).select().single();
    if (error) throw error;
    return data;
}

export async function saveOleoCatalogoItem(item) {
    const { id, ...campos } = item;
    const payload = { ...campos, nome: String(campos.nome || '').trim(), marca: (campos.marca || '').trim() || null };
    if (id) {
        const { data, error } = await supabase.from('oleo_catalogo').update(payload).eq('id', id).select().single();
        if (error) throw error;
        return data;
    }
    const { data, error } = await supabase.from('oleo_catalogo').insert(payload).select().single();
    if (error) throw error;
    return data;
}

export async function deleteOleoCatalogoItem(id) {
    const { error } = await supabase.from('oleo_catalogo').delete().eq('id', id);
    if (error) throw error;
}

/** Texto de exibição: "15W40 (motor diesel) — Ipiranga". */
export const rotuloCatalogo = o => (o?.marca ? `${o.nome} — ${o.marca}` : (o?.nome || ''));

// Óleos aplicáveis a um sistema (inclui os marcados como "todos"); aditivos ficam de fora
export function oleosDoSistema(catalogo = [], sistema) {
    return catalogo.filter(o => (o.tipo || 'oleo') === 'oleo' && (o.sistema === sistema || o.sistema === 'todos')).map(rotuloCatalogo);
}

// Itens (óleos + aditivos) que podem entrar na lista de quantidades do plano de um sistema
export function itensCatalogoDoSistema(catalogo = [], sistema) {
    return catalogo.filter(o => o.sistema === sistema || o.sistema === 'todos');
}

// ─── Requisições ─────────────────────────────────────────────────────────────
export async function fetchOleoRequisicoes({ status, mecanicoId, dataInicio, dataFim } = {}) {
    let q = supabase
        .from('oleo_requisicoes')
        .select('*, mecanico:mecanico_id(id, name)')
        .order('created_at', { ascending: false });
    if (status) q = q.eq('status', status);
    // Visão do mecânico: sem rascunhos, apenas as dele ou ainda sem mecânico atribuído
    if (mecanicoId) {
        q = q.neq('status', 'Rascunho').or(`mecanico_id.eq.${mecanicoId},mecanico_id.is.null`);
    }
    if (dataInicio) q = q.gte('created_at', dataInicio);
    if (dataFim)    q = q.lte('created_at', dataFim + 'T23:59:59');
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
}

export async function createOleoRequisicao(req) {
    const { data, error } = await supabase.from('oleo_requisicoes').insert(req).select().single();
    if (error) throw error;
    return data;
}

export async function updateOleoRequisicao(id, updates) {
    const { data, error } = await supabase
        .from('oleo_requisicoes')
        .update({ ...updates, updated_at: agora() })
        .eq('id', id).select().single();
    if (error) throw error;
    return data;
}

export async function deleteOleoRequisicao(id) {
    const { data, error } = await supabase.from('oleo_requisicoes').delete().eq('id', id).select('id');
    if (error) throw error;
    if (!data || data.length === 0) throw new Error('Nenhum registro foi excluído — verifique as permissões de acesso.');
}

// Mecânico assume/inicia o serviço
export async function iniciarOleoRequisicao(id, mecanicoId) {
    return updateOleoRequisicao(id, { status: 'Em Andamento', mecanico_id: mecanicoId });
}

export async function reportarProblemaOleo(id, problema) {
    return updateOleoRequisicao(id, { status: 'Problema Reportado', problema_encontrado: problema });
}

/**
 * Finaliza a requisição: grava uma troca por sistema executado e devolve o
 * retorno do mecânico (peças, compra, observações, fotos, assinatura).
 * É idempotente: refinalizar substitui as trocas anteriores da requisição.
 */
export async function finalizarOleoRequisicao(req, dados) {
    const { veiculo, motoristaNome, motoristaId, trocas, pecas, necessitaCompra, compraDescricao, obs, fotos, assinatura, userId } = dados;

    await supabase.from('oleo_trocas').delete().eq('requisicao_id', req.id);
    if (trocas.length) {
        const linhas = trocas.map(t => ({
            requisicao_id: req.id,
            veiculo_id: veiculo.veiculo_id,
            veiculo_caminhao_id: veiculo.veiculo_caminhao_id,
            veiculo_placa: veiculo.placa,
            veiculo_modelo: veiculo.modelo || null,
            motorista_nome: motoristaNome || null,
            mecanico_id: userId,
            sistema: t.sistema,
            oleo: t.oleo,
            litros: t.litros === '' || t.litros == null ? null : Number(t.litros),
            km_troca: t.km_troca === '' || t.km_troca == null ? null : Number(t.km_troca),
            data_troca: t.data_troca,
            observacoes: t.observacoes || null,
        }));
        const { error } = await supabase.from('oleo_trocas').insert(linhas);
        if (error) throw error;
    }

    return updateOleoRequisicao(req.id, {
        status: 'Finalizada',
        veiculo_id: veiculo.veiculo_id,
        veiculo_caminhao_id: veiculo.veiculo_caminhao_id,
        veiculo_placa: veiculo.placa,
        veiculo_modelo: veiculo.modelo || null,
        motorista_id: motoristaId || null,
        motorista_nome: motoristaNome || null,
        mecanico_id: userId,
        pecas_solicitadas: pecas,
        necessita_compra: !!necessitaCompra,
        compra_descricao: necessitaCompra ? (compraDescricao || null) : null,
        obs_mecanico: obs || null,
        fotos_mecanico: fotos || [],
        ...(assinatura ? { assinatura_mecanico: assinatura } : {}),
        problema_encontrado: null,
        finalizada_em: agora(),
        finalizada_por: userId,
    });
}

// ─── Trocas executadas ───────────────────────────────────────────────────────
export async function fetchOleoTrocas({ dataInicio, dataFim } = {}) {
    let q = supabase.from('oleo_trocas').select('*').order('data_troca', { ascending: false });
    if (dataInicio) q = q.gte('data_troca', dataInicio);
    if (dataFim)    q = q.lte('data_troca', dataFim);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
}

export async function fetchOleoTrocasDaRequisicao(requisicaoId) {
    const { data, error } = await supabase.from('oleo_trocas').select('*').eq('requisicao_id', requisicaoId).order('created_at');
    if (error) throw error;
    return data || [];
}

// ─── Planos (programação por veículo + sistema) ──────────────────────────────
export async function fetchOleoPlanos() {
    const { data, error } = await supabase.from('oleo_planos').select('*').eq('ativo', true).order('veiculo_placa', { ascending: true });
    if (error) throw error;
    return data || [];
}

export async function saveOleoPlano(plano) {
    const { id, ...campos } = plano;
    if (id) {
        const { data, error } = await supabase.from('oleo_planos').update({ ...campos, updated_at: agora() }).eq('id', id).select().single();
        if (error) throw error;
        return data;
    }
    const { data, error } = await supabase.from('oleo_planos').insert(campos).select().single();
    if (error) throw error;
    return data;
}

export async function deleteOleoPlano(id) {
    const { error } = await supabase.from('oleo_planos').delete().eq('id', id);
    if (error) throw error;
}

/**
 * Cria de uma vez o plano dos sistemas escolhidos para um veículo, usando os
 * intervalos padrão (editáveis depois). Ignora sistemas que já têm plano.
 */
export async function criarPlanosPadrao({ veiculo, sistemas, dataUltimaTroca, kmUltimaTroca, existentes = [] }) {
    const chave = veiculoKey(veiculo);
    const jaTem = new Set(existentes.filter(p => veiculoKey(p) === chave).map(p => p.sistema));
    const linhas = SISTEMAS_OLEO
        .filter(s => sistemas.includes(s.id) && !jaTem.has(s.id))
        .map(s => ({
            veiculo_id: veiculo.veiculo_id,
            veiculo_caminhao_id: veiculo.veiculo_caminhao_id,
            veiculo_placa: veiculo.placa,
            veiculo_modelo: veiculo.modelo || null,
            sistema: s.id,
            intervalo_km: s.intervaloKm,
            intervalo_dias: s.intervaloDias,
            data_ultima_troca: dataUltimaTroca || null,
            km_ultima_troca: kmUltimaTroca === '' || kmUltimaTroca == null ? null : Number(kmUltimaTroca),
        }));
    if (!linhas.length) return [];
    const { data, error } = await supabase.from('oleo_planos').insert(linhas).select();
    if (error) throw error;
    return data || [];
}

// ─── Leituras de KM por veículo ──────────────────────────────────────────────
// Não há um hodômetro único: reunimos as leituras de KM (com data e origem) que
// já existem em outros módulos. A previsão só usa leituras POSTERIORES à última
// troca — uma leitura antiga não diz nada sobre os km rodados desde o óleo novo.
export async function fetchKmReferencias() {
    const mapa = {};
    const dia = (d) => (d ? String(d).slice(0, 10) : null);
    const reg = (row, km, data, origem) => {
        const n = Number(km);
        const key = veiculoKey(row);
        if (!key || km == null || km === '' || !Number.isFinite(n) || n <= 0) return;
        (mapa[key] = mapa[key] || []).push({ km: n, data: dia(data), origem });
    };
    const buscar = async (tabela, cols) => {
        try {
            const { data, error } = await supabase.from(tabela).select(cols);
            if (error) { console.warn(`[oleo] leituras de KM ignoradas em ${tabela}:`, error.message); return []; }
            return data || [];
        } catch { return []; }
    };
    const [trocas, pneus, os, chk, pp] = await Promise.all([
        buscar('oleo_trocas', 'veiculo_id, veiculo_caminhao_id, km_troca, data_troca'),
        buscar('pneus', 'veiculo_id, veiculo_caminhao_id, km_atual, created_at'),
        buscar('carretas_ordens_servico', 'veiculo_id, veiculo_caminhao_id, km_atual, created_at'),
        buscar('carretas_checklists', 'veiculo_id, veiculo_caminhao_id, odometro, created_at'),
        buscar('carretas_pontos_parada', 'veiculo_id, km_saida, data_saida, km_chegada, data_chegada'),
    ]);
    trocas.forEach(r => reg(r, r.km_troca, r.data_troca, 'Troca de óleo'));
    pneus.forEach(r => reg(r, r.km_atual, r.created_at, 'Pneus'));
    os.forEach(r => reg(r, r.km_atual, r.created_at, 'Ordem de serviço'));
    chk.forEach(r => reg(r, r.odometro, r.created_at, 'Checklist'));
    pp.forEach(r => { reg(r, r.km_saida, r.data_saida, 'Pontos de parada'); reg(r, r.km_chegada, r.data_chegada, 'Pontos de parada'); });
    return mapa;
}

// ─── Previsão da próxima troca (calculada — nada é gravado) ──────────────────
const paraData = (s) => (s ? new Date(`${String(s).slice(0, 10)}T00:00:00`) : null);

export function calcularPrevisao(plano, trocas = [], leituras = [], hoje = new Date()) {
    const chave = veiculoKey(plano);

    // Base = troca mais recente entre a programação inicial e as trocas executadas
    let ult = null;
    if (plano.data_ultima_troca || plano.km_ultima_troca != null) {
        ult = { data: plano.data_ultima_troca || null, km: plano.km_ultima_troca != null ? Number(plano.km_ultima_troca) : null };
    }
    trocas
        .filter(t => veiculoKey(t) === chave && t.sistema === plano.sistema)
        .forEach(t => {
            if (!ult || !ult.data || (t.data_troca && t.data_troca >= ult.data)) {
                ult = { data: t.data_troca, km: t.km_troca != null ? Number(t.km_troca) : null };
            }
        });

    const intervaloKm = plano.intervalo_km ? Number(plano.intervalo_km) : null;
    const intervaloDias = plano.intervalo_dias ? Number(plano.intervalo_dias) : null;

    // KM atual = KM da última troca, ou a maior leitura registrada DEPOIS dela
    let kmAtual = ult?.km ?? null;
    let kmOrigem = kmAtual != null ? 'KM da última troca' : null;
    let kmData = ult?.data ?? null;
    if (ult) {
        leituras.forEach(l => {
            const depois = !ult.data || (l.data && l.data >= ult.data);
            if (depois && (kmAtual == null || l.km > kmAtual)) { kmAtual = l.km; kmOrigem = l.origem; kmData = l.data; }
        });
    }
    // KM muito acima do informado na troca: provável erro de digitação no plano
    const inconsistente = ult?.km != null && kmAtual != null && intervaloKm != null && (kmAtual - ult.km) > intervaloKm * 3;

    const proxKm = ult?.km != null && intervaloKm ? ult.km + intervaloKm : null;
    let proxData = null;
    if (ult?.data && intervaloDias) {
        proxData = paraData(ult.data);
        proxData.setDate(proxData.getDate() + intervaloDias);
    }

    const hoje0 = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
    const kmRestante = proxKm != null && kmAtual != null ? proxKm - kmAtual : null;
    const diasRestantes = proxData ? Math.round((proxData - hoje0) / 86400000) : null;

    let status = 'ok';
    if (proxKm == null && proxData == null) status = 'sem_base';
    else if ((kmRestante != null && kmRestante <= 0) || (diasRestantes != null && diasRestantes <= 0)) status = 'vencido';
    else if (
        (kmRestante != null && kmRestante <= Number(plano.alerta_km ?? 1000)) ||
        (diasRestantes != null && diasRestantes <= Number(plano.alerta_dias ?? 15))
    ) status = 'atencao';

    // % da vida útil do óleo consumida (o que estiver mais adiantado)
    const pcts = [];
    if (ult?.km != null && intervaloKm && kmAtual != null) pcts.push((kmAtual - ult.km) / intervaloKm);
    if (ult?.data && intervaloDias) pcts.push((hoje0 - paraData(ult.data)) / 86400000 / intervaloDias);
    const pct = pcts.length ? Math.max(0, Math.max(...pcts)) : null;

    return { ult, proxKm, proxData, kmRestante, diasRestantes, status, pct, kmAtual, kmOrigem, kmData, inconsistente };
}

const ORDEM_STATUS = { vencido: 0, atencao: 1, ok: 2, sem_base: 3 };

// Chave que identifica "este alerta neste estado" (usada para marcar como lido)
export const chaveAlerta = (plano, previsao) =>
    `${plano.id}|${previsao.status}|${previsao.ult?.data || ''}|${previsao.ult?.km ?? ''}`;

export const alertaAtivo = (a) => (a.previsao.status === 'vencido' || a.previsao.status === 'atencao') && !a.lido;

// Lista de planos com a previsão calculada, do mais urgente para o menos
export function montarAlertas(planos, trocas, leituras = {}, lidos = new Set()) {
    return planos
        .map(plano => {
            const previsao = calcularPrevisao(plano, trocas, leituras[veiculoKey(plano)] || []);
            const chave = chaveAlerta(plano, previsao);
            return { plano, previsao, chave, lido: lidos.has(chave) };
        })
        .sort((a, b) => ORDEM_STATUS[a.previsao.status] - ORDEM_STATUS[b.previsao.status]
            || (a.previsao.kmRestante ?? 1e12) - (b.previsao.kmRestante ?? 1e12));
}

// Texto curto do que falta (ou de quanto passou) para a próxima troca
export function textoRestante(prev) {
    const partes = [];
    if (prev.kmRestante != null) {
        const n = Math.round(Math.abs(prev.kmRestante)).toLocaleString('pt-BR');
        partes.push(prev.kmRestante >= 0 ? `faltam ${n} km` : `passou ${n} km`);
    }
    if (prev.diasRestantes != null) {
        partes.push(prev.diasRestantes >= 0 ? `${prev.diasRestantes} d` : `venceu há ${Math.abs(prev.diasRestantes)} d`);
    }
    return partes.join(' · ') || '—';
}

// ─── Alertas lidos (por usuário) ─────────────────────────────────────────────
export async function fetchAlertasLidos(userId) {
    if (!userId) return new Set();
    try {
        const { data, error } = await supabase.from('oleo_alertas_lidos').select('chave').eq('user_id', userId);
        if (error) return new Set();
        return new Set((data || []).map(r => r.chave));
    } catch { return new Set(); }
}

export async function marcarAlertasLidos(userId, chaves) {
    if (!userId || !chaves.length) return;
    const { error } = await supabase.from('oleo_alertas_lidos').upsert(chaves.map(chave => ({ user_id: userId, chave })), { onConflict: 'user_id,chave' });
    if (error) throw error;
}

export async function reativarAlertas(userId, chaves) {
    if (!userId || !chaves.length) return;
    const { error } = await supabase.from('oleo_alertas_lidos').delete().eq('user_id', userId).in('chave', chaves);
    if (error) throw error;
}

// Resumo leve (badge do menu lateral e tela do mecânico). Conta só os NÃO lidos.
export async function fetchResumoAlertasOleo(userId) {
    const [planos, trocas, leituras, lidos] = await Promise.all([
        fetchOleoPlanos(), fetchOleoTrocas().catch(() => []), fetchKmReferencias(), fetchAlertasLidos(userId),
    ]);
    const alertas = montarAlertas(planos, trocas, leituras, lidos);
    return {
        alertas,
        vencidos: alertas.filter(a => a.previsao.status === 'vencido' && !a.lido).length,
        atencao:  alertas.filter(a => a.previsao.status === 'atencao' && !a.lido).length,
    };
}

export const fmtKm = (n) => (n == null ? '—' : `${Math.round(Number(n)).toLocaleString('pt-BR')} km`);
export const fmtData = (d) => {
    if (!d) return '—';
    const dt = d instanceof Date ? d : paraData(d);
    return dt.toLocaleDateString('pt-BR');
};

// ─── Marcas e unidades de medida (gerenciadas pelo admin) ────────────────────
export const UNIDADES_PADRAO = [
    { id: 'pad-L', sigla: 'L', nome: 'Litros' }, { id: 'pad-un', sigla: 'un', nome: 'Unidade' },
    { id: 'pad-ml', sigla: 'ml', nome: 'Mililitros' }, { id: 'pad-kg', sigla: 'kg', nome: 'Quilos' },
];

/** Sem a migration 20261129b as listas vêm vazias/padrão — o catálogo continua funcionando. */
export async function fetchOleoMarcas() {
    const { data, error } = await supabase.from('oleo_marcas').select('*').order('nome', { ascending: true });
    if (error) throw error;
    return data || [];
}
export async function fetchOleoUnidades() {
    const { data, error } = await supabase.from('oleo_unidades').select('*').order('sigla', { ascending: true });
    if (error) throw error;
    return data || [];
}

/** Cria ou renomeia; ao renomear, atualiza também os itens do catálogo que usam o nome antigo. */
export async function saveOleoMarca({ id, nome }, nomeAntigo) {
    const n = String(nome || '').trim();
    if (!n) throw new Error('Informe o nome da marca');
    if (id) {
        const { error } = await supabase.from('oleo_marcas').update({ nome: n }).eq('id', id);
        if (error) throw error;
        if (nomeAntigo && nomeAntigo !== n) await supabase.from('oleo_catalogo').update({ marca: n }).eq('marca', nomeAntigo);
        return;
    }
    const { error } = await supabase.from('oleo_marcas').insert({ nome: n });
    if (error) throw error;
}
/** Retorna quantos itens do catálogo usam a marca (para avisar antes de excluir). */
export async function contarUsoMarca(nome) {
    const { count } = await supabase.from('oleo_catalogo').select('id', { count: 'exact', head: true }).eq('marca', nome);
    return count || 0;
}
export async function deleteOleoMarca({ id, nome }) {
    await supabase.from('oleo_catalogo').update({ marca: null }).eq('marca', nome);
    const { error } = await supabase.from('oleo_marcas').delete().eq('id', id);
    if (error) throw error;
}

export async function saveOleoUnidade({ id, sigla, nome }, siglaAntiga) {
    const s = String(sigla || '').trim();
    if (!s) throw new Error('Informe a sigla da unidade (ex.: L, un, galão)');
    const payload = { sigla: s, nome: (nome || '').trim() || null };
    if (id) {
        const { error } = await supabase.from('oleo_unidades').update(payload).eq('id', id);
        if (error) throw error;
        if (siglaAntiga && siglaAntiga !== s) await supabase.from('oleo_catalogo').update({ unidade: s }).eq('unidade', siglaAntiga);
        return;
    }
    const { error } = await supabase.from('oleo_unidades').insert(payload);
    if (error) throw error;
}
export async function contarUsoUnidade(sigla) {
    const { count } = await supabase.from('oleo_catalogo').select('id', { count: 'exact', head: true }).eq('unidade', sigla);
    return count || 0;
}
/** Não exclui unidade em uso (o item ficaria sem unidade). */
export async function deleteOleoUnidade({ id, sigla }) {
    if (await contarUsoUnidade(sigla) > 0) throw new Error(`A unidade "${sigla}" está em uso no catálogo. Troque a unidade desses itens antes de excluir.`);
    const { error } = await supabase.from('oleo_unidades').delete().eq('id', id);
    if (error) throw error;
}

// ─── Sistemas de óleo/graxa (gerenciados pelo admin) ─────────────────────────
const sistemaDoBanco = r => ({
    id: r.id, label: r.label, icon: r.icon || 'Circle', cor: r.cor || '#475569', bg: r.bg || '#F1F5F9',
    intervaloKm: Number(r.intervalo_km ?? 10000), intervaloDias: Number(r.intervalo_dias ?? 180), ordem: r.ordem ?? 0,
});

/** Sem a migration 20261201 devolve os 4 sistemas padrão — o módulo continua funcionando. */
export async function fetchOleoSistemas() {
    const { data, error } = await supabase.from('oleo_sistemas').select('*').order('ordem', { ascending: true }).order('created_at', { ascending: true });
    if (error) throw error;
    return (data || []).map(sistemaDoBanco);
}

/** Carrega os sistemas, atualiza o registro compartilhado e re-renderiza quem usa quando o admin altera. */
export function useSistemasOleo() {
    const [sistemas, setSistemas] = useState(() => SISTEMAS_OLEO.map(s => ({ ...s })));
    const load = useCallback(async () => {
        try {
            const lista = await fetchOleoSistemas();
            setSistemasOleo(lista);
            setSistemas(lista.length ? lista : SISTEMAS_OLEO_PADRAO.map(s => ({ ...s })));
        } catch { /* tabela ainda não existe: mantém o padrão */ }
    }, []);
    useEffect(() => {
        load();
        const unsub = subscribeTabela('oleo_sistemas', load);
        return () => unsub && unsub();
    }, [load]);
    return { sistemas, reloadSistemas: load };
}

const slugSistema = nome => String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

/** Cria ou edita. Na edição o identificador (id) não muda — trocas e planos antigos continuam ligados. */
export async function saveOleoSistema({ id, label, intervaloKm, intervaloDias }, existentes = []) {
    const nome = String(label || '').trim();
    if (!nome) throw new Error('Informe o nome do sistema (ex.: Graxa)');
    const km = Number(String(intervaloKm ?? '').replace(',', '.')), dias = Number(String(intervaloDias ?? '').replace(',', '.'));
    if (!Number.isFinite(km) || km < 0 || !Number.isFinite(dias) || dias < 0) throw new Error('Intervalos de KM e dias devem ser números maiores ou iguais a zero');
    if (existentes.some(s => s.id !== id && s.label.trim().toLowerCase() === nome.toLowerCase())) throw new Error('Já existe um sistema com esse nome.');
    if (id) {
        const { error } = await supabase.from('oleo_sistemas').update({ label: nome, intervalo_km: Math.round(km), intervalo_dias: Math.round(dias) }).eq('id', id);
        if (error) throw error;
        return;
    }
    let novoId = slugSistema(nome) || `sistema-${Date.now()}`;
    if (novoId === 'todos' || existentes.some(s => s.id === novoId)) novoId = `${novoId}-${Date.now().toString(36)}`;
    const [cor, bg] = CORES_SISTEMA_NOVO[existentes.length % CORES_SISTEMA_NOVO.length];
    const ordem = existentes.reduce((m, s) => Math.max(m, Number(s.ordem) || 0), 0) + 1;
    const { error } = await supabase.from('oleo_sistemas').insert({ id: novoId, label: nome, icon: 'Droplet', cor, bg, intervalo_km: Math.round(km), intervalo_dias: Math.round(dias), ordem });
    if (error) throw error;
}

/** Quantos registros usam o sistema (catálogo, planos, trocas e requisições). */
export async function contarUsoSistema(id) {
    const head = { count: 'exact', head: true };
    const [c, p, t, r] = await Promise.all([
        supabase.from('oleo_catalogo').select('id', head).eq('sistema', id),
        supabase.from('oleo_planos').select('id', head).eq('sistema', id),
        supabase.from('oleo_trocas').select('id', head).eq('sistema', id),
        supabase.from('oleo_requisicoes').select('id', head).contains('sistemas', [id]),
    ]);
    return { catalogo: c.count || 0, planos: p.count || 0, trocas: t.count || 0, requisicoes: r.count || 0 };
}

/** Não exclui sistema em uso — apagaria o histórico de trocas e planos. */
export async function deleteOleoSistema({ id, label }) {
    const u = await contarUsoSistema(id);
    const partes = [u.catalogo && `${u.catalogo} item(ns) do catálogo`, u.planos && `${u.planos} plano(s)`, u.trocas && `${u.trocas} troca(s) registrada(s)`, u.requisicoes && `${u.requisicoes} requisição(ões)`].filter(Boolean);
    if (partes.length) throw new Error(`O sistema "${label}" está em uso (${partes.join(', ')}). Para não perder histórico, ele só pode ser excluído quando nada o usa — você pode renomeá-lo.`);
    const { error } = await supabase.from('oleo_sistemas').delete().eq('id', id);
    if (error) throw error;
}
