import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useToast } from 'hooks/useToast';
import { fetchManutencoesMotorista, createManutencaoMotorista, updateManutencaoMotorista, deleteManutencaoMotorista, fetchCatalogoManutencao } from 'services/manutencoesMotoristaService';
import { AppIcon, Toast, useConfirm, FiltroMesPeriodo, useFiltroMesPeriodo } from 'components';
import ModalManutencao from './ModalManutencao';
import FotosManutencao from './FotosManutencao';
import ModalVisualizarManutencao from './ModalVisualizarManutencao';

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

            {loading ? (
                <div className="flex justify-center py-10"><div className="animate-spin h-7 w-7 rounded-full border-4" style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }} /></div>
            ) : lista.length === 0 ? (
                <div className="bg-white rounded-xl border p-8 flex flex-col items-center gap-2" style={{ borderColor: 'var(--color-border)' }}>
                    <AppIcon name="Wrench" size={28} color="var(--color-muted-foreground)" />
                    <span className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Nenhuma manutenção no período</span>
                </div>
            ) : lista.map(m => (
                <div key={m.id} className="bg-white rounded-xl border p-4 shadow-sm" style={{ borderColor: 'var(--color-border)' }}>
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <p className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>{m.oficina}</p>
                            <p className="text-xs mt-0.5" style={{ color: 'var(--color-muted-foreground)' }}>
                                {FMT(m.data_manutencao)} · <span className="font-data">{m.placa}</span>{m.km != null ? ` · ${Number(m.km).toLocaleString('pt-BR')} km` : ''}
                            </p>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                            <p className="text-base font-bold font-data text-purple-600">{BRL(m.valor)}</p>
                            <button onClick={() => setVer(m)} className="p-1.5 rounded-lg hover:bg-gray-100" title="Visualizar"><AppIcon name="Eye" size={14} color="var(--color-muted-foreground)" /></button>
                            <button onClick={() => abrirEdit(m)} className="p-1.5 rounded-lg hover:bg-gray-100" title="Editar"><AppIcon name="Pencil" size={14} color="var(--color-muted-foreground)" /></button>
                            <button onClick={() => excluir(m)} className="p-1.5 rounded-lg hover:bg-red-50" title="Excluir"><AppIcon name="Trash2" size={14} color="#DC2626" /></button>
                        </div>
                    </div>
                    <p className="text-sm mt-2 p-2 rounded-lg bg-gray-50" style={{ color: 'var(--color-text-primary)' }}>{m.servico}{m.observacao ? <span className="block text-xs mt-1" style={{ color: 'var(--color-muted-foreground)' }}>{m.observacao}</span> : null}</p>
                    {(m.fotos_urls || []).length > 0 && <div className="mt-2"><FotosManutencao fotos={m.fotos_urls} /></div>}
                </div>
            ))}

            {ver && <ModalVisualizarManutencao semImprimir m={ver} onClose={() => setVer(null)} onEditar={m => { setVer(null); abrirEdit(m); }} />}
            {modal && (
                <ModalManutencao titulo={modal.id ? 'Editar manutenção' : 'Nova manutenção'} inicial={modal.inicial} veiculos={veiculos}
                    oficinas={oficinas} servicos={servicos} onSalvar={salvar} onClose={() => setModal(null)} showToast={showToast} />
            )}
            <Toast toast={toast} />
            {ConfirmDialog}
        </div>
    );
}
