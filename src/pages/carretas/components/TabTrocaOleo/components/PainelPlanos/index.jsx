import React, { useMemo, useState } from 'react';

import { AppIcon as Icon, CollapseChevron } from 'components';
import { fmtKm, fmtData, textoRestante } from 'services/oleoService';
import { ALERTA_CORES, SISTEMA_POR_ID, veiculoKey } from 'config/oleoConfig';

import VeiculoOleoSvg from '../VeiculoOleoSvg';

// ─── Painel: programação por veículo + previsão da próxima troca ─────────────
export default function PainelPlanos({ alertas, onNovo, onEditar, onExcluir, onSolicitar, onMarcarLido, onReativar }) {
    // Cards recolhíveis (padrão LogiFlow): vêm abertos só os veículos vencidos/em atenção
    const [manual, setManual] = useState({});
    const toggle = (key, padrao) => setManual(m => ({ ...m, [key]: !(m[key] ?? padrao) }));
    const grupos = useMemo(() => {
        const mapa = new Map();
        alertas.forEach(a => {
            const k = veiculoKey(a.plano);
            if (!mapa.has(k)) mapa.set(k, { key: k, placa: a.plano.veiculo_placa, modelo: a.plano.veiculo_modelo, itens: [] });
            mapa.get(k).itens.push(a);
        });
        const peso = { vencido: 0, atencao: 1, ok: 2, sem_base: 3 };
        return [...mapa.values()]
            .map(g => ({ ...g, pior: g.itens.reduce((m, i) => Math.min(m, peso[i.previsao.status]), 9) }))
            .sort((a, b) => a.pior - b.pior || (a.placa || '').localeCompare(b.placa || ''));
    }, [alertas]);

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>
                    Programe a troca inicial (data e KM) de cada veículo. A previsão da próxima troca é recalculada a cada serviço finalizado pelo mecânico.
                </p>
                <button onClick={onNovo} className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white" style={{ backgroundColor: 'var(--color-primary)' }}>
                    <Icon name="Plus" size={15} color="#fff" /> Programar troca
                </button>
            </div>

            {grupos.length === 0 ? (
<<<<<<< HEAD
                <div className="bg-white rounded-xl border p-10 flex flex-col items-center justify-center text-center" style={{ borderColor: 'var(--color-border)' }}>
=======
                <div className="bg-white rounded-xl border p-10 text-center" style={{ borderColor: 'var(--color-border)' }}>
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31
                    <Icon name="CalendarClock" size={32} color="#CBD5E1" />
                    <p className="text-sm mt-2" style={{ color: 'var(--color-muted-foreground)' }}>Nenhum veículo programado ainda. Clique em “Programar troca”.</p>
                </div>
            ) : grupos.map(g => {
                const estados = Object.fromEntries(g.itens.map(i => [i.plano.sistema, i.previsao.status]));
                const sugeridos = g.itens.filter(i => ['vencido', 'atencao'].includes(i.previsao.status)).map(i => i.plano.sistema);
                // KM atual do veículo = maior KM considerado pela previsão (e de onde veio)
                const kmRef = g.itens.map(i => i.previsao).filter(p => p.kmAtual != null).sort((a, b) => b.kmAtual - a.kmAtual)[0];
                const aberto = manual[g.key] ?? g.pior <= 1;
                return (
                    <div key={g.key} className="bg-white rounded-2xl border shadow-sm overflow-hidden" style={{ borderColor: g.pior === 0 ? '#FCA5A5' : 'var(--color-border)' }}>
                        <div className="flex items-center justify-between gap-2 pr-4" style={{ borderBottom: aberto ? '1px solid var(--color-border)' : 'none', backgroundColor: '#F8FAFC' }}>
                            <button type="button" onClick={() => toggle(g.key, g.pior <= 1)} className="flex-1 min-w-0 flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-100 transition-colors">
                                <CollapseChevron open={aberto} color="var(--color-text-secondary)" />
                                <div className="min-w-0">
                                    <p className="font-data font-bold" style={{ color: 'var(--color-text-primary)' }}>{g.placa || '—'}</p>
                                    <p className="text-xs truncate" style={{ color: 'var(--color-muted-foreground)' }}>
                                        {g.modelo || 'Veículo'} · KM atual: <b>{fmtKm(kmRef?.kmAtual)}</b>
                                        {kmRef?.kmOrigem ? ` (${kmRef.kmOrigem}${kmRef.kmData && kmRef.kmOrigem !== 'KM da última troca' ? ' · ' + fmtData(kmRef.kmData) : ''})` : ''}
                                    </p>
                                </div>
                                {!aberto && (
                                    <div className="ml-auto flex flex-wrap gap-1.5 justify-end">
                                        {g.itens.map(i => { const c = ALERTA_CORES[i.previsao.status]; return (
                                            <span key={i.plano.id} className="px-2 py-0.5 rounded-full text-[11px] font-semibold" style={{ backgroundColor: c.bg, color: c.text }}>{SISTEMA_POR_ID[i.plano.sistema].label}: {c.label}</span>
                                        ); })}
                                    </div>
                                )}
                            </button>
                            <button onClick={() => onSolicitar(g.key, sugeridos)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border hover:bg-white"
                                style={{ borderColor: 'var(--color-primary)', color: 'var(--color-primary)' }}>
                                <Icon name="Droplets" size={13} color="var(--color-primary)" /> Solicitar troca{sugeridos.length ? ` (${sugeridos.length})` : ''}
                            </button>
                        </div>

                        {aberto && <div className="p-4 grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4 items-center">
                            <div className="flex justify-center"><VeiculoOleoSvg estados={estados} width={300} /></div>
                            <div className="flex flex-col gap-2">
                                {g.itens.map(({ plano, previsao, chave, lido }) => {
                                    const s = SISTEMA_POR_ID[plano.sistema];
                                    const cfg = ALERTA_CORES[previsao.status];
                                    const pct = previsao.pct != null ? Math.min(1, previsao.pct) : 0;
                                    return (
                                        <div key={plano.id} className="rounded-xl border p-3" style={{ borderColor: 'var(--color-border)' }}>
                                            <div className="flex items-center gap-2 mb-2">
                                                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: s.bg }}><Icon name={s.icon} size={14} color={s.cor} /></div>
                                                <span className="text-sm font-semibold flex-1" style={{ color: 'var(--color-text-primary)' }}>{s.label}</span>
                                                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold" style={{ backgroundColor: cfg.bg, color: cfg.text }}>{cfg.label}</span>
                                                {(previsao.status === 'vencido' || previsao.status === 'atencao') && (
                                                    lido ? (
                                                        <button onClick={() => onReativar(chave)} title="Alerta lido — clique para reativar" className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border hover:bg-gray-50" style={{ borderColor: 'var(--color-border)', color: 'var(--color-muted-foreground)' }}>
                                                            <Icon name="BellOff" size={11} /> Lido
                                                        </button>
                                                    ) : (
                                                        <button onClick={() => onMarcarLido(chave)} title="Marcar este alerta como lido" className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border hover:bg-gray-50" style={{ borderColor: cfg.cor, color: cfg.text }}>
                                                            <Icon name="Check" size={11} /> Marcar como lido
                                                        </button>
                                                    )
                                                )}
                                                <button onClick={() => onEditar(plano)} title="Editar" className="p-1 rounded hover:bg-gray-100"><Icon name="Pencil" size={14} color="var(--color-primary)" /></button>
                                                <button onClick={() => onExcluir(plano)} title="Remover" className="p-1 rounded hover:bg-red-50"><Icon name="Trash2" size={14} color="#DC2626" /></button>
                                            </div>
                                            <div className="h-1.5 rounded-full overflow-hidden mb-2" style={{ backgroundColor: '#E2E8F0' }} title="Vida útil do óleo consumida">
                                                <div className="h-full rounded-full" style={{ width: `${pct * 100}%`, backgroundColor: cfg.cor }} />
                                            </div>
                                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-1 text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
                                                <span>Última: <b style={{ color: 'var(--color-text-primary)' }}>{fmtData(previsao.ult?.data)}</b>{previsao.ult?.km != null ? ` · ${fmtKm(previsao.ult.km)}` : ''}</span>
                                                <span>Próxima: <b style={{ color: 'var(--color-text-primary)' }}>{fmtKm(previsao.proxKm)}</b></span>
                                                <span>Ou em: <b style={{ color: 'var(--color-text-primary)' }}>{fmtData(previsao.proxData)}</b></span>
                                                <span>
                                                    Situação: <b style={{ color: cfg.cor }}>{textoRestante(previsao)}</b>
                                                </span>
                                            </div>
                                            {Array.isArray(plano.itens) && plano.itens.length > 0 && (
                                                <div className="mt-2 flex flex-wrap gap-1.5">
                                                    {plano.itens.map((it, i) => (
                                                        <span key={i} className="px-2 py-0.5 rounded-full text-[11px] font-medium" style={{ backgroundColor: it.tipo === 'aditivo' ? '#EDE9FE' : s.bg, color: it.tipo === 'aditivo' ? '#6D28D9' : s.cor }}>
                                                            {it.nome}{it.marca ? ` — ${it.marca}` : ''}: <b>{Number(it.quantidade).toLocaleString('pt-BR')} {it.unidade || 'L'}</b>
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                            {previsao.inconsistente && (
                                                <p className="mt-2 text-[11px] rounded-lg px-2.5 py-1.5 flex items-start gap-1.5" style={{ backgroundColor: '#FFFBEB', color: '#92400E' }}>
                                                    <Icon name="AlertTriangle" size={12} color="#D97706" className="mt-0.5 flex-shrink-0" />
                                                    <span>O KM registrado em “{previsao.kmOrigem}” ({fmtKm(previsao.kmAtual)}) está muito acima do KM informado na troca ({fmtKm(previsao.ult?.km)}). Confira se o KM da programação foi digitado corretamente.</span>
                                                </p>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>}
                    </div>
                );
            })}
        </div>
    );
}
