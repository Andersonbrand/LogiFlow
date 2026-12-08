import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { fetchEmpresas, fetchFretesTabelaCidades, createFreteTabelaCidade, updateFreteTabelaCidade, deleteFreteTabelaCidade } from 'services/carretas';
import { useToast } from 'hooks/useToast';
import { useConfirm, AppIcon as Icon, Button, Toast, PrettySelect, SearchInput } from 'components';
import { inputCls, inputStyle } from '../../utils/constants';
import { BRL } from '../../utils/helpers';

const TIPOS = [
    { value: 'carreta',  label: 'Carretas',  cor: '#2563EB' },
    { value: 'caminhao', label: 'Caminhões', cor: '#D97706' },
];
const VAZIO = { veiculo_tipo: 'carreta', empresa: '', cidade: '', km_ida_volta: '', valor_final: '', observacao: '' };

/** Tabela de frete por cidade — KM de ida e volta + valor final, para carretas e caminhões. */
export default function TabelaCidades({ isAdmin }) {
    const { toast, showToast } = useToast();
    const { confirm, ConfirmDialog } = useConfirm();
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filtroTipo, setFiltroTipo] = useState('');
    const [busca, setBusca] = useState('');
    const [form, setForm] = useState(null); // null = fechado; {id?, ...campos}
    const [saving, setSaving] = useState(false);
    const [empresas, setEmpresas] = useState([]);
    const [filtroEmpresa, setFiltroEmpresa] = useState('');
    useEffect(() => { fetchEmpresas().then(l => setEmpresas([...new Set((l || []).map(e => e.nome).filter(Boolean))])).catch(() => {}); }, []);

    const load = useCallback(async () => {
        try { setRows(await fetchFretesTabelaCidades()); }
        catch (e) { showToast('Erro ao carregar (rode a migration 20261128 no Supabase?): ' + e.message, 'error'); }
        finally { setLoading(false); }
    }, []); // eslint-disable-line
    useEffect(() => { load(); }, [load]);

    const filtradas = useMemo(() => rows.filter(r =>
        (!filtroTipo || r.veiculo_tipo === filtroTipo) &&
        (!filtroEmpresa || (filtroEmpresa === '__sem__' ? !r.empresa : r.empresa === filtroEmpresa)) &&
        (!busca.trim() || r.cidade.toLowerCase().includes(busca.toLowerCase()))
    ), [rows, filtroTipo, filtroEmpresa, busca]);

    const salvar = async () => {
        if (!form.cidade.trim()) { showToast('Informe a cidade', 'error'); return; }
        if (!(Number(form.valor_final) > 0)) { showToast('Informe o valor final', 'error'); return; }
        setSaving(true);
        try {
            const payload = {
                veiculo_tipo: form.veiculo_tipo,
                empresa: form.empresa?.trim() || null,
                cidade: form.cidade.trim(),
                km_ida_volta: form.km_ida_volta !== '' ? Number(form.km_ida_volta) : null,
                valor_final: Number(form.valor_final),
                observacao: form.observacao?.trim() || null,
            };
            if (form.id) await updateFreteTabelaCidade(form.id, payload);
            else await createFreteTabelaCidade(payload);
            setForm(null);
            await load();
            showToast('Salvo!', 'success');
        } catch (e) { showToast('Erro: ' + e.message, 'error'); }
        finally { setSaving(false); }
    };

    const excluir = async (r) => {
        const ok = await confirm({ title: 'Excluir frete?', message: `${r.cidade} (${r.veiculo_tipo === 'carreta' ? 'carreta' : 'caminhão'}${r.empresa ? ` · ${r.empresa}` : ''}) será removida da tabela. Romaneios já criados não são alterados.`, confirmLabel: 'Excluir', variant: 'danger' });
        if (!ok) return;
        try { await deleteFreteTabelaCidade(r.id); await load(); showToast('Excluído!', 'warning'); }
        catch (e) { showToast('Erro: ' + e.message, 'error'); }
    };

    const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <PrettySelect value={filtroTipo} onChange={e => setFiltroTipo(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" style={inputStyle}>
                        <option value="">Carretas e Caminhões</option>
                        {TIPOS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </PrettySelect>
                    <PrettySelect value={filtroEmpresa} onChange={e => setFiltroEmpresa(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" style={inputStyle}>
                        <option value="">Todas as empresas</option>
                        {empresas.map(n => <option key={n} value={n}>{n}</option>)}
                        <option value="__sem__">Sem empresa (geral)</option>
                    </PrettySelect>
                    <SearchInput value={busca} onChange={setBusca} placeholder="Buscar cidade..." />
                </div>
                {isAdmin && <Button size="sm" iconName="Plus" onClick={() => setForm({ ...VAZIO, veiculo_tipo: filtroTipo || 'carreta' })}>Adicionar Cidade</Button>}
            </div>

            <div className="px-3 py-2 rounded-xl text-xs flex items-center gap-2" style={{ backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', color: '#1E40AF' }}>
                <Icon name="Info" size={13} color="#2563EB" />
                Frete negociado por empresa, veículo e cidade. Pode ser escolhido no romaneio (Modo de cálculo → "Tabela de frete por cidade"): o valor final substitui o cálculo normal. Deixe a empresa em "Todas / geral" para um valor válido para qualquer empresa.
            </div>

            {form && (
                <div className="bg-white rounded-xl border p-4 shadow-sm" style={{ borderColor: 'var(--color-border)' }}>
                    <p className="text-sm font-semibold mb-3" style={{ color: 'var(--color-text-primary)' }}>{form.id ? 'Editar frete' : 'Novo frete por empresa / veículo'}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                        <div>
                            <label className="block text-xs font-medium mb-1">Empresa</label>
                            <PrettySelect value={form.empresa || ''} onChange={e => set('empresa', e.target.value)} className={inputCls} style={inputStyle}>
                                <option value="">Todas / geral</option>
                                {empresas.map(n => <option key={n} value={n}>{n}</option>)}
                                {form.empresa && !empresas.includes(form.empresa) && <option value={form.empresa}>{form.empresa}</option>}
                            </PrettySelect>
                        </div>
                        <div>
                            <label className="block text-xs font-medium mb-1">Veículo</label>
                            <PrettySelect value={form.veiculo_tipo} onChange={e => set('veiculo_tipo', e.target.value)} className={inputCls} style={inputStyle}>
                                {TIPOS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                            </PrettySelect>
                        </div>
                        <div className="sm:col-span-1">
                            <label className="block text-xs font-medium mb-1">Cidade *</label>
                            <input value={form.cidade} onChange={e => set('cidade', e.target.value)} className={inputCls} style={inputStyle} placeholder="Ex.: Brumado" />
                        </div>
                        <div>
                            <label className="block text-xs font-medium mb-1">KM (ida e volta)</label>
                            <input type="number" min="0" step="0.1" value={form.km_ida_volta} onChange={e => set('km_ida_volta', e.target.value)} className={inputCls} style={inputStyle} />
                        </div>
                        <div>
                            <label className="block text-xs font-medium mb-1">Valor final (R$) *</label>
                            <input type="number" min="0" step="0.01" value={form.valor_final} onChange={e => set('valor_final', e.target.value)} className={inputCls} style={inputStyle} />
                        </div>
                        <div className="sm:col-span-5">
                            <label className="block text-xs font-medium mb-1">Observação</label>
                            <input value={form.observacao || ''} onChange={e => set('observacao', e.target.value)} className={inputCls} style={inputStyle} />
                        </div>
                    </div>
                    <div className="flex gap-2 justify-end mt-3">
                        <button onClick={() => setForm(null)} className="px-4 py-2 rounded-lg border text-sm" style={{ borderColor: 'var(--color-border)' }}>Cancelar</button>
                        <Button size="sm" iconName={saving ? 'Loader' : 'Check'} disabled={saving} onClick={salvar}>{saving ? 'Salvando...' : 'Salvar'}</Button>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-xl border shadow-sm overflow-x-auto" style={{ borderColor: 'var(--color-border)' }}>
                <table className="w-full text-sm min-w-[680px]">
                    <thead className="text-xs border-b" style={{ backgroundColor: '#F8FAFC', borderColor: 'var(--color-border)' }}>
                        <tr>
                            <th className="px-4 py-3 text-left font-semibold">Empresa</th>
                            <th className="px-4 py-3 text-left font-semibold">Veículo</th>
                            <th className="px-4 py-3 text-left font-semibold">Cidade</th>
                            <th className="px-4 py-3 text-right font-semibold">KM ida e volta</th>
                            <th className="px-4 py-3 text-right font-semibold">Valor final</th>
                            {isAdmin && <th className="px-4 py-3 text-center font-semibold w-24">Ações</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan={6} className="text-center py-10 text-sm">Carregando...</td></tr>
                        ) : filtradas.length === 0 ? (
                            <tr><td colSpan={6} className="text-center py-10 text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Nenhuma cidade cadastrada.</td></tr>
                        ) : filtradas.map(r => {
                            const t = TIPOS.find(x => x.value === r.veiculo_tipo) || TIPOS[0];
                            return (
                                <tr key={r.id} className="border-t hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>
                                    <td className="px-4 py-3 text-sm font-medium">{r.empresa || <span className="text-xs font-normal" style={{ color: 'var(--color-muted-foreground)' }}>Todas / geral</span>}</td>
                                    <td className="px-4 py-3"><span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: t.cor + '20', color: t.cor }}>{t.label}</span></td>
                                    <td className="px-4 py-3 font-medium">{r.cidade}{r.observacao && <span className="block text-xs font-normal" style={{ color: 'var(--color-muted-foreground)' }}>{r.observacao}</span>}</td>
                                    <td className="px-4 py-3 text-right font-mono text-xs">{r.km_ida_volta != null ? `${Number(r.km_ida_volta).toLocaleString('pt-BR')} km` : '—'}</td>
                                    <td className="px-4 py-3 text-right font-mono font-semibold" style={{ color: t.cor }}>{BRL(r.valor_final)}</td>
                                    {isAdmin && (
                                        <td className="px-4 py-3">
                                            <div className="flex items-center justify-center gap-1">
                                                <button onClick={() => setForm({ ...r, km_ida_volta: r.km_ida_volta ?? '', valor_final: r.valor_final ?? '' })} title="Editar" className="p-1.5 rounded-lg hover:bg-blue-100"><Icon name="Pencil" size={16} color="#2563EB" /></button>
                                                <button onClick={() => excluir(r)} title="Excluir" className="p-1.5 rounded-lg hover:bg-red-100"><Icon name="Trash2" size={16} color="#DC2626" /></button>
                                            </div>
                                        </td>
                                    )}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            <Toast toast={toast} />
            {ConfirmDialog}
        </div>
    );
}
