import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useToast } from 'hooks/useToast';
import { fetchManutencoesMotorista, createManutencaoMotorista, updateManutencaoMotorista, deleteManutencaoMotorista, fetchCatalogoManutencao } from 'services/manutencoesMotoristaService';
import { AppIcon, Toast, useConfirm, FiltroMesPeriodo, useFiltroMesPeriodo } from 'components';
import ModalManutencao from './ModalManutencao';
import FotosManutencao from './FotosManutencao';
import ModalVisualizarManutencao from './ModalVisualizarManutencao';
import { chaveRascunhoManutencao, lerRascunhoManutencao } from './rascunhoManutencao';

const BRL = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const FMT = d => (d ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('pt-BR') : '—');
const hoje = () => new Date().toISOString().split('T')[0];
const mesAtual = () => hoje().slice(0, 7);

/**
 * Guia "Manutenções" das páginas de motorista (caminhão e carreta): o motorista
 * informa cada manutenção feita — oficina, KM, placa, serviço e valor final.
 * origem: 'caminhao' | 'carreta'  ·  veiculos: [{ id, placa, modelo }]
 */
export default function ManutencoesMotorista({ userId, origem, veiculos = [] }) {
    const { toast, showToast } = useToast();
    const { confirm, ConfirmDialog } = useConfirm();
    const filtro = useFiltroMesPeriodo(mesAtual());
    const [lista, setLista] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modal, setModal] = useState(null); // { id? }
    const [ver, setVer] = useState(null);
    const [oficinas, setOficinas] = useState([]);
    const [servicos, setServicos] = useState([]);
    const rascunhoKey = chaveRascunhoManutencao(origem, userId);
    const reabriu = useRef(false);
    useEffect(() => {
        if (reabriu.current || !userId) return;
        reabriu.current = true;
        if (lerRascunhoManutencao(rascunhoKey)) setModal({});
    }, [userId, rascunhoKey]);

    const { inicio, fim } = filtro.intervalo;
    const load = useCallback(async () => {
        if (!userId) return;
        setLoading(true);
        try { setLista(await fetchManutencoesMotorista({ motoristaId: userId, dataInicio: inicio || undefined, dataFim: fim || undefined })); }
        catch (e) { showToast('Erro ao carregar manutenções: ' + e.message, 'error'); }
        finally { setLoading(false); }
    }, [userId, inicio, fim]); // eslint-disable-line
    useEffect(() => { load(); }, [load]);
    useEffect(() => {
        fetchCatalogoManutencao('oficinas').then(setOficinas).catch(() => setOficinas([]));
        fetchCatalogoManutencao('servicos').then(setServicos).catch(() => setServicos([]));
    }, []);

    const total = useMemo(() => lista.reduce((s, m) => s + Number(m.valor || 0), 0), [lista]);
    const abrirNova = () => setModal({});
    const abrirEdit = m => setModal({ id: m.id, inicial: m });
    const salvar = async (payload) => {
        if (modal.id) await updateManutencaoMotorista(modal.id, payload);
        else await createManutencaoMotorista({ ...payload, motorista_id: userId, origem });
        showToast('Manutenção registrada!', 'success');
        setModal(null); load();
    };

    const excluir = async m => {
        const ok = await confirm({ title: 'Excluir manutenção?', message: 'Esta ação não pode ser desfeita.', confirmLabel: 'Excluir', variant: 'danger' });
        if (!ok) return;
        try { await deleteManutencaoMotorista(m.id); load(); } catch (e) { showToast('Erro: ' + e.message, 'error'); }
    };

    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <FiltroMesPeriodo filtro={filtro} />
                <button onClick={abrirNova} className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white" style={{ backgroundColor: 'var(--color-primary)' }}>
                    <AppIcon name="Plus" size={15} color="#fff" /> Nova manutenção
                </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div className="bg-white rounded-xl border p-3 shadow-sm" style={{ borderColor: 'var(--color-border)' }}>
                    <span className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>Manutenções</span>
                    <p className="text-base font-bold font-data" style={{ color: '#1D4ED8' }}>{lista.length}</p>
                </div>
                <div className="bg-white rounded-xl border p-3 shadow-sm" style={{ borderColor: 'var(--color-border)' }}>
                    <span className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>Total gasto</span>
                    <p className="text-base font-bold font-data" style={{ color: '#7C3AED' }}>{BRL(total)}</p>
                </div>
            </div>

            {loading && lista.length === 0 ? (
                <div className="flex justify-center py-10"><div className="animate-spin h-7 w-7 rounded-full border-4" style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }} /></div>
            ) : lista.length === 0 ? (
                <div className="bg-white rounded-xl border p-10 flex flex-col items-center justify-center gap-3" style={{ borderColor: 'var(--color-border)' }}>
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ backgroundColor: '#EFF6FF' }}>
                        <AppIcon name="Wrench" size={28} color="#1D4ED8" />
                    </div>
                    <p className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>Nenhuma manutenção no período</p>
                    <p className="text-xs text-center" style={{ color: 'var(--color-muted-foreground)' }}>Use "Nova manutenção" para registrar oficina, KM, serviço, valor e fotos.</p>
                </div>
            ) : (
                <>
                    {/* Celular: resumo compacto — toque no registro para ver todos os dados (sem quebrar texto na tela) */}
                    <div className="md:hidden rounded-xl border overflow-hidden shadow-sm bg-white" style={{ borderColor: 'var(--color-border)' }}>
                        {lista.map((m, idx) => (
                            <button key={m.id} type="button" onClick={() => setVer(m)} className="w-full text-left px-3 py-2.5 flex items-center gap-2 active:bg-blue-50"
                                style={{ borderTop: idx === 0 ? 'none' : '1px solid var(--color-border)' }}>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold truncate" style={{ color: 'var(--color-text-primary)' }}>{m.oficina || '—'}</p>
                                    <p className="text-xs truncate" style={{ color: 'var(--color-muted-foreground)' }}>{m.servico || '—'}</p>
                                    <p className="text-xs font-data truncate" style={{ color: 'var(--color-muted-foreground)' }}>
                                        {FMT(m.data_manutencao)} · {m.placa}{m.km != null ? ` · ${Number(m.km).toLocaleString('pt-BR')} km` : ''}{(m.fotos_urls || []).length > 0 ? ` · 📷 ${(m.fotos_urls || []).length}` : ''}
                                    </p>
                                </div>
                                <span className="text-xs font-data font-semibold flex-shrink-0 px-2 py-0.5 rounded-full" style={{ backgroundColor: '#F5F3FF', color: '#7C3AED' }}>{BRL(m.valor)}</span>
                                <AppIcon name="ChevronRight" size={16} color="var(--color-muted-foreground)" />
                            </button>
                        ))}
                        <div className="px-4 py-2 border-t text-xs" style={{ borderColor: 'var(--color-border)', color: 'var(--color-muted-foreground)', backgroundColor: '#F9FAFB' }}>
                            {lista.length} registro{lista.length !== 1 ? 's' : ''}
                        </div>
                    </div>

                    {/* Tablet/PC: tabela estilo planilha */}
                    <div className="hidden md:block rounded-xl border overflow-hidden shadow-sm" style={{ borderColor: 'var(--color-border)' }}>
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs" style={{ minWidth: 760 }}>
                                <thead>
                                    <tr style={{ backgroundColor: '#1D4ED8' }}>
                                        {['Data', 'Placa', 'Oficina', 'Serviço / observação', 'KM', 'Valor', 'Fotos', ''].map(h => (
                                            <th key={h} className="px-3 py-2.5 text-left font-semibold text-white whitespace-nowrap">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {lista.map((m, idx) => (
                                        <tr key={m.id} className="border-t transition-colors hover:bg-blue-50/30" style={{ borderColor: 'var(--color-border)', backgroundColor: idx % 2 === 0 ? 'white' : '#F9FAFB' }}>
                                            <td className="px-3 py-2.5 font-data whitespace-nowrap" style={{ color: 'var(--color-text-primary)' }}>{FMT(m.data_manutencao)}</td>
                                            <td className="px-3 py-2.5 font-data font-semibold whitespace-nowrap" style={{ color: 'var(--color-text-primary)' }}>{m.placa}</td>
                                            <td className="px-3 py-2.5 font-semibold" style={{ color: 'var(--color-text-primary)', maxWidth: 180 }}><span className="block truncate" title={m.oficina}>{m.oficina}</span></td>
                                            <td className="px-3 py-2.5" style={{ maxWidth: 260 }}>
                                                <span className="block truncate" style={{ color: 'var(--color-text-primary)' }} title={m.servico}>{m.servico}</span>
                                                {m.observacao && <span className="block truncate" style={{ color: 'var(--color-muted-foreground)' }} title={m.observacao}>{m.observacao}</span>}
                                            </td>
                                            <td className="px-3 py-2.5 font-data whitespace-nowrap">{m.km != null ? Number(m.km).toLocaleString('pt-BR') : '—'}</td>
                                            <td className="px-3 py-2.5 font-data font-bold whitespace-nowrap" style={{ color: '#7C3AED' }}>{BRL(m.valor)}</td>
                                            <td className="px-3 py-2.5 whitespace-nowrap" style={{ color: 'var(--color-muted-foreground)' }}>{(m.fotos_urls || []).length > 0 ? `📷 ${(m.fotos_urls || []).length}` : '—'}</td>
                                            <td className="px-3 py-2.5 whitespace-nowrap">
                                                <div className="flex items-center gap-0.5">
                                                    <button onClick={() => setVer(m)} className="p-1.5 rounded-lg hover:bg-gray-100" title="Visualizar"><AppIcon name="Eye" size={14} color="var(--color-muted-foreground)" /></button>
                                                    <button onClick={() => abrirEdit(m)} className="p-1.5 rounded-lg hover:bg-gray-100" title="Editar"><AppIcon name="Pencil" size={14} color="var(--color-muted-foreground)" /></button>
                                                    <button onClick={() => excluir(m)} className="p-1.5 rounded-lg hover:bg-red-50" title="Excluir"><AppIcon name="Trash2" size={14} color="#DC2626" /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {ver && <ModalVisualizarManutencao semImprimir m={ver} onClose={() => setVer(null)} onEditar={m => { setVer(null); abrirEdit(m); }} onExcluir={m => { setVer(null); excluir(m); }} />}
            {modal && (
                <ModalManutencao titulo={modal.id ? 'Editar manutenção' : 'Nova manutenção'} inicial={modal.inicial} veiculos={veiculos}
                    oficinas={oficinas} servicos={servicos} onSalvar={salvar} onClose={() => setModal(null)} showToast={showToast} rascunhoKey={rascunhoKey} />
            )}
            <Toast toast={toast} />
            {ConfirmDialog}
        </div>
    );
}
