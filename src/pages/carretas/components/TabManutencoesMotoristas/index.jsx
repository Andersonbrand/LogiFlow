import React, { useState, useEffect, useMemo, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { useToast } from 'hooks/useToast';
import { fetchManutencoesMotorista, updateManutencaoMotorista, deleteManutencaoMotorista, fetchCatalogoManutencao, saveCatalogoManutencao, deleteCatalogoManutencao } from 'services/manutencoesMotoristaService';
import { fetchCarretasVeiculos } from 'services/carretas';
import { fetchCaminhoesPlacas } from 'services/vehicleService';
import ModalManutencao from 'components/ManutencoesMotorista/ModalManutencao';
import FotosManutencao from 'components/ManutencoesMotorista/FotosManutencao';
import ModalVisualizarManutencao from 'components/ManutencoesMotorista/ModalVisualizarManutencao';
import GerenciadorLista from '../TabTrocaOleo/components/GerenciadorLista';
import { AppIcon as Icon, Toast, useConfirm, SearchInput, PrettySelect, FiltroMesPeriodo, useFiltroMesPeriodo, usePagination, PaginationBar } from 'components';
import { BRL } from '../../utils/helpers';

const FMT = d => (d ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('pt-BR') : '—');
const mesAtual = () => new Date().toISOString().slice(0, 7);

/** Gestão — manutenções informadas pelos motoristas (caminhões e carretas). */
export default function TabManutencoesMotoristas({ isAdmin }) {
    const { toast, showToast } = useToast();
    const { confirm, ConfirmDialog } = useConfirm();
    const filtro = useFiltroMesPeriodo(mesAtual());
    const [lista, setLista] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busca, setBusca] = useState('');
    const [origem, setOrigem] = useState('');
    const [oficinas, setOficinas] = useState([]);
    const [servicos, setServicos] = useState([]);
    const [veiculos, setVeiculos] = useState([]);
    const [editando, setEditando] = useState(null);
    const [ver, setVer] = useState(null);
    const [gerenciar, setGerenciar] = useState(null); // 'oficinas' | 'servicos'
    const { inicio, fim } = filtro.intervalo;

    const load = useCallback(async () => {
        setLoading(true);
        try { setLista(await fetchManutencoesMotorista({ dataInicio: inicio || undefined, dataFim: fim || undefined })); }
        catch (e) { showToast('Erro ao carregar (rode a migration 20261128?): ' + e.message, 'error'); }
        finally { setLoading(false); }
    }, [inicio, fim]); // eslint-disable-line
    useEffect(() => { load(); }, [load]);
    const carregarCatalogos = useCallback(async () => {
        const [o, sv, car, cam] = await Promise.all([
            fetchCatalogoManutencao('oficinas').catch(() => []), fetchCatalogoManutencao('servicos').catch(() => []),
            fetchCarretasVeiculos().catch(() => []), fetchCaminhoesPlacas().catch(() => []),
        ]);
        setOficinas(o); setServicos(sv);
        setVeiculos([...(car || []), ...(cam || [])].filter(v => v.placa).map(v => ({ placa: v.placa, modelo: v.modelo || '' })));
    }, []);
    useEffect(() => { carregarCatalogos(); }, [carregarCatalogos]);

    const filtradas = useMemo(() => lista.filter(m => {
        if (origem && m.origem !== origem) return false;
        if (!busca.trim()) return true;
        const q = busca.toLowerCase();
        return (m.placa || '').toLowerCase().includes(q) || (m.oficina || '').toLowerCase().includes(q) || (m.servico || '').toLowerCase().includes(q) || (m.motorista?.name || '').toLowerCase().includes(q) || (m.observacao || '').toLowerCase().includes(q);
    }), [lista, busca, origem]);
    const pag = usePagination(filtradas, 15, [filtradas.length, busca, origem]);
    const total = filtradas.reduce((s, m) => s + Number(m.valor || 0), 0);

    const exportar = () => {
        if (!filtradas.length) { showToast('Nada para exportar', 'error'); return; }
        const rows = [['Data', 'Motorista', 'Frota', 'Placa', 'Oficina', 'KM', 'Serviço realizado', 'Observação', 'Valor (R$)', 'Fotos (links)'],
            ...filtradas.map(m => [FMT(m.data_manutencao), m.motorista?.name || '', m.origem === 'carreta' ? 'Carreta' : 'Caminhão', m.placa, m.oficina, m.km ?? '', m.servico, m.observacao || '', Number(m.valor || 0), (m.fotos_urls || []).join('\n')]),
            ['TOTAL', '', '', '', '', '', '', '', total, '']];
        const ws = XLSX.utils.aoa_to_sheet(rows); ws['!cols'] = [12, 22, 10, 11, 24, 10, 40, 30, 14, 50].map(w => ({ wch: w }));
        const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Manutenções');
        XLSX.writeFile(wb, `manutencoes_motoristas_${inicio || 'todas'}_${fim || ''}.xlsx`);
    };

    const excluir = async m => {
        const ok = await confirm({ title: 'Excluir manutenção?', message: 'Esta ação não pode ser desfeita.', confirmLabel: 'Excluir', variant: 'danger' });
        if (!ok) return;
        try { await deleteManutencaoMotorista(m.id); load(); } catch (e) { showToast('Erro: ' + e.message, 'error'); }
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                    <PrettySelect value={origem} onChange={e => setOrigem(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" style={{ borderColor: 'var(--color-border)' }}>
                        <option value="">Caminhões e carretas</option>
                        <option value="caminhao">Caminhões</option>
                        <option value="carreta">Carretas</option>
                    </PrettySelect>
                    <FiltroMesPeriodo filtro={filtro} />
                    <SearchInput value={busca} onChange={setBusca} placeholder="Placa, oficina, motorista, serviço, observação..." />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {isAdmin && <button onClick={() => setGerenciar('oficinas')} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}><Icon name="Building2" size={14} /> Oficinas</button>}
                    {isAdmin && <button onClick={() => setGerenciar('servicos')} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}><Icon name="Wrench" size={14} /> Serviços</button>}
                    <button onClick={exportar} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>
                        <Icon name="FileDown" size={14} /> Exportar Excel
                    </button>
                </div>
            </div>
            <div className="grid grid-cols-2 gap-3 max-w-md">
                <div className="bg-white rounded-xl border p-3 shadow-sm" style={{ borderColor: 'var(--color-border)' }}><span className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>Registros</span><p className="text-lg font-bold font-data" style={{ color: '#1D4ED8' }}>{filtradas.length}</p></div>
                <div className="bg-white rounded-xl border p-3 shadow-sm" style={{ borderColor: 'var(--color-border)' }}><span className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>Total gasto</span><p className="text-lg font-bold font-data" style={{ color: '#7C3AED' }}>{BRL(total)}</p></div>
            </div>
            <div className="bg-white rounded-xl border shadow-sm overflow-hidden" style={{ borderColor: 'var(--color-border)' }}>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm min-w-[900px]">
                        <thead className="text-xs border-b" style={{ backgroundColor: 'var(--color-muted)', borderColor: 'var(--color-border)', color: 'var(--color-muted-foreground)' }}>
                            <tr>
                                <th className="px-3 py-3 text-left font-medium">Data</th><th className="px-3 py-3 text-left font-medium">Motorista</th>
                                <th className="px-3 py-3 text-left font-medium">Placa</th><th className="px-3 py-3 text-left font-medium">Oficina</th>
                                <th className="px-3 py-3 text-right font-medium">KM</th><th className="px-3 py-3 text-left font-medium">Serviço</th>
                                <th className="px-3 py-3 text-left font-medium">Fotos</th><th className="px-3 py-3 text-right font-medium">Valor</th><th className="px-3 py-3" />
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? <tr><td colSpan={9} className="text-center py-10">Carregando...</td></tr>
                            : filtradas.length === 0 ? <tr><td colSpan={9} className="text-center py-10" style={{ color: 'var(--color-muted-foreground)' }}>Nenhuma manutenção no período.</td></tr>
                            : pag.pageItems.map(m => (
                                <tr key={m.id} className="border-t hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>
                                    <td className="px-3 py-3 text-xs">{FMT(m.data_manutencao)}</td>
                                    <td className="px-3 py-3">{m.motorista?.name || '—'}<span className="block text-[10px]" style={{ color: 'var(--color-muted-foreground)' }}>{m.origem === 'carreta' ? 'Carreta' : 'Caminhão'}</span></td>
                                    <td className="px-3 py-3 font-data text-xs">{m.placa}</td>
                                    <td className="px-3 py-3">{m.oficina}</td>
                                    <td className="px-3 py-3 text-right font-data text-xs">{m.km != null ? Number(m.km).toLocaleString('pt-BR') : '—'}</td>
                                    <td className="px-3 py-3 text-xs max-w-[320px]">{m.servico}{m.observacao && <span className="block text-[11px]" style={{ color: 'var(--color-muted-foreground)' }}>{m.observacao}</span>}</td>
                                    <td className="px-3 py-3"><FotosManutencao fotos={m.fotos_urls} tamanho={36} /></td>
                                    <td className="px-3 py-3 text-right font-data font-semibold" style={{ color: '#7C3AED' }}>{BRL(m.valor)}</td>
                                    <td className="px-3 py-3 whitespace-nowrap"><button onClick={() => setVer(m)} title="Visualizar / imprimir" className="p-1.5 rounded-lg hover:bg-gray-100"><Icon name="Eye" size={14} color="#475569" /></button>{isAdmin && <><button onClick={() => setEditando(m)} title="Editar" className="p-1.5 rounded-lg hover:bg-blue-100"><Icon name="Pencil" size={14} color="#2563EB" /></button><button onClick={() => excluir(m)} title="Excluir" className="p-1.5 rounded-lg hover:bg-red-100"><Icon name="Trash2" size={14} color="#DC2626" /></button></>}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <PaginationBar page={pag.page} setPage={pag.setPage} totalPages={pag.totalPages} totalItems={pag.totalItems} pageSize={pag.pageSize} />
            </div>
            {ver && <ModalVisualizarManutencao m={ver} onClose={() => setVer(null)} onEditar={isAdmin ? (m => { setVer(null); setEditando(m); }) : undefined} />}
            {editando && (
                <ModalManutencao titulo={`Editar manutenção — ${editando.motorista?.name || 'motorista'}`} inicial={editando} veiculos={veiculos} oficinas={oficinas} servicos={servicos}
                    showToast={showToast} onClose={() => setEditando(null)}
                    onSalvar={async (payload) => { await updateManutencaoMotorista(editando.id, payload); showToast('Manutenção atualizada!', 'success'); setEditando(null); load(); }} />
            )}
            {gerenciar && (
                <GerenciadorLista titulo={gerenciar === 'oficinas' ? 'Oficinas cadastradas' : 'Serviços cadastrados'} icone={gerenciar === 'oficinas' ? 'Building2' : 'Wrench'}
                    campos={[{ key: 'nome', label: gerenciar === 'oficinas' ? 'Nome da oficina' : 'Serviço', placeholder: gerenciar === 'oficinas' ? 'Ex.: Paraná Diesel' : 'Ex.: Troca de pastilhas de freio', obrigatorio: true }]}
                    itens={gerenciar === 'oficinas' ? oficinas : servicos} vazio={gerenciar === 'oficinas' ? 'Nenhuma oficina cadastrada.' : 'Nenhum serviço cadastrado.'}
                    rotulo={i => i.nome} confirm={confirm} showToast={showToast}
                    onSalvar={async (it) => { await saveCatalogoManutencao(gerenciar, it); await carregarCatalogos(); }}
                    onExcluir={async it => { await deleteCatalogoManutencao(gerenciar, it); await carregarCatalogos(); }} onClose={() => setGerenciar(null)} />
            )}
            <Toast toast={toast} />
            {ConfirmDialog}
        </div>
    );
}
