import React, { useState } from 'react';
import { AppIcon as Icon } from 'components';
import { useLembreteMotoristaAtivo } from 'services/settingsService';

const hojeISO = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const chaveDia = (perfil) => `lembrete_motorista_${perfil}`;

const lerDispensado = (perfil) => {
    try { return localStorage.getItem(chaveDia(perfil)) === hojeISO(); } catch { return false; }
};

/**
 * Aviso no topo da tela do motorista: lembra de lançar o checklist e as demais funções do sistema.
 * Pode ser dispensado — volta a aparecer no dia seguinte (a cada novo dia de trabalho).
 * itens: [{ id, label, icon }] — atalhos que levam direto à aba correspondente.
 */
export default function LembreteMotorista({ perfil, itens = [], onIr }) {
    const [oculto, setOculto] = useState(() => lerDispensado(perfil));
    const { carregado, enabled } = useLembreteMotoristaAtivo(); // admin liga/desliga em Configurações
    if (oculto || !carregado || !enabled) return null;

    const dispensar = () => {
        try { localStorage.setItem(chaveDia(perfil), hojeISO()); } catch { /* sem storage: some só nesta sessão */ }
        setOculto(true);
    };

    return (
        <div className="mb-4 rounded-xl border p-3 sm:p-4 flex items-start gap-3" style={{ backgroundColor: '#FFFBEB', borderColor: '#FCD34D' }} role="alert">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: '#FEF3C7' }}>
                <Icon name="BellRing" size={18} color="#B45309" />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold" style={{ color: '#92400E' }}>Não esqueça de fazer seus lançamentos!</p>
                <p className="text-xs mt-0.5" style={{ color: '#B45309' }}>
                    Faça o <strong>checklist do veículo</strong> e mantenha tudo em dia no sistema: abastecimentos, viagens, manutenções (com observação) e demais registros.
                </p>
                <div className="flex flex-wrap gap-2 mt-2.5">
                    {itens.map(it => (
                        <button key={it.id} type="button" onClick={() => onIr(it.id)}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border bg-white hover:bg-amber-50 transition-colors"
                            style={{ borderColor: '#FCD34D', color: '#92400E' }}>
                            <Icon name={it.icon} size={13} color="#B45309" /> {it.label}
                        </button>
                    ))}
                </div>
            </div>
            <button type="button" onClick={dispensar} title="Dispensar por hoje" className="p-1 rounded-lg hover:bg-amber-100 flex-shrink-0">
                <Icon name="X" size={16} color="#B45309" />
            </button>
        </div>
    );
}
