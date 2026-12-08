import React, { useState, useEffect } from 'react';
import { fetchLembreteMotoristaConfig, saveLembreteMotoristaConfig } from 'services/settingsService';
import { AppIcon as Icon } from 'components';

/** Admin → Configurações: liga/desliga o lembrete (checklist e demais lançamentos) nas telas dos motoristas. */
export default function LembreteMotoristasCard({ showToast, profile }) {
    const [ativo, setAtivo] = useState(true);
    const [salvando, setSalvando] = useState(false);

    useEffect(() => {
        fetchLembreteMotoristaConfig().then(c => setAtivo(c.enabled)).catch(() => {});
    }, []);

    const alternar = async () => {
        if (salvando) return;
        const novo = !ativo;
        setSalvando(true);
        try {
            await saveLembreteMotoristaConfig({ enabled: novo }, profile?.id || null);
            setAtivo(novo);
            showToast(novo ? 'Lembrete ATIVADO nas telas dos motoristas.' : 'Lembrete desativado nas telas dos motoristas.', 'success');
        } catch (e) { showToast('Erro ao salvar: ' + e.message, 'error'); }
        finally { setSalvando(false); }
    };

    return (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                    <Icon name="BellRing" size={18} color="#B45309" />
                    <div>
                        <h2 className="font-semibold text-slate-800">Lembrete nas telas dos motoristas</h2>
                        <p className="text-xs text-slate-500">Aviso no topo das telas de caminhão e carreta lembrando do checklist e dos demais lançamentos.</p>
                    </div>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-bold"
                    style={ativo ? { backgroundColor: '#FEF3C7', color: '#92400E' } : { backgroundColor: '#F1F5F9', color: '#475569' }}>
                    {ativo ? 'Lembrete ATIVO' : 'Lembrete desativado'}
                </span>
            </div>
            <div className="p-6">
                <button type="button" onClick={alternar} disabled={salvando}
                    className="px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-60"
                    style={{ backgroundColor: ativo ? '#64748B' : '#B45309' }}>
                    {ativo ? 'Desativar lembrete' : 'Ativar lembrete'}
                </button>
                <p className="text-xs text-slate-500 mt-3">Quando ativo, cada motorista pode dispensar o aviso por hoje; ele volta no dia seguinte.</p>
            </div>
        </div>
    );
}
