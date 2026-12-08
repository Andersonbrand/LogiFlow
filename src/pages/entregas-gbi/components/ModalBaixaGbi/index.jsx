import React, { useState } from 'react';
import { ModalOverlay, ModalHeader, Field, AppIcon as Icon, Button } from 'components';

const inputCls = 'w-full px-3 py-2 rounded-lg border text-sm outline-none transition-all focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500';
const inputStyle = { borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' };

const OPCOES = [
    { id: 'entregue', titulo: 'Entregue completo', desc: 'Tudo foi entregue ao cliente.', cor: '#065F46', bg: '#D1FAE5', icone: 'CheckCircle2' },
    { id: 'parcial', titulo: 'Faltou material', desc: 'Entregou, mas algum item ficou faltando.', cor: '#C2410C', bg: '#FFEDD5', icone: 'PackageMinus' },
    { id: 'pendente', titulo: 'Não entregue', desc: 'A entrega continua pendente.', cor: '#B45309', bg: '#FEF3C7', icone: 'Clock' },
];

/**
 * Baixa de entrega GBI (operador/admin). Marca como entregue ou registra a pendência
 * com observação e, se o operador quiser, liga o ALERTA ESPECIAL que destaca o pedido na lista e no dashboard.
 */
export default function ModalBaixaGbi({ entrega, onClose, onSave }) {
    const jaTemPendencia = entrega.status === 'Parcial' || entrega.alerta;
    const [resultado, setResultado] = useState(jaTemPendencia ? (entrega.status === 'Parcial' ? 'parcial' : 'pendente') : 'entregue');
    const [obs, setObs] = useState(entrega.baixa_obs || '');
    const [alerta, setAlerta] = useState(!!entrega.alerta || resultado !== 'entregue');
    const [faltantes, setFaltantes] = useState(() => new Set((entrega.itens_faltantes || []).map(f => f.descricao)));
    const [saving, setSaving] = useState(false);
    const [erro, setErro] = useState('');

    const escolher = (id) => { setResultado(id); setAlerta(id !== 'entregue'); setErro(''); };
    const toggle = (d) => setFaltantes(prev => { const n = new Set(prev); n.has(d) ? n.delete(d) : n.add(d); return n; });

    const salvar = async () => {
        if (saving) return;
        if (resultado !== 'entregue' && !obs.trim()) { setErro('Descreva o motivo na observação (o que faltou / por que não foi entregue).'); return; }
        if (resultado === 'parcial' && faltantes.size === 0) { setErro('Marque pelo menos um item que ficou faltando.'); return; }
        setSaving(true);
        try {
            await onSave({
                resultado, obs, alerta,
                itensFaltantes: (entrega.itens || []).filter(i => faltantes.has(i.descricao)).map(i => ({ descricao: i.descricao, quantidade: i.quantidade ?? null, unidade: i.unidade || '' })),
            });
        } catch (e) { setErro(e.message || 'Erro ao salvar a baixa'); setSaving(false); }
    };

    return (
        <ModalOverlay onClose={onClose}>
            <ModalHeader title={`Dar baixa — pedido ${entrega.numero_pedido}`} icon="CheckCircle2" onClose={onClose} />
            <div className="p-5 space-y-4 overflow-y-auto flex-1">
                <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
                    {entrega.empresa ? `${entrega.empresa} · ` : ''}{entrega.cliente || 'Sem cliente'}{entrega.cidade ? ` · ${entrega.cidade}` : ''}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {OPCOES.map(o => (
                        <button key={o.id} type="button" onClick={() => escolher(o.id)} data-no-press
                            className="text-left p-3 rounded-xl border-2 transition-all"
                            style={resultado === o.id ? { borderColor: o.cor, backgroundColor: o.bg } : { borderColor: 'var(--color-border)' }}>
                            <div className="flex items-center gap-1.5 mb-0.5"><Icon name={o.icone} size={15} color={o.cor} /><span className="text-sm font-semibold" style={{ color: o.cor }}>{o.titulo}</span></div>
                            <p className="text-[11px]" style={{ color: 'var(--color-muted-foreground)' }}>{o.desc}</p>
                        </button>
                    ))}
                </div>

                {resultado === 'parcial' && (
                    <div className="p-3 rounded-xl border" style={{ borderColor: '#FDBA74', backgroundColor: '#FFF7ED' }}>
                        <p className="text-xs font-semibold mb-2" style={{ color: '#C2410C' }}>Marque o que FALTOU entregar</p>
                        <div className="space-y-1.5">
                            {(entrega.itens || []).map((i, k) => (
                                <label key={k} className="flex items-center gap-2 text-sm cursor-pointer">
                                    <input type="checkbox" checked={faltantes.has(i.descricao)} onChange={() => toggle(i.descricao)} />
                                    <span>{i.descricao}</span>
                                    {i.quantidade ? <span className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>({Number(i.quantidade).toLocaleString('pt-BR')} {i.unidade || ''})</span> : null}
                                </label>
                            ))}
                        </div>
                    </div>
                )}

                <Field label={resultado === 'entregue' ? 'Observação (opcional)' : 'Observação *'}>
                    <textarea rows={3} value={obs} onChange={e => { setObs(e.target.value); setErro(''); }} className={inputCls} style={inputStyle}
                        placeholder={resultado === 'parcial' ? 'Ex.: Faltaram 20 sacos de cimento — completar na próxima viagem.' : resultado === 'pendente' ? 'Ex.: Cliente ausente, reagendar para segunda.' : 'Alguma observação sobre a entrega...'} />
                </Field>

                {resultado !== 'entregue' && (
                    <label className="flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer" style={{ borderColor: alerta ? '#FCA5A5' : 'var(--color-border)', backgroundColor: alerta ? '#FEF2F2' : 'transparent' }}>
                        <input type="checkbox" className="mt-0.5" checked={alerta} onChange={e => setAlerta(e.target.checked)} />
                        <span className="text-sm">
                            <strong style={{ color: '#B91C1C' }}>🚨 Sinalizar com alerta especial</strong>
                            <span className="block text-xs" style={{ color: 'var(--color-muted-foreground)' }}>O pedido fica em destaque vermelho na lista, aparece no aviso do topo da página e no dashboard até ser resolvido.</span>
                        </span>
                    </label>
                )}
                {erro && <p className="text-sm text-red-600">{erro}</p>}
            </div>
            <div className="flex gap-3 p-5 justify-end border-t flex-shrink-0" style={{ borderColor: 'var(--color-border)' }}>
                <button onClick={onClose} className="px-4 py-2 rounded-lg border text-sm font-medium hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>Cancelar</button>
                <Button size="sm" iconName={saving ? 'Loader' : 'Check'} disabled={saving} onClick={salvar}>{saving ? 'Salvando...' : 'Confirmar baixa'}</Button>
            </div>
        </ModalOverlay>
    );
}
