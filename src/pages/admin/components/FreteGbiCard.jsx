import React, { useState, useEffect } from 'react';
import { fetchFreteGbiConfig, saveFreteGbiConfig, FRETE_GBI_DEFAULT } from 'services/settingsService';
import { setPercentuaisGbi } from 'services/entregasGbiService';
import { AppIcon as Icon } from 'components';

const inputCls = 'w-full px-3 py-2.5 rounded-lg border text-sm outline-none transition-all focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500';
const num = v => Number(String(v).replace(',', '.'));

/** Admin → Configurações: percentuais de frete das Entregas em Guanambi (padrão 5% cimento · 3% demais). */
export default function FreteGbiCard({ showToast, profile }) {
    const [cimento, setCimento] = useState(String(FRETE_GBI_DEFAULT.cimento));
    const [outros, setOutros] = useState(String(FRETE_GBI_DEFAULT.outros));
    const [salvando, setSalvando] = useState(false);

    useEffect(() => {
        fetchFreteGbiConfig()
            .then(c => { setCimento(String(c.cimento)); setOutros(String(c.outros)); })
            .catch(() => {});
    }, []);

    const salvar = async () => {
        if (salvando) return;
        const c = num(cimento), o = num(outros);
        if (!Number.isFinite(c) || !Number.isFinite(o) || c < 0 || o < 0 || c > 100 || o > 100) {
            showToast('Digite percentuais válidos (entre 0 e 100)', 'error'); return;
        }
        setSalvando(true);
        try {
            await saveFreteGbiConfig({ cimento: c, outros: o }, profile?.id || null);
            setPercentuaisGbi({ cimento: c, outros: o });
            showToast('Percentuais salvos! Já valem para os cálculos de Entregas em Guanambi.', 'success');
        } catch (e) { showToast('Erro ao salvar: ' + e.message, 'error'); }
        finally { setSalvando(false); }
    };

    return (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
                <Icon name="PackageCheck" size={18} color="#1D4ED8" />
                <div>
                    <h2 className="font-semibold text-slate-800">Frete das Entregas em Guanambi</h2>
                    <p className="text-xs text-slate-500">Percentual aplicado sobre o valor de cada item do pedido para calcular o frete.</p>
                </div>
            </div>
            <div className="p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="text-sm font-medium text-slate-700 block mb-1.5">Cimento (%)</label>
                        <input value={cimento} onChange={e => setCimento(e.target.value)} inputMode="decimal" className={inputCls} style={{ borderColor: '#CBD5E1' }} />
                    </div>
                    <div>
                        <label className="text-sm font-medium text-slate-700 block mb-1.5">Demais itens (%)</label>
                        <input value={outros} onChange={e => setOutros(e.target.value)} inputMode="decimal" className={inputCls} style={{ borderColor: '#CBD5E1' }} />
                    </div>
                </div>
                <p className="text-xs text-slate-500">
                    Atenção: os pedidos já lançados são recalculados com os percentuais vigentes ao serem exibidos nas telas e no Excel.
                </p>
                <button type="button" onClick={salvar} disabled={salvando}
                    className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 flex items-center gap-2">
                    <Icon name={salvando ? 'Loader' : 'Check'} size={14} color="#fff" />
                    Salvar percentuais
                </button>
            </div>
        </div>
    );
}
