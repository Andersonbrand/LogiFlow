import React, { useState, useCallback } from 'react';
import { useBonusConfig, useCaptacaoConfig } from 'services/settingsService';
import { calcularDreGeral, montarDreGeral } from 'utils/dreGeral';
import { Button, AppIcon as Icon } from 'components';
import DreDemonstrativo from 'components/DreDemonstrativo';

const mesAtual = () => { const h = new Date(); return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}`; };

/** DRE Geral — Carretas + Caminhões (sem despesas administrativas). */
export default function TabDreGeral({ showToast }) {
    const { bonusConfig } = useBonusConfig();
    const { captacaoConfig } = useCaptacaoConfig();
    const [mesIni, setMesIni] = useState(mesAtual());
    const [mesFim, setMesFim] = useState(mesAtual());
    const [loading, setLoading] = useState(false);
    const [dre, setDre] = useState(null);

    const gerar = useCallback(async () => {
        if (!mesIni || !mesFim) { showToast('Selecione o período', 'error'); return; }
        if (mesIni > mesFim) { showToast('O mês inicial não pode ser maior que o final', 'error'); return; }
        setLoading(true);
        try {
            const r = await calcularDreGeral({ mesIni, mesFim, bonusConfig, captacaoConfig });
            setDre(montarDreGeral(r));
        } catch (e) { showToast('Erro ao gerar a DRE: ' + e.message, 'error'); }
        finally { setLoading(false); }
    }, [mesIni, mesFim, bonusConfig, captacaoConfig, showToast]);

    const inp = 'w-full px-3 py-2 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500';
    return (
        <div>
            <div className="bg-white rounded-xl border p-4 shadow-sm mb-5" style={{ borderColor: 'var(--color-border)' }}>
                <h3 className="font-heading font-semibold text-sm mb-1" style={{ color: 'var(--color-text-primary)' }}>DRE Geral — Carretas + Caminhões</h3>
                <p className="text-xs mb-4" style={{ color: 'var(--color-muted-foreground)' }}>
                    Faturamento das duas frotas, custos de rodagem e telas de despesas (exceto despesas administrativas).
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                        <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Mês inicial <span className="text-red-500">*</span></label>
                        <input type="month" value={mesIni} onChange={e => setMesIni(e.target.value)} className={inp} style={{ borderColor: 'var(--color-border)' }} />
                    </div>
                    <div>
                        <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Mês final <span className="text-red-500">*</span></label>
                        <input type="month" value={mesFim} onChange={e => setMesFim(e.target.value)} className={inp} style={{ borderColor: 'var(--color-border)' }} />
                    </div>
                </div>
                <Button onClick={gerar} iconName={loading ? 'Loader' : 'BarChart3'} disabled={loading}>
                    {loading ? 'Calculando...' : 'Gerar DRE Geral'}
                </Button>
            </div>

            {!dre && !loading && (
                <div className="bg-white rounded-xl border p-10 flex flex-col items-center text-center" style={{ borderColor: 'var(--color-border)' }}>
                    <Icon name="BarChart3" size={40} color="var(--color-muted-foreground)" />
                    <p className="text-sm mt-3 font-medium" style={{ color: 'var(--color-muted-foreground)' }}>Selecione o período e clique em "Gerar DRE Geral"</p>
                </div>
            )}
            {loading && (
                <div className="flex justify-center py-16">
                    <div className="animate-spin h-8 w-8 rounded-full border-4" style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }} />
                </div>
            )}
            {dre && !loading && <DreDemonstrativo dre={dre} nomeArquivo={`dre_geral_${dre.periodo.replace(/\s/g, '_')}`} />}
        </div>
    );
}
