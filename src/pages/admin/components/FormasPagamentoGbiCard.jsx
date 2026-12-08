import React, { useState, useEffect } from 'react';
import { fetchFormasPagamentoGbi, saveFormasPagamentoGbi, FORMAS_PAGAMENTO_GBI_PADRAO } from 'services/settingsService';
import { AppIcon as Icon } from 'components';

const inputCls = 'flex-1 min-w-0 px-3 py-2 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500';

/** Admin → Configurações: lista de formas de pagamento dos pedidos das Entregas em Guanambi (incluir, editar, excluir). */
export default function FormasPagamentoGbiCard({ showToast, profile }) {
    const [lista, setLista] = useState(FORMAS_PAGAMENTO_GBI_PADRAO);
    const [nova, setNova] = useState('');
    const [salvando, setSalvando] = useState(false);

    useEffect(() => { fetchFormasPagamentoGbi().then(setLista).catch(() => {}); }, []);

    const editar = (i, v) => setLista(l => l.map((x, j) => (j === i ? v : x)));
    const remover = i => setLista(l => l.filter((_, j) => j !== i));
    const mover = (i, d) => setLista(l => { const n = [...l]; const j = i + d; if (j < 0 || j >= n.length) return l; [n[i], n[j]] = [n[j], n[i]]; return n; });
    const adicionar = () => {
        const v = nova.trim();
        if (!v) return;
        if (lista.some(x => x.trim().toLowerCase() === v.toLowerCase())) { showToast('Essa forma de pagamento já existe', 'error'); return; }
        setLista(l => [...l, v]); setNova('');
    };

    const salvar = async () => {
        if (salvando) return;
        const vistos = new Set();
        for (const v of lista.map(x => x.trim()).filter(Boolean)) {
            if (vistos.has(v.toLowerCase())) { showToast(`"${v}" está repetida`, 'error'); return; }
            vistos.add(v.toLowerCase());
        }
        setSalvando(true);
        try {
            await saveFormasPagamentoGbi(lista, profile?.id || null);
            setLista(lista.map(x => x.trim()).filter(Boolean));
            showToast('Formas de pagamento salvas!', 'success');
        } catch (e) { showToast('Erro ao salvar: ' + e.message, 'error'); }
        finally { setSalvando(false); }
    };

    return (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
                <Icon name="Wallet" size={18} color="#047857" />
                <div>
                    <h2 className="font-semibold text-slate-800">Formas de pagamento — Entregas em Guanambi</h2>
                    <p className="text-xs text-slate-500">Opções que aparecem em cada pedido. Pedidos antigos mantêm o texto que foi salvo neles.</p>
                </div>
            </div>
            <div className="p-6 space-y-3">
                {lista.map((f, i) => (
                    <div key={i} className="flex items-center gap-2">
                        <input value={f} onChange={e => editar(i, e.target.value)} className={inputCls} style={{ borderColor: '#CBD5E1' }} />
                        <button type="button" onClick={() => mover(i, -1)} disabled={i === 0} title="Subir" className="p-2 rounded-lg border hover:bg-slate-50 disabled:opacity-30"><Icon name="ChevronUp" size={14} /></button>
                        <button type="button" onClick={() => mover(i, 1)} disabled={i === lista.length - 1} title="Descer" className="p-2 rounded-lg border hover:bg-slate-50 disabled:opacity-30"><Icon name="ChevronDown" size={14} /></button>
                        <button type="button" onClick={() => remover(i)} title="Excluir" className="p-2 rounded-lg border border-red-200 hover:bg-red-50"><Icon name="Trash2" size={14} color="#DC2626" /></button>
                    </div>
                ))}
                {lista.length === 0 && <p className="text-sm text-slate-500">Nenhuma forma cadastrada — o campo ficará vazio nos pedidos.</p>}
                <div className="flex items-center gap-2 pt-2">
                    <input value={nova} onChange={e => setNova(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); adicionar(); } }}
                        placeholder="Nova forma de pagamento..." className={inputCls} style={{ borderColor: '#CBD5E1' }} />
                    <button type="button" onClick={adicionar} className="px-3 py-2 rounded-lg border text-sm font-medium hover:bg-slate-50 flex items-center gap-1"><Icon name="Plus" size={14} /> Incluir</button>
                </div>
                <button type="button" onClick={salvar} disabled={salvando}
                    className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 flex items-center gap-2">
                    <Icon name={salvando ? 'Loader' : 'Check'} size={14} color="#fff" /> Salvar formas de pagamento
                </button>
            </div>
        </div>
    );
}
