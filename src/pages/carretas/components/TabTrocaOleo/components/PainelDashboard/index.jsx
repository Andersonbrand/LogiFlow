import React, { useMemo, useState } from 'react';

import { AppIcon as Icon } from 'components';
import { fmtKm, fmtData, textoRestante } from 'services/oleoService';
import { SISTEMAS_OLEO, SISTEMA_POR_ID, ALERTA_CORES, labelSistema, numeroRequisicao } from 'config/oleoConfig';

const mesAtual = () => { const h = new Date(); return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}`; };
const nf = (n, d = 0) => Number(n || 0).toLocaleString('pt-BR', { maximumFractionDigits: d });

function Barras({ itens, cor = '#D97706', sufixo = '' }) {
    const max = Math.max(1, ...itens.map(i => i.valor));
    if (!itens.length) return <p className="text-xs py-3" style={{ color: 'var(--color-muted-foreground)' }}>Sem dados no período.</p>;
    return (
        <div className="flex flex-col gap-2">
            {itens.map(i => (
                <div key={i.rotulo}>
                    <div className="flex justify-between text-xs mb-0.5">
                        <span className="font-medium truncate pr-2" style={{ color: 'var(--color-text-primary)' }}>{i.rotulo}</span>
                        <span className="font-data" style={{ color: 'var(--color-muted-foreground)' }}>{nf(i.valor, 1)}{sufixo}</span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: '#F1F5F9' }}>
                        <div className="h-full rounded-full" style={{ width: `${(i.valor / max) * 100}%`, backgroundColor: i.cor || cor }} />
                    </div>
                </div>
            ))}
        </div>
    );
}

const Cartao = ({ titulo, icone, children }) => (
    <div className="bg-white rounded-xl border p-4" style={{ borderColor: 'var(--color-border)' }}>
        <h3 className="font-heading font-bold text-sm mb-3 flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
            <Icon name={icone} size={15} color="var(--color-primary)" /> {titulo}
        </h3>
        {children}
    </div>
);

// ─── Painel gerencial de acompanhamento das trocas ───────────────────────────
export default function PainelDashboard({ trocas, requisicoes, alertas }) {
    const [mes, setMes] = useState(mesAtual());

    const doMes = useMemo(() => trocas.filter(t => (t.data_troca || '').startsWith(mes)), [trocas, mes]);
    const litros = doMes.reduce((s, t) => s + Number(t.litros || 0), 0);
    const vencidos = alertas.filter(a => a.previsao.status === 'vencido').length;
    const atencao = alertas.filter(a => a.previsao.status === 'atencao').length;

    const porSistema = SISTEMAS_OLEO.map(s => ({ rotulo: s.label, cor: s.cor, valor: doMes.filter(t => t.sistema === s.id).length }));

    const porOleo = useMemo(() => {
        const m = {};
        doMes.forEach(t => { m[t.oleo] = (m[t.oleo] || 0) + Number(t.litros || 0); });
        return Object.entries(m).map(([rotulo, valor]) => ({ rotulo, valor })).sort((a, b) => b.valor - a.valor).slice(0, 6);
    }, [doMes]);

    const porVeiculo = useMemo(() => {
        const m = {};
        doMes.forEach(t => { m[t.veiculo_placa || '—'] = (m[t.veiculo_placa || '—'] || 0) + 1; });
        return Object.entries(m).map(([rotulo, valor]) => ({ rotulo, valor })).sort((a, b) => b.valor - a.valor).slice(0, 6);
    }, [doMes]);

    const proximos = alertas.filter(a => a.previsao.status !== 'ok' && a.previsao.status !== 'sem_base').slice(0, 8);
    const pedemCompra = requisicoes.filter(r => r.necessita_compra || (r.pecas_solicitadas || []).some(p => (p.status || 'Pendente') === 'Pendente'));

    const KPIS = [
        { l: 'Trocas no mês',      v: doMes.length,   c: '#D97706', bg: '#FEF3C7', i: 'Droplets' },
        { l: 'Litros usados',      v: nf(litros, 1),  c: '#1D4ED8', bg: '#DBEAFE', i: 'Beaker' },
        { l: 'Trocas vencidas',    v: vencidos,       c: '#DC2626', bg: '#FEE2E2', i: 'AlertTriangle' },
        { l: 'Em atenção',         v: atencao,        c: '#B45309', bg: '#FEF9C3', i: 'Clock' },
    ];

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
                <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Acompanhamento das trocas executadas pela oficina.</p>
                <input type="month" value={mes} onChange={e => setMes(e.target.value)} className="px-3 py-2 rounded-lg border text-sm outline-none" style={{ borderColor: 'var(--color-border)' }} />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {KPIS.map(k => (
                    <div key={k.l} className="rounded-xl p-4 border" style={{ backgroundColor: k.bg, borderColor: 'transparent' }}>
                        <div className="flex items-center gap-1.5 mb-1"><Icon name={k.i} size={14} color={k.c} /><p className="text-xs font-semibold uppercase tracking-wide" style={{ color: k.c }}>{k.l}</p></div>
                        <p className="text-2xl font-black" style={{ color: k.c }}>{k.v}</p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Cartao titulo="Trocas por sistema" icone="Layers"><Barras itens={porSistema} /></Cartao>
                <Cartao titulo="Óleos mais usados (litros)" icone="Droplets"><Barras itens={porOleo} cor="#2563EB" sufixo=" L" /></Cartao>
                <Cartao titulo="Veículos com mais trocas" icone="Truck"><Barras itens={porVeiculo} cor="#7C3AED" /></Cartao>

                <Cartao titulo="Próximos vencimentos" icone="CalendarClock">
                    {proximos.length === 0 ? <p className="text-xs py-3" style={{ color: 'var(--color-muted-foreground)' }}>Nenhum vencimento próximo. 👍</p> : (
                        <div className="flex flex-col gap-1.5">
                            {proximos.map(({ plano, previsao }) => {
                                const cfg = ALERTA_CORES[previsao.status];
                                return (
                                    <div key={plano.id} className="flex items-center gap-2 text-xs px-2.5 py-2 rounded-lg" style={{ backgroundColor: cfg.bg }}>
                                        <span className="font-data font-bold">{plano.veiculo_placa}</span>
                                        <span className="flex-1" style={{ color: cfg.text }}>{labelSistema(plano.sistema)}</span>
                                        <span className="font-semibold" style={{ color: cfg.text }}>
                                            {textoRestante(previsao)}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </Cartao>
            </div>

            <Cartao titulo="Pedidos de compra / peças em aberto" icone="ShoppingCart">
                {pedemCompra.length === 0 ? <p className="text-xs py-3" style={{ color: 'var(--color-muted-foreground)' }}>Nada pendente neste mês.</p> : (
                    <div className="flex flex-col gap-2">
                        {pedemCompra.map(r => (
                            <div key={r.id} className="text-xs px-3 py-2 rounded-lg border" style={{ borderColor: '#FED7AA', backgroundColor: '#FFF7ED' }}>
                                <b className="font-data">{numeroRequisicao(r.numero)} · {r.veiculo_placa}</b>
                                {r.necessita_compra && <span> — {r.compra_descricao || 'necessidade de compra informada'}</span>}
                                {(r.pecas_solicitadas || []).filter(p => (p.status || 'Pendente') === 'Pendente').map(p => <div key={p.id} style={{ color: '#9A3412' }}>• {p.item} (x{p.quantidade}) — aguardando aprovação</div>)}
                            </div>
                        ))}
                    </div>
                )}
            </Cartao>
        </div>
    );
}
