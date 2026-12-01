import React, { useState, useMemo, useCallback } from 'react';

/**
 * Filtro padrão de data do LogiFlow: seletor de mês + botão "Usar período"
 * (data inicial até data final) + "✕ Data" para limpar — o mesmo padrão já
 * usado em Pneus, Viagens, Volume, Despesas, etc.
 *
 * Uso:
 *   const filtroData = useFiltroMesPeriodo('2026-11');
 *   const { inicio, fim } = filtroData.intervalo;   // '' quando sem filtro
 *   <FiltroMesPeriodo filtro={filtroData} />
 */
export function useFiltroMesPeriodo(mesInicial = '') {
    const [mes, setMes] = useState(mesInicial);
    const [usarPeriodo, setUsarPeriodo] = useState(false);
    const [periodo, setPeriodo] = useState({ inicio: '', fim: '' });

    const intervalo = useMemo(() => {
        if (usarPeriodo) return { inicio: periodo.inicio, fim: periodo.fim };
        if (mes) {
            const [y, m] = mes.split('-').map(Number);
            const ultimo = new Date(y, m, 0).getDate();
            return { inicio: `${mes}-01`, fim: `${mes}-${String(ultimo).padStart(2, '0')}` };
        }
        return { inicio: '', fim: '' };
    }, [mes, usarPeriodo, periodo.inicio, periodo.fim]);

    const limpar = useCallback(() => { setMes(''); setUsarPeriodo(false); setPeriodo({ inicio: '', fim: '' }); }, []);

    return { mes, setMes, usarPeriodo, setUsarPeriodo, periodo, setPeriodo, intervalo, limpar };
}

export default function FiltroMesPeriodo({ filtro, className = '' }) {
    const { mes, setMes, usarPeriodo, setUsarPeriodo, periodo, setPeriodo, limpar } = filtro;
    const borda = { borderColor: 'var(--color-border)' };
    return (
        <div className={`flex flex-wrap items-center gap-2 ${className}`}>
            <input type="month" value={mes} onChange={e => { setMes(e.target.value); setUsarPeriodo(false); }}
                className="px-3 py-2 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-blue-500/20" style={borda} title="Mês" />
            <button type="button" onClick={() => setUsarPeriodo(!usarPeriodo)}
                className="px-3 py-2 rounded-lg border text-xs font-medium transition-colors"
                style={usarPeriodo ? { backgroundColor: 'var(--color-primary)', color: '#fff', borderColor: 'var(--color-primary)' } : { ...borda, color: 'var(--color-text-secondary)' }}>
                {usarPeriodo ? '✓ Período ativo' : 'Usar período'}
            </button>
            {usarPeriodo && (
                <>
                    <input type="date" value={periodo.inicio} onChange={e => setPeriodo(p => ({ ...p, inicio: e.target.value }))}
                        className="px-2.5 py-2 rounded-lg border text-xs outline-none" style={borda} />
                    <span className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>até</span>
                    <input type="date" value={periodo.fim} onChange={e => setPeriodo(p => ({ ...p, fim: e.target.value }))}
                        className="px-2.5 py-2 rounded-lg border text-xs outline-none" style={borda} />
                </>
            )}
            {(mes || usarPeriodo) && (
                <button type="button" onClick={limpar} title="Limpar data e ver todos"
                    className="px-2.5 py-2 rounded-lg border text-xs font-medium hover:bg-gray-50" style={{ ...borda, color: 'var(--color-text-secondary)' }}>
                    ✕ Data
                </button>
            )}
        </div>
    );
}
