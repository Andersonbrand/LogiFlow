import React, { useState } from 'react';
import { ModalOverlay, ModalHeader, AppIcon as Icon } from 'components';
import { inputCls, inputStyle } from '../../../../utils/constants';

/**
 * Janela para criar, editar e excluir itens de uma lista simples (marcas, unidades de medida).
 * campos: [{ key, label, placeholder, obrigatorio }] · itens: objetos com id + os campos.
 * onSalvar(item, itemAntigo?) / onExcluir(item) — lançam Error com mensagem amigável.
 */
export default function GerenciadorLista({ titulo, icone = 'List', campos, itens, vazio, onSalvar, onExcluir, onClose, confirm, showToast, rotulo, avisoExcluir }) {
    const [edit, setEdit] = useState(null); // { id?, ...campos }
    const [busy, setBusy] = useState(false);
    const vazioForm = () => Object.fromEntries(campos.map(c => [c.key, '']));

    const salvar = async () => {
        if (campos.some(c => c.obrigatorio && !String(edit[c.key] || '').trim())) { showToast(`Informe ${campos.find(c => c.obrigatorio && !String(edit[c.key] || '').trim()).label.toLowerCase()}`, 'error'); return; }
        setBusy(true);
        try {
            const antigo = edit.id ? itens.find(i => i.id === edit.id) : null;
            await onSalvar(edit, antigo);
            showToast('Salvo!', 'success'); setEdit(null);
        } catch (e) { showToast(/duplicate|unique|23505/i.test(e.message) ? 'Já existe um item com esse nome.' : e.message, 'error'); }
        finally { setBusy(false); }
    };

    const excluir = async (it) => {
        const ok = await confirm({ title: `Excluir "${rotulo(it)}"?`, message: avisoExcluir || 'Os itens do catálogo que usam este valor ficarão sem ele (marca) ou serão bloqueados (unidade em uso).', confirmLabel: 'Excluir', variant: 'danger' });
        if (!ok) return;
        try { await onExcluir(it); showToast('Excluído', 'warning'); }
        catch (e) { showToast(e.message, 'error'); }
    };

    return (
        <ModalOverlay onClose={onClose}>
            <ModalHeader title={titulo} icon={icone} onClose={onClose} />
            <div className="p-5 space-y-3 overflow-y-auto flex-1">
                {edit ? (
                    <div className="rounded-xl border p-3 space-y-2" style={{ borderColor: 'var(--color-border)', backgroundColor: '#F8FAFC' }}>
                        <div className={`grid gap-2 ${campos.length > 1 ? 'sm:grid-cols-2' : ''}`}>
                            {campos.map(c => (
                                <label key={c.key} className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>{c.label}{c.obrigatorio ? ' *' : ''}
                                    <input autoFocus={c === campos[0]} value={edit[c.key] || ''} onChange={e => setEdit(f => ({ ...f, [c.key]: e.target.value }))}
                                        onKeyDown={e => { if (e.key === 'Enter') salvar(); }} className={`${inputCls} mt-1`} style={inputStyle} placeholder={c.placeholder} />
                                </label>
                            ))}
                        </div>
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setEdit(null)} className="px-3 py-1.5 rounded-lg border text-sm" style={{ borderColor: 'var(--color-border)' }}>Cancelar</button>
                            <button type="button" disabled={busy} onClick={salvar} className="px-3 py-1.5 rounded-lg text-sm font-semibold text-white disabled:opacity-60" style={{ backgroundColor: 'var(--color-primary)' }}>{busy ? 'Salvando...' : 'Salvar'}</button>
                        </div>
                    </div>
                ) : (
                    <button type="button" onClick={() => setEdit(vazioForm())} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-white" style={{ backgroundColor: 'var(--color-primary)' }}>
                        <Icon name="Plus" size={14} color="#fff" /> Novo
                    </button>
                )}
                <div className="rounded-xl border divide-y" style={{ borderColor: 'var(--color-border)' }}>
                    {itens.length === 0 && <p className="text-sm text-center py-6" style={{ color: 'var(--color-muted-foreground)' }}>{vazio}</p>}
                    {itens.map(it => (
                        <div key={it.id} className="flex items-center justify-between gap-2 px-3 py-2">
                            <span className="text-sm font-medium truncate" style={{ color: 'var(--color-text-primary)' }}>{rotulo(it)}</span>
                            <div className="flex items-center gap-1 flex-shrink-0">
                                <button type="button" onClick={() => setEdit({ ...it })} title="Editar" className="p-1.5 rounded-lg hover:bg-blue-100"><Icon name="Pencil" size={15} color="#2563EB" /></button>
                                <button type="button" onClick={() => excluir(it)} title="Excluir" className="p-1.5 rounded-lg hover:bg-red-100"><Icon name="Trash2" size={15} color="#DC2626" /></button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </ModalOverlay>
    );
}
