import { supabase, subscribeTabela } from 'services/supabaseClient';
import { useState, useEffect, useCallback } from 'react';
import { chaveEmpresa } from 'utils/empresasDre';
import { fetchFreteGbiConfig, limparCacheSettings, FRETE_GBI_DEFAULT } from 'services/settingsService';

// ─── Regra de frete das entregas em Guanambi (GBI) ──────────────────────────
// Frete calculado POR ITEM: % sobre cimento e % sobre os demais itens (padrão 5% e 3%,
// editáveis pelo admin em Configurações); o frete do pedido é a soma dos itens.
// Os percentuais ficam num objeto compartilhado, atualizado por usePercentuaisGbi().
export const FRETE_GBI = { Cimento: FRETE_GBI_DEFAULT.cimento / 100, Outros: FRETE_GBI_DEFAULT.outros / 100 };

/** Atualiza os percentuais (em %, ex.: 5 e 3) usados por calcularFreteGbi. */
export function setPercentuaisGbi({ cimento, outros }) {
    FRETE_GBI.Cimento = Number(cimento) / 100;
    FRETE_GBI.Outros = Number(outros) / 100;
}
const fmtPct = f => `${Number((f * 100).toFixed(2)).toLocaleString('pt-BR')}%`;
/** Rótulo do percentual atual: 'Cimento' → '5%', demais → '3%'. */
export const rotuloPctGbi = cat => fmtPct(cat === 'Cimento' ? FRETE_GBI.Cimento : FRETE_GBI.Outros);
/** Opções do select de categoria, com o percentual vigente. */
export const categoriasGbi = () => [
    { value: 'Cimento', label: `Cimento (${rotuloPctGbi('Cimento')})` },
    { value: 'Outros',  label: `Demais itens (${rotuloPctGbi('Outros')})` },
];

/** Carrega os percentuais configurados e re-renderiza quem usa quando o admin altera. */
export function usePercentuaisGbi() {
    const [pct, setPct] = useState({ cimento: FRETE_GBI.Cimento * 100, outros: FRETE_GBI.Outros * 100 });
    const load = useCallback(async () => {
        try {
            const cfg = await fetchFreteGbiConfig();
            setPercentuaisGbi(cfg);
            setPct(cfg);
        } catch { /* mantém os valores atuais (padrão 5% / 3%) */ }
    }, []);
    useEffect(() => {
        load();
        const unsub = subscribeTabela('app_settings', () => { limparCacheSettings(); load(); });
        return () => unsub && unsub();
    }, [load]);
    return pct;
}

<<<<<<< HEAD
// ─── Opções editáveis (tabela gbi_opcoes): Status, Cidade/bairro e Forma de pagamento ───
export const STATUS_SISTEMA_GBI = ['Pendente', 'Parcial', 'Entregue', 'Cancelado']; // têm regra própria: não renomeia/exclui
export const FORMAS_PAGAMENTO_GBI_PADRAO = ['Nota assinada', 'Receber no local à vista', 'Receber no local a prazo - Cheque', 'Boleto', 'Transferência (Pix)', 'Depósito em dinheiro'];

// STATUS_GBI é atualizado NO LUGAR por setStatusGbi(), então quem importa sempre vê a lista vigente.
export const STATUS_GBI = [...STATUS_SISTEMA_GBI];
const CORES_BASE = {
=======
export const STATUS_GBI = ['Pendente', 'Parcial', 'Entregue', 'Cancelado'];
export const STATUS_GBI_CORES = {
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31
    Pendente:  { bg: '#FEF3C7', text: '#B45309' },
    Parcial:   { bg: '#FFEDD5', text: '#C2410C' },
    Entregue:  { bg: '#D1FAE5', text: '#065F46' },
    Cancelado: { bg: '#F3F4F6', text: '#6B7280' },
};
<<<<<<< HEAD
const COR_STATUS_PERSONALIZADO = { bg: '#E0E7FF', text: '#3730A3' };
// Status criado pelo usuário não tem cor própria: usa o azul-índigo neutro
export const STATUS_GBI_CORES = new Proxy(CORES_BASE, { get: (t, k) => t[k] ?? (typeof k === 'string' ? COR_STATUS_PERSONALIZADO : undefined) });

export function setStatusGbi(lista) {
    const nomes = (lista || []).filter(Boolean);
    const final = STATUS_SISTEMA_GBI.every(n => nomes.includes(n)) ? nomes : [...STATUS_SISTEMA_GBI, ...nomes.filter(n => !STATUS_SISTEMA_GBI.includes(n))];
    STATUS_GBI.splice(0, STATUS_GBI.length, ...final);
}

const COLUNA_OPCAO = { status: 'status', cidade: 'cidade', forma_pagamento: 'forma_pagamento' };

export async function fetchOpcoesGbi() {
    const { data, error } = await supabase.from('gbi_opcoes').select('*').order('ordem', { ascending: true }).order('valor', { ascending: true });
    if (error) throw error;
    return data || [];
}

/** Cria ou edita uma opção. Ao renomear, atualiza também os pedidos que usavam o nome antigo. */
export async function saveOpcaoGbi({ id, tipo, valor }, existentes = []) {
    const nome = String(valor || '').trim();
    if (!nome) throw new Error('Informe o nome');
    if (existentes.some(o => o.tipo === tipo && o.id !== id && o.valor.trim().toLowerCase() === nome.toLowerCase())) throw new Error('Já existe um item com esse nome.');
    if (id) {
        const antigo = existentes.find(o => o.id === id);
        if (antigo && antigo.valor === nome) return;
        if (tipo === 'status' && (antigo?.sistema || STATUS_SISTEMA_GBI.includes(antigo?.valor))) throw new Error(`"${antigo.valor}" é um status do sistema (tem regra própria) e não pode ser renomeado.`);
        const { error } = await supabase.from('gbi_opcoes').update({ valor: nome }).eq('id', id);
        if (error) throw error;
        if (antigo) await supabase.from('entregas_gbi').update({ [COLUNA_OPCAO[tipo]]: nome }).eq(COLUNA_OPCAO[tipo], antigo.valor);
        return;
    }
    const ordem = existentes.filter(o => o.tipo === tipo).reduce((m, o) => Math.max(m, Number(o.ordem) || 0), 0) + 1;
    const { error } = await supabase.from('gbi_opcoes').insert({ tipo, valor: nome, ordem, sistema: false });
    if (error) throw error;
}

/** Status do sistema não se exclui; status em uso também não (os pedidos ficariam sem status válido). */
export async function deleteOpcaoGbi(op) {
    if (op.tipo === 'status') {
        if (op.sistema || STATUS_SISTEMA_GBI.includes(op.valor)) throw new Error(`"${op.valor}" é um status do sistema (tem regra própria) e não pode ser excluído.`);
        const { count } = await supabase.from('entregas_gbi').select('id', { count: 'exact', head: true }).eq('status', op.valor);
        if (count) throw new Error(`Há ${count} pedido(s) com o status "${op.valor}". Mude o status deles antes de excluir.`);
    }
    const { error } = await supabase.from('gbi_opcoes').delete().eq('id', op.id);
    if (error) throw error;
}

/** { status, cidades, formas, opcoes, reload } — carrega do banco, atualiza o registro STATUS_GBI e re-renderiza. */
export function useOpcoesGbi() {
    const [opcoes, setOpcoes] = useState([]);
    const [, forca] = useState(0);
    const load = useCallback(async () => {
        try {
            const lista = await fetchOpcoesGbi();
            if (lista.some(o => o.tipo === 'status')) setStatusGbi(lista.filter(o => o.tipo === 'status').map(o => o.valor));
            setOpcoes(lista); forca(n => n + 1);
        } catch { /* tabela ainda não existe (migration 20261207): mantém os padrões */ }
    }, []);
    useEffect(() => {
        load();
        const unsub = subscribeTabela('gbi_opcoes', load);
        return () => unsub && unsub();
    }, [load]);
    const por = t => opcoes.filter(o => o.tipo === t).map(o => o.valor);
    return {
        opcoes, reload: load,
        status: STATUS_GBI,
        cidades: opcoes.some(o => o.tipo === 'cidade') ? por('cidade') : ['Guanambi'],
        formas: opcoes.some(o => o.tipo === 'forma_pagamento') ? por('forma_pagamento') : FORMAS_PAGAMENTO_GBI_PADRAO,
    };
}
=======
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31

/** Sugere a categoria pela descrição do item (e, se houver, pela categoria do material no catálogo). */
export const detectarCategoriaGbi = (desc, categoriaMaterial) => (/cimento/i.test(`${desc || ''} ${categoriaMaterial || ''}`) ? 'Cimento' : 'Outros');

/** Unidades aceitas nos itens (mesma lista dos romaneios). */
export const UNIDADES_GBI = ['sc', 'ton', 'kg', 'un', 'cx', 'm³', 'pallet', 'br', 'mt'];

/** Calcula frete de cada item e totais do pedido. */
export function calcularFreteGbi(itens = []) {
    const lista = itens.map(it => {
        const valor = Number(it.valor) || 0;
        const percentual = FRETE_GBI[it.categoria] ?? FRETE_GBI.Outros;
        return { ...it, valor, percentual, frete: Math.round(valor * percentual * 100) / 100 };
    });
    return {
        itens: lista,
        valorTotal: lista.reduce((s, i) => s + i.valor, 0),
        freteTotal: lista.reduce((s, i) => s + i.frete, 0),
        freteCimento: lista.filter(i => i.categoria === 'Cimento').reduce((s, i) => s + i.frete, 0),
        freteOutros: lista.filter(i => i.categoria !== 'Cimento').reduce((s, i) => s + i.frete, 0),
    };
}

/** campo: coluna de data usada no filtro — 'data_entrega' (padrão) ou 'data_pedido'. */
export async function fetchEntregasGbi({ dataInicio, dataFim, campo = 'data_entrega' } = {}) {
    const col = campo === 'data_pedido' ? 'data_pedido' : 'data_entrega';
    let q = supabase.from('entregas_gbi').select('*').order(col, { ascending: false }).order('created_at', { ascending: false });
    if (dataInicio) q = q.gte(col, dataInicio);
    if (dataFim) q = q.lte(col, dataFim);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
}
export async function createEntregaGbi(payload) {
    const { data, error } = await supabase.from('entregas_gbi').insert(payload).select().single();
    if (error) throw error;
    return data;
}
export async function updateEntregaGbi(id, payload) {
    const { error } = await supabase.from('entregas_gbi').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
}
export async function deleteEntregaGbi(id) {
    const { error } = await supabase.from('entregas_gbi').delete().eq('id', id);
    if (error) throw error;
}
export async function setStatusEntregaGbi(id, status) {
    // Entregue "limpa" o alerta; qualquer outro status mantém o que o operador definiu na baixa
    return updateEntregaGbi(id, status === 'Entregue' ? { status, alerta: false, baixa_em: new Date().toISOString() } : { status });
}

/**
 * Baixa de uma entrega (operador/admin).
 * resultado: 'entregue' | 'parcial' (faltou material) | 'pendente' (não entregou).
 * Pendente/parcial exigem observação; o alerta especial só liga se o operador pedir.
 */
export async function darBaixaEntregaGbi(id, { resultado, obs, itensFaltantes = [], alerta = false, userId = null, userNome = null }) {
    const status = resultado === 'entregue' ? 'Entregue' : resultado === 'parcial' ? 'Parcial' : 'Pendente';
    return updateEntregaGbi(id, {
        status,
        baixa_em: new Date().toISOString(),
        baixa_por: userId,
        baixa_por_nome: userNome,
        baixa_obs: (obs || '').trim() || null,
        alerta: resultado === 'entregue' ? false : !!alerta,
        itens_faltantes: resultado === 'parcial' ? itensFaltantes : [],
    });
}

/** Revoga a baixa: volta o pedido para Pendente e limpa os dados da baixa (alerta, faltantes, observação, responsável). */
export async function revogarBaixaEntregaGbi(id) {
    return updateEntregaGbi(id, { status: 'Pendente', baixa_em: null, baixa_por: null, baixa_por_nome: null, baixa_obs: null, alerta: false, itens_faltantes: [] });
}

/** Chave de agrupamento de empresa (mesma regra da DRE: acento/maiúscula/espaço e "Confiance" = "Confiance Industria"). */
export const chaveEmpresaGbi = (n) => (String(n || '').trim() ? chaveEmpresa(n) : '');

/** Resumo por empresa: pedidos, valor, frete (cimento / demais / total) e pendências. Ignora cancelados. */
export function resumoPorEmpresaGbi(entregas = []) {
    const m = new Map();
    entregas.filter(e => e.status !== 'Cancelado').forEach(e => {
        const k = chaveEmpresaGbi(e.empresa) || '__sem__';
        const c = calcularFreteGbi(e.itens);
        const a = m.get(k) || { nome: (e.empresa || '').trim() || 'Sem empresa', pedidos: 0, entregues: 0, pendentes: 0, alertas: 0, valor: 0, freteCimento: 0, freteOutros: 0, frete: 0 };
        a.pedidos += 1; a.valor += c.valorTotal; a.freteCimento += c.freteCimento; a.freteOutros += c.freteOutros; a.frete += c.freteTotal;
        if (e.status === 'Entregue') a.entregues += 1; else a.pendentes += 1;
        if (e.alerta) a.alertas += 1;
        m.set(k, a);
    });
    return [...m.values()].sort((a, b) => b.frete - a.frete);
}
