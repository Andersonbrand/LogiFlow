import { supabase } from 'services/supabaseClient';
import { chaveEmpresa } from 'utils/empresasDre';

// ─── Regra de frete das entregas em GBI ─────────────────────────────────────
// Frete calculado POR ITEM: 5% sobre cimento, 3% sobre os demais itens;
// o frete do pedido é a soma dos itens.
export const FRETE_GBI = { Cimento: 0.05, Outros: 0.03 };
export const CATEGORIAS_GBI = [
    { value: 'Cimento', label: 'Cimento (5%)' },
    { value: 'Outros',  label: 'Demais itens (3%)' },
];
export const STATUS_GBI = ['Pendente', 'Parcial', 'Entregue', 'Cancelado'];
export const STATUS_GBI_CORES = {
    Pendente:  { bg: '#FEF3C7', text: '#B45309' },
    Parcial:   { bg: '#FFEDD5', text: '#C2410C' },
    Entregue:  { bg: '#D1FAE5', text: '#065F46' },
    Cancelado: { bg: '#F3F4F6', text: '#6B7280' },
};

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

export async function fetchEntregasGbi({ dataInicio, dataFim } = {}) {
    let q = supabase.from('entregas_gbi').select('*').order('data_entrega', { ascending: false }).order('created_at', { ascending: false });
    if (dataInicio) q = q.gte('data_entrega', dataInicio);
    if (dataFim) q = q.lte('data_entrega', dataFim);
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
