import React, { useState } from 'react';
import { ModalOverlay, ModalHeader, AppIcon as Icon, Button } from 'components';
import { calcularFreteGbi } from 'services/entregasGbiService';

const BRL = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/**
 * Baixa de um registro com vários pedidos: escolhe o pedido que será baixado (resultado individual:
 * entregue / parcial / não entregue) ou conclui todos os pendentes como "Entregue completo" de uma vez.
 */
export default function ModalBaixaLancamentoGbi({ rows = [], onClose, onEscolher, onEntregarTodos, onRevogar }) {
    const [salvando, setSalvando] = useState(false);
    const pendentes = rows.filter(r => r.status !== 'Entregue' && r.status !== 'Cancelado');

    const todos = async () => {
        setSalvando(true);
        try { await onEntregarTodos(pendentes); } finally { setSalvando(false); }
    };

    return (
        <ModalOverlay onClose={onClose}>
            <ModalHeader title="Dar baixa — escolha o pedido" icon="CheckCheck" onClose={onClose} />
            <div className="p-5 space-y-3 overflow-y-auto flex-1">
                <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
                    Este registro tem {rows.length} pedidos. Dê baixa em cada um separadamente, conclua todos os pendentes de uma vez ou revogue uma baixa feita por engano.
                </p>
                {rows.map(r => {
                    const c = calcularFreteGbi(r.itens);
                    const feito = r.status === 'Entregue' || r.status === 'Cancelado';
                    return (
                        <div key={r.id} className="flex items-center gap-3 p-3 rounded-xl border" style={{ borderColor: r.alerta ? '#FCA5A5' : 'var(--color-border)', backgroundColor: r.alerta ? '#FEF2F2' : '#fff', opacity: feito ? 0.6 : 1 }}>
                            <div className="flex-1 min-w-0">
                                <p className="font-bold font-data text-sm" style={{ color: '#1D4ED8' }}>{r.numero_pedido} {r.alerta && <span className="text-[10px] px-1.5 py-0.5 rounded-full text-white font-bold" style={{ backgroundColor: '#DC2626' }}>🚨 ALERTA</span>}</p>
                                <p className="text-xs truncate" style={{ color: 'var(--color-muted-foreground)' }}>{[r.empresa, r.cliente, r.cidade].filter(Boolean).join(' · ') || '—'}</p>
                                <p className="text-xs font-data">{BRL(c.valorTotal)} · frete <b style={{ color: '#7C3AED' }}>{BRL(c.freteTotal)}</b></p>
                            </div>
                            <span className="text-xs font-semibold px-2 py-1 rounded-full bg-gray-100">{r.status}</span>
                            {(r.baixa_em || r.status === 'Entregue') && onRevogar && (
                                <button onClick={() => onRevogar(r)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold hover:bg-amber-50" style={{ borderColor: '#FCD34D', color: '#B45309' }}>
                                    <Icon name="Undo2" size={14} color="#D97706" /> Revogar baixa
                                </button>
                            )}
                            {!feito && (
                                <button onClick={() => onEscolher(r)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold hover:bg-green-50" style={{ borderColor: '#86EFAC', color: '#15803D' }}>
                                    <Icon name="CheckCircle2" size={14} color="#16A34A" /> Dar baixa
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>
            <div className="flex gap-3 p-5 justify-between border-t flex-shrink-0" style={{ borderColor: 'var(--color-border)' }}>
                <button onClick={onClose} className="px-4 py-2 rounded-lg border text-sm font-medium hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>Cancelar</button>
                {pendentes.length > 1 && <Button size="sm" iconName={salvando ? 'Loader' : 'CheckCheck'} disabled={salvando} onClick={todos}>{salvando ? 'Salvando...' : `Todos Entregues (${pendentes.length})`}</Button>}
            </div>
        </ModalOverlay>
    );
}
