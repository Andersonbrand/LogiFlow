import React from 'react';

import { AppIcon as Icon, PrettySelect, FiltroMesPeriodo } from 'components';
import { printRequisicaoOleo } from 'utils/excel';
import { fetchOleoTrocasDaRequisicao, fmtData, textoRestante, useSistemasOleo } from 'services/oleoService';
import { ALERTA_CORES, SISTEMA_POR_ID, STATUS_OLEO_CORES, labelSistema, numeroRequisicao } from 'config/oleoConfig';

import GaleriaFotos from 'pages/carretas/components/TabTrocaOleo/components/GaleriaFotos';

// ─── pageTab === 'oleo' ───
export default function TabOleo({ andamento, pendentes, problemas, alertas, filtro, setFiltro, loading, semTabela, visiveis, filtroData, setModalExecutar, setModalProblema, setDescProblema, handleIniciar }) {
    useSistemasOleo();
    const imprimir = async (r) => {
        const tr = await fetchOleoTrocasDaRequisicao(r.id).catch(() => []);
        printRequisicaoOleo(r, tr);
    };
    const proximos = alertas.filter(a => a.previsao.status === 'vencido' || a.previsao.status === 'atencao').slice(0, 6);

    if (semTabela) {
        return (
            <div className="rounded-xl border p-5" style={{ backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }}>
                <p className="font-bold text-sm mb-1" style={{ color: '#92400E' }}>Troca de óleo ainda não está disponível</p>
                <p className="text-sm" style={{ color: '#78350F' }}>Peça ao administrador para executar a migration <code>20260826_troca_oleo.sql</code> no banco.</p>
            </div>
        );
    }

    return (
        <>
            <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-4 sm:mb-5">
                {[
                    { l: 'Pendentes', v: pendentes, c: '#B45309', bg: '#FEF9C3', i: 'Clock' },
                    { l: 'Andamento', v: andamento, c: '#1D4ED8', bg: '#DBEAFE', i: 'Wrench' },
                    { l: 'Problemas', v: problemas, c: '#DC2626', bg: '#FEE2E2', i: 'AlertTriangle' },
                ].map(k => (
                    <div key={k.l} className="bg-white rounded-xl border p-2.5 sm:p-3 shadow-sm" style={{ borderColor: 'var(--color-border)' }}>
                        <div className="flex items-center gap-1 sm:gap-1.5 mb-1">
                            <div className="rounded-lg flex items-center justify-center flex-shrink-0" style={{ width: 22, height: 22, backgroundColor: k.bg }}><Icon name={k.i} size={11} color={k.c} /></div>
                            <span className="text-xs truncate" style={{ color: 'var(--color-muted-foreground)' }}>{k.l}</span>
                        </div>
                        <p className="text-xl font-bold font-data" style={{ color: k.c }}>{k.v}</p>
                    </div>
                ))}
            </div>

            {proximos.length > 0 && (
                <div className="rounded-xl border p-3 sm:p-4 mb-4 sm:mb-5" style={{ backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }}>
                    <p className="text-xs font-bold mb-2 flex items-center gap-1.5" style={{ color: '#92400E' }}><Icon name="Droplets" size={13} color="#D97706" /> Trocas de óleo vencidas ou próximas</p>
                    <div className="flex flex-col gap-1.5">
                        {proximos.map(({ plano, previsao }) => {
                            const cfg = ALERTA_CORES[previsao.status];
                            return (
                                <div key={plano.id} className="flex items-center gap-2 text-xs px-2.5 py-2 rounded-lg bg-white border" style={{ borderColor: cfg.bg }}>
                                    <span className="font-data font-bold">{plano.veiculo_placa}</span>
                                    <span className="flex-1">{labelSistema(plano.sistema)}</span>
                                    <span className="px-2 py-0.5 rounded-full font-semibold" style={{ backgroundColor: cfg.bg, color: cfg.text }}>
                                        {previsao.status === 'vencido' ? `Vencido · ${textoRestante(previsao)}` : textoRestante(previsao)}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            <div className="flex flex-wrap items-center gap-2 mb-4 sm:mb-5">
                <PrettySelect value={filtro} onChange={e => setFiltro(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" style={{ borderColor: 'var(--color-border)', minWidth: 190 }}>
                    <option value="">Todos os status</option>
                    {['Pendente', 'Em Andamento', 'Problema Reportado', 'Finalizada'].map(st => <option key={st} value={st}>{st}</option>)}
                </PrettySelect>
                <FiltroMesPeriodo filtro={filtroData} />
            </div>
            <p className="text-[11px] -mt-3 mb-4" style={{ color: 'var(--color-muted-foreground)' }}>O filtro de data vale para as finalizadas — as abertas aparecem sempre.</p>

            {loading ? (
                <div className="flex justify-center py-12"><div className="animate-spin h-7 w-7 rounded-full border-4" style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }} /></div>
            ) : visiveis.length === 0 ? (
                <div className="bg-white rounded-xl border p-10 text-center" style={{ borderColor: 'var(--color-border)' }}>
                    <Icon name="Droplets" size={32} color="#CBD5E1" />
                    <p className="text-sm mt-2" style={{ color: 'var(--color-muted-foreground)' }}>Nenhuma requisição de troca de óleo.</p>
                </div>
            ) : (
                <div className="flex flex-col gap-3">
                    {visiveis.map(r => {
                        const st = STATUS_OLEO_CORES[r.status] || STATUS_OLEO_CORES.Pendente;
                        return (
                            <div key={r.id} className="bg-white rounded-xl border p-4 shadow-sm space-y-3" style={{ borderColor: r.prioridade === 'Urgente' ? '#FCA5A5' : 'var(--color-border)' }}>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-bold font-data" style={{ color: 'var(--color-muted-foreground)' }}>{numeroRequisicao(r.numero)}</span>
                                    <span className="font-data font-bold text-sm">{r.veiculo_placa || '—'}</span>
                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold" style={{ backgroundColor: st.bg, color: st.text }}>{r.status}</span>
                                    {r.prioridade === 'Urgente' && <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold" style={{ backgroundColor: '#FEE2E2', color: '#B91C1C' }}>Urgente</span>}
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {(r.sistemas || []).map(id => { const s = SISTEMA_POR_ID[id]; return <span key={id} className="px-2 py-0.5 rounded-md text-[11px] font-semibold" style={{ backgroundColor: s?.bg, color: s?.cor }}>{s?.label || id}</span>; })}
                                </div>
                                <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>Motorista: {r.motorista_nome || '—'} · Aberta em {fmtData(r.created_at)}</p>
                                {r.servicos_solicitados && <p className="text-sm" style={{ color: 'var(--color-text-primary)' }}>{r.servicos_solicitados}</p>}
                                <GaleriaFotos fotos={r.fotos_admin || []} />
                                {r.problema_encontrado && r.status === 'Problema Reportado' && (
                                    <p className="text-xs rounded-lg p-2" style={{ backgroundColor: '#FEF2F2', color: '#991B1B' }}>Problema reportado: {r.problema_encontrado}</p>
                                )}
                                <div className="flex flex-wrap gap-2 pt-1">
                                    {r.status === 'Pendente' && (
                                        <button onClick={() => handleIniciar(r)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>
                                            <Icon name="Play" size={13} /> Iniciar
                                        </button>
                                    )}
                                    {r.status !== 'Finalizada' && r.status !== 'Problema Reportado' && (
                                        <button onClick={() => setModalExecutar(r)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-white" style={{ backgroundColor: '#059669' }}>
                                            <Icon name="CheckCircle2" size={13} color="#fff" /> Finalizar
                                        </button>
                                    )}
                                    {(r.status === 'Pendente' || r.status === 'Em Andamento') && (
                                        <button onClick={() => { setDescProblema(''); setModalProblema(r); }} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold hover:bg-red-50" style={{ borderColor: '#FECACA', color: '#B91C1C' }}>
                                            <Icon name="AlertTriangle" size={13} color="#B91C1C" /> Problema
                                        </button>
                                    )}
                                    <button onClick={() => imprimir(r)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>
                                        <Icon name="Printer" size={13} /> Imprimir
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </>
    );
}
