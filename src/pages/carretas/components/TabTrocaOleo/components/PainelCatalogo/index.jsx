import React, { useState, useMemo, useEffect, useCallback } from 'react';

import { AppIcon as Icon, PrettySelect, SearchInput, Field } from 'components';
import {
    saveOleoCatalogoItem, deleteOleoCatalogoItem, TIPOS_CATALOGO, UNIDADES_PADRAO,
    fetchOleoMarcas, fetchOleoUnidades, useSistemasOleo, saveOleoSistema, deleteOleoSistema, saveOleoMarca, deleteOleoMarca, saveOleoUnidade, deleteOleoUnidade,
} from 'services/oleoService';

import { inputCls, inputStyle } from '../../../../utils/constants';
import GerenciadorLista from '../GerenciadorLista';

const VAZIO = { nome: '', marca: '', tipo: 'oleo', sistema: 'motor', unidade: 'L' };

// ─── Painel: cadastro de óleos e aditivos (nome, marca, tipo, sistema) ───────
export default function PainelCatalogo({ catalogo, showToast, confirm, onChanged }) {
    const [filtroTipo, setFiltroTipo] = useState('');
    const [busca, setBusca] = useState('');
    const [form, setForm] = useState(null);
    const [salvando, setSalvando] = useState(false);
    const [marcas, setMarcas] = useState([]);
    const [unidades, setUnidades] = useState([]);
    const [gerenciar, setGerenciar] = useState(null); // 'marcas' | 'unidades' | 'sistemas'
    const { sistemas: SISTEMAS_OLEO, reloadSistemas } = useSistemasOleo();
    const nomeSistema = id => (id === 'todos' ? 'Todos os sistemas' : (SISTEMAS_OLEO.find(s => s.id === id)?.label || id));

    const carregarListas = useCallback(async () => {
        try { setMarcas(await fetchOleoMarcas()); } catch { setMarcas([]); }
        try { const u = await fetchOleoUnidades(); setUnidades(u.length ? u : UNIDADES_PADRAO); } catch { setUnidades(UNIDADES_PADRAO); }
    }, []);
    useEffect(() => { carregarListas(); }, [carregarListas]);

    // marcas/unidades já usadas em itens antigos continuam aparecendo no seletor ao editar
    const opcoesMarca = useMemo(() => { const n = new Set(marcas.map(m => m.nome)); catalogo.forEach(o => o.marca && n.add(o.marca)); return [...n].sort((a, b) => a.localeCompare(b)); }, [marcas, catalogo]);
    const opcoesUnidade = useMemo(() => { const m = new Map(unidades.map(u => [u.sigla, u])); catalogo.forEach(o => o.unidade && !m.has(o.unidade) && m.set(o.unidade, { sigla: o.unidade, nome: o.unidade })); return [...m.values()]; }, [unidades, catalogo]);

    const lista = useMemo(() => catalogo.filter(o =>
        (!filtroTipo || (o.tipo || 'oleo') === filtroTipo) &&
        (!busca.trim() || `${o.nome} ${o.marca || ''}`.toLowerCase().includes(busca.toLowerCase()))
    ), [catalogo, filtroTipo, busca]);

    const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

    const salvar = async () => {
        if (!form.nome.trim()) { showToast('Informe o nome (ex.: 15W40 motor diesel)', 'error'); return; }
        setSalvando(true);
        try {
            await saveOleoCatalogoItem({ ...form, unidade: form.unidade || (form.tipo === 'aditivo' ? 'un' : 'L') });
            showToast('Salvo no catálogo!', 'success');
            setForm(null); onChanged();
        } catch (e) { showToast('Erro: ' + e.message + (/column|tipo|marca/i.test(e.message) ? ' (rode a migration 20261128)' : ''), 'error'); }
        finally { setSalvando(false); }
    };

    const excluir = async (o) => {
        const ok = await confirm({ title: `Excluir "${o.nome}"?`, message: 'O item sai do catálogo. Trocas e planos já registrados mantêm o texto salvo.', confirmLabel: 'Excluir', variant: 'danger' });
        if (!ok) return;
        try { await deleteOleoCatalogoItem(o.id); onChanged(); showToast('Item excluído', 'warning'); }
        catch (e) { showToast('Erro: ' + e.message, 'error'); }
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    <PrettySelect value={filtroTipo} onChange={e => setFiltroTipo(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" style={inputStyle}>
                        <option value="">Óleos e aditivos</option>
                        {TIPOS_CATALOGO.map(t => <option key={t.id} value={t.id}>{t.label}s</option>)}
                    </PrettySelect>
                    <SearchInput value={busca} onChange={setBusca} placeholder="Nome ou marca..." />
                </div>
                <button onClick={() => setForm({ ...VAZIO })} className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white" style={{ backgroundColor: 'var(--color-primary)' }}>
                    <Icon name="Plus" size={15} color="#fff" /> Novo óleo / aditivo
                </button>
            </div>

            {form && (
                <div className="bg-white rounded-xl border p-4 shadow-sm" style={{ borderColor: 'var(--color-border)' }}>
                    <p className="text-sm font-semibold mb-3" style={{ color: 'var(--color-text-primary)' }}>{form.id ? 'Editar item' : 'Novo item do catálogo'}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                        <Field label="Tipo">
                            <PrettySelect value={form.tipo} onChange={e => setForm(f => ({ ...f, tipo: e.target.value, unidade: e.target.value === 'aditivo' ? 'un' : 'L' }))} className={inputCls} style={inputStyle}>
                                {TIPOS_CATALOGO.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                            </PrettySelect>
                        </Field>
                        <Field label="Nome" required className="sm:col-span-2"><input value={form.nome} onChange={e => set('nome', e.target.value)} className={inputCls} style={inputStyle} placeholder="Ex.: 15W40 (motor diesel)" /></Field>
                        <Field label="Marca">
                            <div className="flex gap-1.5">
                                <PrettySelect value={form.marca || ''} onChange={e => set('marca', e.target.value)} className={inputCls} style={inputStyle}>
                                    <option value="">Sem marca</option>
                                    {opcoesMarca.map(m => <option key={m} value={m}>{m}</option>)}
                                </PrettySelect>
                                <button type="button" onClick={() => setGerenciar('marcas')} title="Criar, editar ou excluir marcas" className="px-2.5 rounded-lg border hover:bg-gray-50 flex-shrink-0" style={{ borderColor: 'var(--color-border)' }}><Icon name="Settings2" size={15} color="var(--color-primary)" /></button>
                            </div>
                        </Field>
                        <Field label="Unidade de medida">
                            <div className="flex gap-1.5">
                                <PrettySelect value={form.unidade} onChange={e => set('unidade', e.target.value)} className={inputCls} style={inputStyle}>
                                    {opcoesUnidade.map(u => <option key={u.sigla} value={u.sigla}>{u.nome && u.nome !== u.sigla ? `${u.nome} (${u.sigla})` : u.sigla}</option>)}
                                </PrettySelect>
                                <button type="button" onClick={() => setGerenciar('unidades')} title="Criar, editar ou excluir unidades" className="px-2.5 rounded-lg border hover:bg-gray-50 flex-shrink-0" style={{ borderColor: 'var(--color-border)' }}><Icon name="Settings2" size={15} color="var(--color-primary)" /></button>
                            </div>
                        </Field>
                        <Field label="Sistema" className="sm:col-span-2">
                            <div className="flex gap-1.5">
                                <PrettySelect value={form.sistema} onChange={e => set('sistema', e.target.value)} className={inputCls} style={inputStyle}>
                                    {SISTEMAS_OLEO.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                                    <option value="todos">Todos os sistemas</option>
                                </PrettySelect>
                                <button type="button" onClick={() => setGerenciar('sistemas')} title="Criar, editar ou excluir sistemas (ex.: Graxa)" className="px-2.5 rounded-lg border hover:bg-gray-50 flex-shrink-0" style={{ borderColor: 'var(--color-border)' }}><Icon name="SlidersHorizontal" size={15} /></button>
                            </div>
                        </Field>
                    </div>
                    <div className="flex gap-2 justify-end mt-3">
                        <button onClick={() => setForm(null)} className="px-4 py-2 rounded-lg border text-sm" style={{ borderColor: 'var(--color-border)' }}>Cancelar</button>
                        <button onClick={salvar} disabled={salvando} className="px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-60" style={{ backgroundColor: 'var(--color-primary)' }}>{salvando ? 'Salvando...' : 'Salvar'}</button>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-xl border shadow-sm overflow-x-auto" style={{ borderColor: 'var(--color-border)' }}>
                <table className="w-full text-sm min-w-[560px]">
                    <thead className="text-xs border-b" style={{ backgroundColor: '#F8FAFC', borderColor: 'var(--color-border)' }}>
                        <tr>
                            <th className="px-4 py-3 text-left font-semibold">Tipo</th><th className="px-4 py-3 text-left font-semibold">Nome</th>
                            <th className="px-4 py-3 text-left font-semibold">Marca</th><th className="px-4 py-3 text-left font-semibold">Sistema</th>
                            <th className="px-4 py-3 text-center font-semibold w-24">Ações</th>
                        </tr>
                    </thead>
                    <tbody>
                        {lista.length === 0 ? (
                            <tr><td colSpan={5} className="text-center py-10" style={{ color: 'var(--color-muted-foreground)' }}>Nenhum item cadastrado.</td></tr>
                        ) : lista.map(o => {
                            const adit = (o.tipo || 'oleo') === 'aditivo';
                            return (
                                <tr key={o.id} className="border-t hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>
                                    <td className="px-4 py-3"><span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: adit ? '#EDE9FE' : '#DBEAFE', color: adit ? '#6D28D9' : '#1D4ED8' }}>{adit ? 'Aditivo' : 'Óleo'}</span></td>
                                    <td className="px-4 py-3 font-medium">{o.nome}</td>
                                    <td className="px-4 py-3">{o.marca || <span style={{ color: 'var(--color-muted-foreground)' }}>—</span>}</td>
                                    <td className="px-4 py-3 text-xs">{nomeSistema(o.sistema)} <span style={{ color: 'var(--color-muted-foreground)' }}>· {o.unidade || 'L'}</span></td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-center gap-1">
                                            <button onClick={() => setForm({ ...o, marca: o.marca || '', tipo: o.tipo || 'oleo', unidade: o.unidade || 'L' })} title="Editar" className="p-1.5 rounded-lg hover:bg-blue-100"><Icon name="Pencil" size={15} color="#2563EB" /></button>
                                            <button onClick={() => excluir(o)} title="Excluir" className="p-1.5 rounded-lg hover:bg-red-100"><Icon name="Trash2" size={15} color="#DC2626" /></button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            {gerenciar === 'marcas' && (
                <GerenciadorLista titulo="Marcas de óleos e aditivos" icone="Tag" campos={[{ key: 'nome', label: 'Nome da marca', placeholder: 'Ex.: Ipiranga, Shell, Petronas...', obrigatorio: true }]}
                    itens={marcas} vazio="Nenhuma marca cadastrada." rotulo={m => m.nome} confirm={confirm} showToast={showToast}
                    onSalvar={async (m, antigo) => { await saveOleoMarca(m, antigo?.nome); await carregarListas(); onChanged(); }}
                    onExcluir={async m => { await deleteOleoMarca(m); await carregarListas(); onChanged(); }} onClose={() => setGerenciar(null)} />
            )}
            {gerenciar === 'sistemas' && (
                <GerenciadorLista titulo="Sistemas de óleo e graxa" icone="Droplet"
                    campos={[
                        { key: 'label', label: 'Nome do sistema', placeholder: 'Ex.: Graxa, Cubo de roda...', obrigatorio: true },
                        { key: 'intervaloKm', label: 'Intervalo padrão (km)', placeholder: 'Ex.: 5000' },
                        { key: 'intervaloDias', label: 'Intervalo padrão (dias)', placeholder: 'Ex.: 90' },
                    ]}
                    itens={SISTEMAS_OLEO.map(s => ({ ...s, intervaloKm: String(s.intervaloKm), intervaloDias: String(s.intervaloDias) }))}
                    vazio="Nenhum sistema cadastrado (rode a migration 20261201)." rotulo={s => `${s.label} · ${s.intervaloKm} km / ${s.intervaloDias} dias`}
                    avisoExcluir="Só é possível excluir um sistema que não está em uso (catálogo, planos, trocas ou requisições). Para mudar o nome, use Editar."
                    confirm={confirm} showToast={showToast}
                    onSalvar={async (s) => { await saveOleoSistema({ ...s, intervaloKm: s.intervaloKm || 0, intervaloDias: s.intervaloDias || 0 }, SISTEMAS_OLEO); await reloadSistemas(); onChanged(); }}
                    onExcluir={async s => { await deleteOleoSistema(s); await reloadSistemas(); onChanged(); }} onClose={() => setGerenciar(null)} />
            )}
            {gerenciar === 'unidades' && (
                <GerenciadorLista titulo="Unidades de medida" icone="Ruler" campos={[{ key: 'sigla', label: 'Sigla', placeholder: 'Ex.: L, un, galão', obrigatorio: true }, { key: 'nome', label: 'Nome', placeholder: 'Ex.: Litros' }]}
                    itens={unidades.filter(u => !String(u.id).startsWith('pad-'))} vazio="Nenhuma unidade cadastrada (rode a migration 20261129b)." rotulo={u => (u.nome && u.nome !== u.sigla ? `${u.sigla} — ${u.nome}` : u.sigla)} confirm={confirm} showToast={showToast}
                    onSalvar={async (u, antigo) => { await saveOleoUnidade(u, antigo?.sigla); await carregarListas(); onChanged(); }}
                    onExcluir={async u => { await deleteOleoUnidade(u); await carregarListas(); }} onClose={() => setGerenciar(null)} />
            )}
        </div>
    );
}
