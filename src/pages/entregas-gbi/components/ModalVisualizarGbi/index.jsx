import React from 'react';
import { ModalOverlay, ModalHeader, AppIcon as Icon, PrettySelect } from 'components';
import { calcularFreteGbi, STATUS_GBI, STATUS_GBI_CORES } from 'services/entregasGbiService';

const BRL = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const FMT = d => (d ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('pt-BR') : '—');

/** Visualização de um registro de entrega (1 ou vários pedidos no mesmo lançamento). */
export default function ModalVisualizarGbi({ rows = [], onClose, onEditar, onBaixa, onStatus }) {
    if (!rows.length) return null;
    const base = rows[0];
    const validas = rows.filter(r => r.status !== 'Cancelado');
    const tot = validas.reduce((a, r) => { const c = calcularFreteGbi(r.itens); return { v: a.v + c.valorTotal, f: a.f + c.freteTotal }; }, { v: 0, f: 0 });
    const empresas = [...new Set(rows.map(r => r.empresa).filter(Boolean))];

    return (
        <ModalOverlay xwide onClose={onClose}>
            <ModalHeader title={rows.length > 1 ? `Entrega — ${rows.length} pedidos` : `Pedido ${base.numero_pedido}`} icon="Package" onClose={onClose} />
            <div className="p-5 space-y-4 overflow-y-auto flex-1">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="rounded-xl border p-3" style={{ borderColor: 'var(--color-border)' }}>
                        <span className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>Data da entrega</span>
                        <p className="font-semibold">{FMT(base.data_entrega)}</p>
                    </div>
                    <div className="rounded-xl border p-3" style={{ borderColor: 'var(--color-border)' }}>
                        <span className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>Empresa(s)</span>
                        <p className="font-semibold text-sm" style={{ color: '#1D4ED8' }}>{empresas.join(' + ') || '—'}</p>
                    </div>
                    <div className="rounded-xl border p-3" style={{ borderColor: 'var(--color-border)' }}>
                        <span className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>Valor dos pedidos</span>
                        <p className="font-bold font-data">{BRL(tot.v)}</p>
                    </div>
                    <div className="rounded-xl border p-3" style={{ borderColor: '#DDD6FE', backgroundColor: '#FAF5FF' }}>
                        <span className="text-xs" style={{ color: '#6D28D9' }}>Frete total</span>
                        <p className="font-bold font-data" style={{ color: '#7C3AED' }}>{BRL(tot.f)}</p>
                    </div>
                </div>

                <div className="rounded-xl border p-3" style={{ borderColor: '#BFDBFE', backgroundColor: '#EFF6FF' }}>
                    <p className="text-xs font-semibold mb-1.5" style={{ color: '#1D4ED8' }}>🚚 Motoristas e placas</p>
                    {(base.motoristas || []).length === 0 ? <span className="text-sm">—</span> : (
                        <div className="flex flex-wrap gap-2">
                            {base.motoristas.map((m, i) => (
                                <span key={i} className="text-sm px-2.5 py-1 rounded-lg bg-white border" style={{ borderColor: '#BFDBFE' }}>{m.nome} <span className="font-data text-xs px-1.5 py-0.5 rounded bg-gray-100">{m.placa || 's/ placa'}</span></span>
                            ))}
                        </div>
                    )}
                </div>

                {rows.map((e, idx) => {
                    const c = calcularFreteGbi(e.itens);
                    const cor = STATUS_GBI_CORES[e.status] || STATUS_GBI_CORES.Pendente;
                    return (
                        <div key={e.id} className="rounded-xl border overflow-hidden" style={{ borderColor: e.alerta ? '#FCA5A5' : '#DDD6FE' }}>
                            <div className="flex items-center gap-3 flex-wrap px-4 py-2.5" style={{ backgroundColor: e.alerta ? '#FEF2F2' : '#FAF5FF' }}>
                                <span className="font-bold font-data" style={{ color: '#6D28D9' }}>{rows.length > 1 ? `Pedido ${idx + 1} — ` : ''}Nº {e.numero_pedido}</span>
                                {e.empresa && <span className="text-xs font-semibold" style={{ color: '#1D4ED8' }}>{e.empresa}</span>}
                                <span className="text-sm">{e.cliente || 'Sem cliente'}{e.cidade ? <span style={{ color: 'var(--color-muted-foreground)' }}> · {e.cidade}</span> : ''}</span>
                                {e.data_pedido && <span className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>Pedido em {FMT(e.data_pedido)}</span>}
                                {e.forma_pagamento && <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold" style={{ backgroundColor: '#ECFDF5', color: '#047857' }}>💳 {e.forma_pagamento}</span>}
                                {e.alerta && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold" style={{ backgroundColor: '#DC2626', color: '#fff' }}>🚨 ALERTA</span>}
                                <div className="ml-auto flex items-center gap-2">
                                    {onStatus ? (
                                        <PrettySelect value={e.status} onChange={ev => onStatus(e, ev.target.value)} className="px-2 py-1 rounded-full text-xs font-semibold border-0" style={{ backgroundColor: cor.bg, color: cor.text }}>
                                            {STATUS_GBI.map(s => <option key={s} value={s}>{s}</option>)}
                                        </PrettySelect>
                                    ) : <span className="px-2 py-1 rounded-full text-xs font-semibold" style={{ backgroundColor: cor.bg, color: cor.text }}>{e.status}</span>}
                                    {onBaixa && e.status !== 'Cancelado' && e.status !== 'Entregue' && (
                                        <button onClick={() => onBaixa(e)} className="flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium hover:bg-green-50" style={{ borderColor: '#86EFAC', color: '#15803D' }}>
                                            <Icon name="CheckCircle2" size={13} color="#16A34A" /> Dar baixa
                                        </button>
                                    )}
                                </div>
                            </div>
                            <div className="px-4 py-2 overflow-x-auto">
                                <table className="w-full text-xs">
                                    <thead><tr style={{ color: 'var(--color-muted-foreground)' }}><th className="text-left py-1">Material</th><th className="text-right py-1">Qtd</th><th className="text-left py-1 pl-3">Frete sobre</th><th className="text-right py-1">Valor</th><th className="text-right py-1">%</th><th className="text-right py-1">Frete</th></tr></thead>
                                    <tbody>
                                        {c.itens.map((i, k) => (
                                            <tr key={k} className="border-t" style={{ borderColor: 'var(--color-border)' }}>
                                                <td className="py-1.5">{i.descricao}</td>
                                                <td className="py-1.5 text-right font-data">{i.quantidade ? `${Number(i.quantidade).toLocaleString('pt-BR')} ${i.unidade || ''}` : '—'}</td>
                                                <td className="py-1.5 pl-3">{i.categoria === 'Cimento' ? 'Cimento' : 'Demais itens'}</td>
                                                <td className="py-1.5 text-right font-data">{BRL(i.valor)}</td>
                                                <td className="py-1.5 text-right">{(i.percentual * 100).toFixed(0)}%</td>
                                                <td className="py-1.5 text-right font-data font-semibold" style={{ color: '#7C3AED' }}>{BRL(i.frete)}</td>
                                            </tr>
                                        ))}
                                        <tr className="border-t-2" style={{ borderColor: 'var(--color-border)' }}>
                                            <td className="py-1.5 font-semibold" colSpan={3}>Total do pedido</td>
                                            <td className="py-1.5 text-right font-data font-semibold">{BRL(c.valorTotal)}</td><td />
                                            <td className="py-1.5 text-right font-data font-bold" style={{ color: '#7C3AED' }}>{BRL(c.freteTotal)}</td>
                                        </tr>
                                    </tbody>
                                </table>
                                {(e.baixa_em || e.baixa_obs || (e.itens_faltantes || []).length > 0) && (
                                    <div className="mt-2 p-2.5 rounded-lg text-xs" style={e.alerta ? { backgroundColor: '#FEE2E2', border: '1px solid #FCA5A5', color: '#991B1B' } : { backgroundColor: '#ECFDF5', border: '1px solid #A7F3D0', color: '#065F46' }}>
                                        <strong>{e.alerta ? '🚨 Pendência' : '✓ Baixa'}</strong>
                                        {e.baixa_em ? ` — ${new Date(e.baixa_em).toLocaleString('pt-BR')}` : ''}{e.baixa_por_nome ? ` por ${e.baixa_por_nome}` : ''}
                                        {(e.itens_faltantes || []).length > 0 && <span className="block mt-1">Faltou: {e.itens_faltantes.map(i => `${i.descricao}${i.quantidade ? ` (${i.quantidade} ${i.unidade || ''})` : ''}`).join('; ')}</span>}
                                        {e.baixa_obs && <span className="block mt-1">💬 {e.baixa_obs}</span>}
                                    </div>
                                )}
                                {e.observacoes && <p className="mt-2 text-xs italic" style={{ color: 'var(--color-muted-foreground)' }}>💬 {e.observacoes}</p>}
                            </div>
                        </div>
                    );
                })}
            </div>
            <div className="flex gap-3 p-5 justify-end border-t flex-shrink-0" style={{ borderColor: 'var(--color-border)' }}>
                <button onClick={onClose} className="px-4 py-2 rounded-lg border text-sm font-medium hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>Fechar</button>
                {onEditar && <button onClick={() => onEditar(base)} className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white" style={{ backgroundColor: 'var(--color-primary)' }}><Icon name="Pencil" size={14} color="#fff" /> Editar</button>}
            </div>
        </ModalOverlay>
    );
}
