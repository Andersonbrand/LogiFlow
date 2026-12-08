import React, { useState, useMemo } from 'react';
import { ModalOverlay, ModalHeader, Field, AppIcon as Icon, Button, PrettySelect, SearchableSelect } from 'components';
<<<<<<< HEAD
import GerenciadorOpcoesGbi from '../GerenciadorOpcoesGbi';
import { categoriasGbi, rotuloPctGbi, usePercentuaisGbi, useOpcoesGbi, STATUS_GBI, UNIDADES_GBI, calcularFreteGbi, detectarCategoriaGbi } from 'services/entregasGbiService';
=======
import { useFormasPagamentoGbi } from 'services/settingsService';
import { categoriasGbi, rotuloPctGbi, usePercentuaisGbi, STATUS_GBI, UNIDADES_GBI, calcularFreteGbi, detectarCategoriaGbi } from 'services/entregasGbiService';
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31

const inputCls = 'w-full px-3 py-2 rounded-lg border text-sm outline-none transition-all focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500';
const inputStyle = { borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' };
const BRL = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const hoje = () => new Date().toISOString().split('T')[0];

let _seq = 0;
const key = () => `gbi-${Date.now()}-${++_seq}`;
const novoItem = () => ({ material_id: '', descricao: '', quantidade: '1', unidade: 'sc', categoria: 'Outros', valor: '', _manual: false });
const novoPedido = () => ({ _key: key(), numero_pedido: '', data_pedido: hoje(), forma_pagamento: '', empresa: '', cliente: '', cidade: 'Guanambi', observacoes: '', itens: [novoItem()] });
const novoMot = () => ({ motorista_id: '', nome: '', placa: '' });

// ─── Linha de material (catálogo de Materiais) ───────────────────────────────
function ItemGbiRow({ item, index, materiais, calc, onUpdate, onRemove }) {
    const mat = materiais.find(m => String(m.id) === String(item.material_id));
    const noCatalogo = !item.material_id || !!mat;
    return (
        <div className="grid grid-cols-12 gap-2 items-start p-3 rounded-xl border" style={{ borderColor: 'var(--color-border)', backgroundColor: index % 2 === 0 ? '#F8FAFC' : '#fff' }}>
            <div className="col-span-12 sm:col-span-1 flex items-center justify-center sm:pt-6">
                <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ backgroundColor: 'var(--color-primary)' }}>{index + 1}</span>
            </div>
            <div className="col-span-12 sm:col-span-3">
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-text-secondary)' }}>Material</label>
                <SearchableSelect value={item.material_id ? String(item.material_id) : ''} placeholder="Buscar material..." emptyLabel="Nenhum material"
                    options={[
                        ...materiais.map(m => ({ value: String(m.id), label: m.nome })),
                        ...(!noCatalogo ? [{ value: String(item.material_id), label: item.descricao || 'Material removido do catálogo' }] : []),
                    ]}
                    onChange={v => {
                        const m = materiais.find(x => String(x.id) === String(v));
                        onUpdate(index, {
                            material_id: v || '', descricao: m?.nome || '', unidade: m?.unidade || item.unidade,
                            ...(item._manual ? {} : { categoria: detectarCategoriaGbi(m?.nome, m?.categoria) }),
                        });
                    }} />
                {!noCatalogo && <p className="text-xs mt-1 text-amber-600">⚠ Material não está mais no catálogo — o valor salvo é mantido.</p>}
            </div>
            <div className="col-span-4 sm:col-span-1">
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-text-secondary)' }}>Qtd</label>
                <input type="number" min="0" step="0.001" value={item.quantidade} onChange={e => onUpdate(index, { quantidade: e.target.value })} className={inputCls} style={inputStyle} />
            </div>
            <div className="col-span-4 sm:col-span-2">
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-text-secondary)' }}>Unid.</label>
                <PrettySelect value={item.unidade} onChange={e => onUpdate(index, { unidade: e.target.value })} className={inputCls} style={inputStyle}>
                    {UNIDADES_GBI.map(u => <option key={u} value={u}>{u}</option>)}
                </PrettySelect>
            </div>
            <div className="col-span-4 sm:col-span-2">
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-text-secondary)' }}>Frete sobre</label>
                <PrettySelect value={item.categoria} onChange={e => onUpdate(index, { categoria: e.target.value, _manual: true })} className={inputCls} style={inputStyle}>
                    {categoriasGbi().map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </PrettySelect>
            </div>
            <div className="col-span-8 sm:col-span-2">
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-text-secondary)' }}>Valor do item (R$)</label>
                <input type="number" min="0" step="0.01" value={item.valor} onChange={e => onUpdate(index, { valor: e.target.value })} className={inputCls} style={inputStyle} placeholder="0,00" />
                <p className="text-xs mt-0.5 font-data font-semibold text-purple-700">Frete {BRL(calc?.frete)}</p>
            </div>
            <div className="col-span-4 sm:col-span-1 flex items-end sm:pt-6">
                <button type="button" onClick={() => onRemove(index)} title="Remover item" className="w-full flex items-center justify-center h-9 rounded-lg border border-red-200 hover:bg-red-50">
                    <Icon name="Trash2" size={16} color="#DC2626" />
                </button>
            </div>
        </div>
    );
}

// ─── Card de pedido (mesmo padrão dos romaneios: cabeçalho recolhível + materiais) ─
<<<<<<< HEAD
function PedidoCardGbi({ pedido, index, materiais, empresas, cidades, formas, onGerenciar, onUpdate, onRemove, podeRemover, defaultAberto }) {
    const [aberto, setAberto] = useState(defaultAberto);
    const pctGbi = usePercentuaisGbi();
    const formasPagamento = formas;
=======
function PedidoCardGbi({ pedido, index, materiais, empresas, onUpdate, onRemove, podeRemover, defaultAberto }) {
    const [aberto, setAberto] = useState(defaultAberto);
    const pctGbi = usePercentuaisGbi();
    const formasPagamento = useFormasPagamentoGbi();
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31
    const calc = useMemo(() => calcularFreteGbi(pedido.itens), [pedido.itens, pctGbi]);
    const patch = p => onUpdate(index, p);
    const setItem = (i, p) => patch({ itens: pedido.itens.map((x, j) => (j === i ? { ...x, ...p } : x)) });
    const rmItem = i => patch({ itens: pedido.itens.length > 1 ? pedido.itens.filter((_, j) => j !== i) : [novoItem()] });
    return (
        <div className="rounded-xl border overflow-hidden" style={{ borderColor: '#C4B5FD' }}>
            <div className="w-full flex items-center justify-between gap-2" style={{ backgroundColor: '#FAF5FF' }}>
                <button type="button" onClick={() => setAberto(v => !v)} className="flex-1 min-w-0 px-4 py-3 flex items-center gap-2 text-left">
                    <Icon name={aberto ? 'ChevronUp' : 'ChevronDown'} size={14} color="#7C3AED" />
                    <p className="text-xs font-semibold text-purple-700 truncate">
                        📦 Pedido {index + 1}{pedido.numero_pedido ? ` — Nº ${pedido.numero_pedido}` : ''}{!aberto && pedido.cliente ? ` — ${pedido.cliente}` : ''}
                    </p>
                    {!aberto && calc.valorTotal > 0 && <span className="ml-auto text-xs font-data font-semibold text-purple-700">Frete {BRL(calc.freteTotal)}</span>}
                </button>
                {podeRemover && (
                    <button type="button" onClick={() => onRemove(index)} title="Excluir pedido" className="p-2 mr-2 rounded hover:bg-red-50"><Icon name="Trash2" size={14} color="#DC2626" /></button>
                )}
            </div>
            {aberto && (
                <div className="p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <Field label="Empresa" required>
                            <SearchableSelect value={pedido.empresa} onChange={v => patch({ empresa: v || '' })} allowCustom
                                options={empresas.map(n => ({ value: n, label: n }))} placeholder="Empresa do pedido..." emptyLabel="Selecione a empresa" />
                        </Field>
                        <Field label="Nº do pedido" required><input value={pedido.numero_pedido} onChange={e => patch({ numero_pedido: e.target.value })} className={inputCls} style={inputStyle} placeholder="Ex: 43601" /></Field>
                        <Field label="Cliente"><input value={pedido.cliente} onChange={e => patch({ cliente: e.target.value })} className={inputCls} style={inputStyle} placeholder="Nome do cliente" /></Field>
<<<<<<< HEAD
                        <Field label="Cidade / bairro">
                            <div className="flex gap-1.5">
                                <PrettySelect value={pedido.cidade || ''} onChange={e => patch({ cidade: e.target.value })} className={inputCls} style={inputStyle}>
                                    <option value="">Selecione...</option>
                                    {cidades.map(c => <option key={c} value={c}>{c}</option>)}
                                    {pedido.cidade && !cidades.includes(pedido.cidade) && <option value={pedido.cidade}>{pedido.cidade} (fora da lista)</option>}
                                </PrettySelect>
                                <button type="button" onClick={() => onGerenciar('cidade')} title="Criar, editar ou excluir cidades/bairros" className="px-2.5 rounded-lg border hover:bg-gray-50 flex-shrink-0" style={{ borderColor: 'var(--color-border)' }}><Icon name="SlidersHorizontal" size={15} /></button>
                            </div>
                        </Field>
                        <Field label="Data do pedido"><input type="date" value={pedido.data_pedido || ''} onChange={e => patch({ data_pedido: e.target.value })} className={inputCls} style={inputStyle} /></Field>
                        <Field label="Forma de pagamento">
                            <div className="flex gap-1.5">
                                <PrettySelect value={pedido.forma_pagamento || ''} onChange={e => patch({ forma_pagamento: e.target.value })} className={inputCls} style={inputStyle}>
                                    <option value="">Selecione...</option>
                                    {formasPagamento.map(f => <option key={f} value={f}>{f}</option>)}
                                    {pedido.forma_pagamento && !formasPagamento.includes(pedido.forma_pagamento) && <option value={pedido.forma_pagamento}>{pedido.forma_pagamento} (removida da lista)</option>}
                                </PrettySelect>
                                <button type="button" onClick={() => onGerenciar('forma_pagamento')} title="Criar, editar ou excluir formas de pagamento" className="px-2.5 rounded-lg border hover:bg-gray-50 flex-shrink-0" style={{ borderColor: 'var(--color-border)' }}><Icon name="SlidersHorizontal" size={15} /></button>
                            </div>
=======
                        <Field label="Cidade / bairro"><input value={pedido.cidade} onChange={e => patch({ cidade: e.target.value })} className={inputCls} style={inputStyle} /></Field>
                        <Field label="Data do pedido"><input type="date" value={pedido.data_pedido || ''} onChange={e => patch({ data_pedido: e.target.value })} className={inputCls} style={inputStyle} /></Field>
                        <Field label="Forma de pagamento">
                            <PrettySelect value={pedido.forma_pagamento || ''} onChange={e => patch({ forma_pagamento: e.target.value })} className={inputCls} style={inputStyle}>
                                <option value="">Selecione...</option>
                                {formasPagamento.map(f => <option key={f} value={f}>{f}</option>)}
                                {pedido.forma_pagamento && !formasPagamento.includes(pedido.forma_pagamento) && <option value={pedido.forma_pagamento}>{pedido.forma_pagamento} (removida da lista)</option>}
                            </PrettySelect>
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31
                        </Field>
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <label className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>Materiais deste pedido ({pedido.itens.length})</label>
                            <button type="button" onClick={() => patch({ itens: [...pedido.itens, novoItem()] })}
                                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border border-purple-300 hover:bg-purple-50" style={{ color: '#7C3AED' }}>
                                <Icon name="Plus" size={12} /> Adicionar material
                            </button>
                        </div>
                        <div className="space-y-2">
                            {pedido.itens.map((it, i) => <ItemGbiRow key={i} item={it} index={i} materiais={materiais} calc={calc.itens[i]} onUpdate={setItem} onRemove={rmItem} />)}
                        </div>
                    </div>

                    <div className="p-3 rounded-xl bg-purple-600 text-white flex items-center justify-between flex-wrap gap-2">
                        <span className="text-xs sm:text-sm">Pedido: {BRL(calc.valorTotal)} · Cimento ({rotuloPctGbi('Cimento')}) {BRL(calc.freteCimento)} · Demais ({rotuloPctGbi('Outros')}) {BRL(calc.freteOutros)}</span>
                        <span className="text-base font-bold font-data">💰 {BRL(calc.freteTotal)} de frete</span>
                    </div>

                    <Field label="Observação do pedido"><textarea rows={2} value={pedido.observacoes} onChange={e => patch({ observacoes: e.target.value })} className={inputCls} style={inputStyle} placeholder="Alguma observação sobre este pedido..." /></Field>
                </div>
            )}
        </div>
    );
}

/**
 * Modal de Entrega em GBI — mesmo modelo do romaneio de carretas:
 *   Bloco 1: dados da entrega · Bloco 2: motoristas e placas (só caminhões) · Bloco 3: pedidos + materiais.
 * Um lançamento = UM pedido; quantos materiais forem adicionados ficam todos dentro dele.
 */
<<<<<<< HEAD
export default function ModalEntregaGbi({ grupo = [], motoristas, placas, materiais, empresas = [], onClose, onSave, confirm, showToast }) {
    const { opcoes, reload: recarregarOpcoes, cidades, formas } = useOpcoesGbi();
    const [gerenciar, setGerenciar] = useState(null); // 'status' | 'cidade' | 'forma_pagamento'
=======
export default function ModalEntregaGbi({ grupo = [], motoristas, placas, materiais, empresas = [], onClose, onSave }) {
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31
    const edit = grupo.length > 0;
    const entrega = grupo[0];
    const multiEdit = grupo.length > 1;
    const [form, setForm] = useState(() => ({
        data_entrega: entrega?.data_entrega || hoje(),
        status: entrega?.status || 'Pendente',
        motoristas: (entrega?.motoristas || []).length ? entrega.motoristas : [novoMot()],
    }));
    const [pedidos, setPedidos] = useState(() => (edit ? grupo.map(e => ({
        _key: key(), _id: e.id, _status: e.status, numero_pedido: e.numero_pedido || '', data_pedido: e.data_pedido || '', forma_pagamento: e.forma_pagamento || '', empresa: e.empresa || '', cliente: e.cliente || '', cidade: e.cidade || '',
        observacoes: e.observacoes || '',
        itens: (e.itens || []).length ? e.itens.map(i => ({
            material_id: i.material_id || '', descricao: i.descricao || '', quantidade: String(i.quantidade ?? '1'), unidade: i.unidade || 'sc',
            categoria: i.categoria || 'Outros', valor: String(i.valor ?? ''), _manual: true,
        })) : [novoItem()],
    })) : [novoPedido()]));
    const [saving, setSaving] = useState(false);
    const [erro, setErro] = useState('');

    const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
    const setMot = (i, patch) => setForm(f => ({ ...f, motoristas: f.motoristas.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
    const updPedido = (i, p) => setPedidos(l => l.map((x, j) => (j === i ? { ...x, ...p } : x)));

    const totais = useMemo(() => pedidos.reduce((a, p) => {
        const c = calcularFreteGbi(p.itens); return { valor: a.valor + c.valorTotal, frete: a.frete + c.freteTotal };
    }, { valor: 0, frete: 0 }), [pedidos]);

    const salvar = async () => {
        setErro('');
        for (const [i, p] of pedidos.entries()) {
            if (!p.numero_pedido.trim()) { setErro(`Pedido ${i + 1}: informe o número do pedido`); return; }
            if (!(p.empresa || '').trim()) { setErro(`Pedido ${p.numero_pedido}: selecione a empresa`); return; }
            const itens = p.itens.filter(x => x.descricao.trim() || Number(x.valor) > 0);
            if (!itens.length) { setErro(`Pedido ${p.numero_pedido}: adicione ao menos um material com valor`); return; }
            if (itens.some(x => !x.descricao.trim() || !(Number(x.valor) > 0))) { setErro(`Pedido ${p.numero_pedido}: todo material precisa de nome e valor`); return; }
        }
        const nums = pedidos.map(p => p.numero_pedido.trim());
        if (new Set(nums).size !== nums.length) { setErro('Há números de pedido repetidos neste lançamento'); return; }
        const mots = form.motoristas.filter(m => m.motorista_id || m.nome || m.placa)
            .map(m => ({ motorista_id: m.motorista_id || null, nome: m.nome, placa: (m.placa || '').toUpperCase() }));
        const lista = pedidos.map(p => ({
            ...form, motoristas: mots, _id: p._id,
            status: p._id && multiEdit ? p._status : form.status,
            numero_pedido: p.numero_pedido, data_pedido: p.data_pedido || null, forma_pagamento: p.forma_pagamento || '', empresa: p.empresa, cliente: p.cliente, cidade: p.cidade, observacoes: p.observacoes,
            itens: p.itens.filter(x => x.descricao.trim() || Number(x.valor) > 0).map(({ _manual, ...x }) => ({ ...x, quantidade: Number(x.quantidade) || 0 })),
        }));
        setSaving(true);
        try { await onSave(lista, grupo); }
        catch (e) { setErro(e.message || 'Erro ao salvar'); setSaving(false); }
    };

    return (
        <ModalOverlay xwide onClose={onClose}>
            <ModalHeader title={edit ? (multiEdit ? `Editar lançamento — ${grupo.length} pedidos` : `Editar pedido ${entrega.numero_pedido}`) : 'Nova entrega — Guanambi'} icon="Package" onClose={onClose} />
            <div className="p-5 space-y-5 overflow-y-auto flex-1">
                {/* Bloco 1 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Data da entrega"><input type="date" value={form.data_entrega} onChange={e => set('data_entrega', e.target.value)} className={inputCls} style={inputStyle} /></Field>
                    {!multiEdit && (
                        <Field label="Status">
<<<<<<< HEAD
                            <div className="flex gap-1.5">
                                <PrettySelect value={form.status} onChange={e => set('status', e.target.value)} className={inputCls} style={inputStyle}>
                                    {STATUS_GBI.map(s => <option key={s} value={s}>{s}</option>)}
                                </PrettySelect>
                                <button type="button" onClick={() => setGerenciar('status')} title="Criar, editar ou excluir status" className="px-2.5 rounded-lg border hover:bg-gray-50 flex-shrink-0" style={{ borderColor: 'var(--color-border)' }}><Icon name="SlidersHorizontal" size={15} /></button>
                            </div>
=======
                            <PrettySelect value={form.status} onChange={e => set('status', e.target.value)} className={inputCls} style={inputStyle}>
                                {STATUS_GBI.map(s => <option key={s} value={s}>{s}</option>)}
                            </PrettySelect>
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31
                        </Field>
                    )}
                </div>

                {/* Bloco 2 — só caminhões */}
                <div className="p-4 rounded-xl border" style={{ borderColor: '#BFDBFE', backgroundColor: '#EFF6FF' }}>
                    <div className="flex items-center justify-between mb-3">
                        <p className="text-xs font-semibold text-blue-700">🚚 Motoristas e placas (caminhões)</p>
                        <button type="button" onClick={() => set('motoristas', [...form.motoristas, novoMot()])} className="flex items-center gap-1 text-xs font-medium text-blue-700"><Icon name="Plus" size={12} /> Adicionar</button>
                    </div>
                    <div className="space-y-2">
                        {form.motoristas.map((m, i) => (
                            <div key={i} className="grid grid-cols-1 sm:grid-cols-[1fr_220px_32px] gap-2 items-start">
                                <SearchableSelect value={m.motorista_id} onChange={v => setMot(i, { motorista_id: v, nome: motoristas.find(x => x.id === v)?.name || '' })}
                                    options={motoristas.map(x => ({ value: x.id, label: x.name }))} placeholder="Motorista..." emptyLabel="Nenhum motorista" />
                                <SearchableSelect value={m.placa} onChange={v => setMot(i, { placa: v })} allowCustom
                                    options={placas.map(p => ({ value: p.placa, label: p.modelo ? `${p.placa} — ${p.modelo}` : p.placa }))} placeholder="Placa do caminhão..." emptyLabel="Digite a placa" />
                                <button type="button" onClick={() => set('motoristas', form.motoristas.length > 1 ? form.motoristas.filter((_, j) => j !== i) : [novoMot()])} className="p-2 rounded-lg hover:bg-red-100" title="Remover"><Icon name="Trash2" size={14} color="#DC2626" /></button>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Bloco 3 */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>Pedidos deste lançamento ({pedidos.length})</p>
                    </div>
                    {pedidos.map((p, i) => (
<<<<<<< HEAD
                        <PedidoCardGbi key={p._key} pedido={p} index={i} materiais={materiais} empresas={empresas} cidades={cidades} formas={formas} onGerenciar={setGerenciar} onUpdate={updPedido}
=======
                        <PedidoCardGbi key={p._key} pedido={p} index={i} materiais={materiais} empresas={empresas} onUpdate={updPedido}
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31
                            onRemove={idx => setPedidos(l => l.filter((_, j) => j !== idx))} podeRemover={pedidos.length > 1} defaultAberto={i === pedidos.length - 1} />
                    ))}
                    <button type="button" onClick={() => setPedidos(l => [...l.map(x => x), novoPedido()])}
                        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 border-dashed text-sm font-semibold hover:bg-purple-50" style={{ borderColor: '#C4B5FD', color: '#7C3AED' }}>
                        <Icon name="Plus" size={14} /> Adicionar outro pedido a este lançamento
                    </button>
                    {pedidos.length > 1 && (
                        <div className="p-3 rounded-xl border flex items-center justify-between text-sm font-semibold" style={{ borderColor: '#C4B5FD', backgroundColor: '#FAF5FF', color: '#6D28D9' }}>
                            <span>Total da entrega: {BRL(totais.valor)}</span><span className="font-data">{BRL(totais.frete)} de frete</span>
                        </div>
                    )}
                </div>
                {erro && <p className="text-sm text-red-600">{erro}</p>}
            </div>
            <div className="flex gap-3 p-5 justify-end border-t flex-shrink-0" style={{ borderColor: 'var(--color-border)' }}>
                <button onClick={onClose} className="px-4 py-2 rounded-lg border text-sm font-medium hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>Cancelar</button>
                <Button size="sm" iconName={saving ? 'Loader' : 'Check'} disabled={saving} onClick={salvar}>{saving ? 'Salvando...' : (edit ? 'Atualizar' : (pedidos.length > 1 ? `Salvar ${pedidos.length} pedidos` : 'Salvar pedido'))}</Button>
            </div>
<<<<<<< HEAD
            {gerenciar && <GerenciadorOpcoesGbi tipo={gerenciar} opcoes={opcoes} onChanged={recarregarOpcoes} onClose={() => setGerenciar(null)} confirm={confirm} showToast={showToast} />}
=======
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31
        </ModalOverlay>
    );
}
