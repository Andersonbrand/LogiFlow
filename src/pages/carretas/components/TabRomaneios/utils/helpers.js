// ─── Helpers ──────────────────────────────────────────────────────────────────
export const BRL = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const FMT_DATE = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—';

/** Empresas responsáveis de um romaneio: lista `empresas`, ou a antiga `empresa` única, ou as dos pedidos. */
export const empresasDoRomaneio = r => {
    const base = Array.isArray(r?.empresas) && r.empresas.length ? r.empresas : (r?.empresa ? String(r.empresa).split(',').map(x => x.trim()).filter(Boolean) : []);
    const dosPedidos = (r?.pedidos || []).map(p => p.empresa).filter(Boolean);
    return [...new Set([...base, ...dosPedidos])];
};

/**
 * Frete de um romaneio atribuído a UMA empresa.
 * Modo "percentual por pedido": soma o frete calculado dos pedidos daquela empresa.
 * Outros modos (valor/percentual fixo, tabela por cidade): rateia o frete do romaneio
 * pelo valor dos pedidos de cada empresa.
 */
export const freteDaEmpresa = (r, empresa) => {
    const peds = r?.pedidos || [];
    const meus = peds.filter(p => (p.empresa || '') === empresa);
    if (!peds.length) return (r?.empresa || '') === empresa ? Number(r.valor_frete || 0) : 0;
    const modo = r.tipo_calculo_frete || 'percentual_pedido';
    if (modo === 'percentual_pedido') return meus.reduce((s, p) => s + Number(p.frete_calculado || 0), 0);
    const totalValor = peds.reduce((s, p) => s + Number(p.valor_pedido || 0), 0);
    const meuValor = meus.reduce((s, p) => s + Number(p.valor_pedido || 0), 0);
    return totalValor > 0 ? Number(r.valor_frete || 0) * (meuValor / totalValor) : 0;
};
