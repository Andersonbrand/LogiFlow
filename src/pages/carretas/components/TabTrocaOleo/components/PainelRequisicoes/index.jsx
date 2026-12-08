import React, { useMemo, useState } from 'react';

import { AppIcon as Icon, usePagination, PaginationBar, SearchInput, PrettySelect, FiltroMesPeriodo } from 'components';
import { fmtData } from 'services/oleoService';
import { STATUS_OLEO_REQ, STATUS_OLEO_CORES, SISTEMA_POR_ID, numeroRequisicao } from 'config/oleoConfig';

// ─── Painel: lista de requisições (a "fila" da oficina) ──────────────────────
export default function PainelRequisicoes({ requisicoes, filtroData, onNova, onEditar, onVer, onEnviar, onExcluir, onImprimir }) {
    const [status, setStatus] = useState('');
    const [busca, setBusca] = useState('');

    const lista = useMemo(() => {
        const q = busca.trim().toLowerCase();
        return requisicoes.filter(r =>
            (!status || r.status === status) &&
            (!q || [r.veiculo_placa, r.motorista_nome, r.mecanico?.name, numeroRequisicao(r.numero)].some(v => (v || '').toLowerCase().includes(q)))
        );
    }, [requisicoes, status, busca]);

    const pag = usePagination(lista, 10, [status, busca, filtroData.intervalo.inicio, filtroData.intervalo.fim]);
    const cont = (s) => requisicoes.filter(r => r.status === s).length;
    const compras = requisicoes.filter(r => r.necessita_compra).length;

    const KPIS = [
        { l: 'Pendentes',    v: cont('Pendente'),           c: '#B45309', bg: '#FEF9C3', i: 'Clock' },
        { l: 'Em andamento', v: cont('Em Andamento'),       c: '#1D4ED8', bg: '#DBEAFE', i: 'Wrench' },
        { l: 'Problemas',    v: cont('Problema Reportado'), c: '#DC2626', bg: '#FEE2E2', i: 'AlertTriangle' },
        { l: 'Finalizadas',  v: cont('Finalizada'),         c: '#059669', bg: '#D1FAE5', i: 'CheckCircle2' },
        { l: 'Pedem compra', v: compras,                    c: '#C2410C', bg: '#FFEDD5', i: 'ShoppingCart' },
    ];

    return (
        <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {KPIS.map(k => (
                    <div key={k.l} className="bg-white rounded-xl border p-3 shadow-sm" style={{ borderColor: 'var(--color-border)' }}>
                        <div className="flex items-center gap-1.5 mb-1">
                            <div className="rounded-lg flex items-center justify-center" style={{ width: 24, height: 24, backgroundColor: k.bg }}><Icon name={k.i} size={12} color={k.c} /></div>
                            <span className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>{k.l}</span>
                        </div>
                        <p className="text-xl font-bold font-data" style={{ color: k.c }}>{k.v}</p>
                    </div>
                ))}
            </div>

            <div className="flex flex-wrap gap-3 items-center justify-between">
                <div className="flex flex-wrap gap-2 items-center">
                    <SearchInput value={busca} onChange={setBusca} placeholder="Placa, motorista, mecânico, nº..." />
                    <PrettySelect value={status} onChange={e => setStatus(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" style={{ borderColor: 'var(--color-border)', minWidth: 190 }}>
                        <option value="">Todos os status</option>
                        {STATUS_OLEO_REQ.map(s => <option key={s} value={s}>{s}</option>)}
                    </PrettySelect>
                    <FiltroMesPeriodo filtro={filtroData} />
                </div>
                <button onClick={onNova} className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white" style={{ backgroundColor: 'var(--color-primary)' }}>
                    <Icon name="Plus" size={15} color="#fff" /> Nova requisição
                </button>
            </div>

            {pag.pageItems.length === 0 ? (
<<<<<<< HEAD
                <div className="bg-white rounded-xl border p-10 flex flex-col items-center justify-center text-center" style={{ borderColor: 'var(--color-border)' }}>
=======
                <div className="bg-white rounded-xl border p-10 text-center" style={{ borderColor: 'var(--color-border)' }}>
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31
                    <Icon name="Droplets" size={32} color="#CBD5E1" />
                    <p className="text-sm mt-2" style={{ color: 'var(--color-muted-foreground)' }}>Nenhuma requisição neste período.</p>
                </div>
            ) : (
                <div className="flex flex-col gap-2.5">
                    {pag.pageItems.map(r => {
                        const st = STATUS_OLEO_CORES[r.status] || STATUS_OLEO_CORES.Pendente;
                        return (
                            <div key={r.id} className="bg-white rounded-xl border p-4 shadow-sm flex flex-col gap-3 sm:flex-row sm:items-center"
                                style={{ borderColor: r.prioridade === 'Urgente' ? '#FCA5A5' : 'var(--color-border)' }}>
                                <button onClick={() => onVer(r)} className="flex-1 min-w-0 text-left">
                                    <div className="flex items-center gap-2 flex-wrap mb-1.5">
                                        <span className="text-xs font-bold font-data" style={{ color: 'var(--color-muted-foreground)' }}>{numeroRequisicao(r.numero)}</span>
                                        <span className="font-data font-bold text-sm" style={{ color: 'var(--color-text-primary)' }}>{r.veiculo_placa || '—'}</span>
                                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold" style={{ backgroundColor: st.bg, color: st.text }}>{r.status}</span>
                                        {r.prioridade === 'Urgente' && <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold" style={{ backgroundColor: '#FEE2E2', color: '#B91C1C' }}>Urgente</span>}
                                        {r.necessita_compra && <Icon name="ShoppingCart" size={13} color="#C2410C" />}
                                    </div>
                                    <div className="flex flex-wrap gap-1.5 mb-1.5">
                                        {(r.sistemas || []).map(id => {
                                            const s = SISTEMA_POR_ID[id];
                                            return <span key={id} className="px-2 py-0.5 rounded-md text-[11px] font-semibold" style={{ backgroundColor: s?.bg || '#F1F5F9', color: s?.cor || '#475569' }}>{s?.label || id}</span>;
                                        })}
                                    </div>
                                    <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
                                        {r.motorista_nome || 'Sem motorista'} · Mecânico: {r.mecanico?.name || 'não atribuído'} · {fmtData(r.created_at)}
                                    </p>
                                </button>
                                <div className="flex items-center gap-1 flex-shrink-0">
                                    {r.status === 'Rascunho' && (
                                        <button onClick={() => onEnviar(r)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white" style={{ backgroundColor: '#059669' }}>
                                            <Icon name="Send" size={13} color="#fff" /> Enviar
                                        </button>
                                    )}
                                    <button onClick={() => onVer(r)} title="Ver detalhes" className="p-1.5 rounded-lg hover:bg-gray-100"><Icon name="Eye" size={16} color="var(--color-muted-foreground)" /></button>
                                    <button onClick={() => onImprimir(r)} title="Imprimir" className="p-1.5 rounded-lg hover:bg-gray-100"><Icon name="Printer" size={16} color="var(--color-muted-foreground)" /></button>
                                    {r.status !== 'Finalizada' && (
                                        <button onClick={() => onEditar(r)} title="Editar" className="p-1.5 rounded-lg hover:bg-gray-100"><Icon name="Pencil" size={16} color="var(--color-primary)" /></button>
                                    )}
                                    <button onClick={() => onExcluir(r)} title="Excluir" className="p-1.5 rounded-lg hover:bg-red-50"><Icon name="Trash2" size={16} color="#DC2626" /></button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <PaginationBar page={pag.page} setPage={pag.setPage} totalPages={pag.totalPages} totalItems={pag.totalItems} pageSize={pag.pageSize}
                itemLabel="requisição" itemLabelPlural="requisições" className="rounded-xl border bg-white" />
        </div>
    );
}
