import React, { useEffect, useState } from 'react';
import { useAuth } from 'context/AuthContext';
import { AppIcon as Icon } from 'components';
import { fetchManutencaoSistema, salvarManutencaoSistema } from 'services/manutencaoSistemaService';
import { fetchSetting, saveSetting } from 'services/settingsService';
import { LICENSE_CONFIG_KEY, setLicenseNoticeConfig, normalizarAvisoCobranca, AVISO_COBRANCA_PADRAO } from 'utils/licenseNotice';

const paraInput = (iso) => {
    if (!iso) return '';
    const d = new Date(iso); const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

/** Admin → Acesso ao sistema: modo manutenção (bloqueia todos, menos o desenvolvedor) + regra de logoff automático. */
export default function TabAcessoSistema({ showToast }) {
    const { user } = useAuth();
    const [ativo, setAtivo] = useState(false);
    const [mensagem, setMensagem] = useState('');
    const [previsao, setPrevisao] = useState('');
    const [loading, setLoading] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [semTabela, setSemTabela] = useState(false);
    const [avisoAtivo, setAvisoAtivo] = useState(true);
    const [salvandoAviso, setSalvandoAviso] = useState(false);
    const [textos, setTextos] = useState({ title: AVISO_COBRANCA_PADRAO.title, message: AVISO_COBRANCA_PADRAO.message, bannerText: AVISO_COBRANCA_PADRAO.bannerText });

    useEffect(() => {
        fetchSetting(LICENSE_CONFIG_KEY, { enabled: true }).then(c => {
            const n = normalizarAvisoCobranca(c);
            setAvisoAtivo(n.enabled); setTextos({ title: n.title, message: n.message, bannerText: n.bannerText });
        }).catch(() => {});
    }, []);

    const salvarAviso = async (novo, msg) => {
        if (salvandoAviso) return;
        setSalvandoAviso(true);
        try {
            const cfg = normalizarAvisoCobranca({ enabled: novo, ...textos });
            await saveSetting(LICENSE_CONFIG_KEY, cfg, user?.id);
            setAvisoAtivo(cfg.enabled); setTextos({ title: cfg.title, message: cfg.message, bannerText: cfg.bannerText }); setLicenseNoticeConfig(cfg);
            showToast(msg || (novo ? 'Mensagens de cobrança ATIVADAS' : 'Mensagens de cobrança desativadas'), 'success');
        } catch (e) { showToast('Erro ao salvar: ' + e.message, 'error'); }
        finally { setSalvandoAviso(false); }
    };

    useEffect(() => {
        (async () => {
            try {
                const m = await fetchManutencaoSistema();
                setAtivo(!!m.ativo); setMensagem(m.mensagem || ''); setPrevisao(paraInput(m.previsao_retorno));
            } catch { setSemTabela(true); }
            finally { setLoading(false); }
        })();
    }, []);

    const salvar = async (novoAtivo) => {
        setSalvando(true);
        try {
            await salvarManutencaoSistema({ ativo: novoAtivo, mensagem, previsao_retorno: previsao ? new Date(previsao).toISOString() : null, userId: user?.id });
            setAtivo(novoAtivo);
            showToast(novoAtivo ? 'Modo manutenção LIGADO — somente administradores acessam.' : 'Modo manutenção desligado — acesso liberado.', novoAtivo ? 'warning' : 'success');
        } catch (e) { showToast('Erro ao salvar: ' + e.message, 'error'); }
        finally { setSalvando(false); }
    };

    if (loading) return <div className="flex justify-center py-16"><div className="animate-spin h-7 w-7 rounded-full border-4" style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }} /></div>;
    if (semTabela) return <div className="rounded-xl border p-5 text-sm" style={{ borderColor: '#FECACA', backgroundColor: '#FEF2F2', color: '#991B1B' }}>Rode a migration <strong>20261129_manutencao_sistema.sql</strong> no SQL Editor do Supabase para habilitar este recurso.</div>;

    return (
        <div className="space-y-5 max-w-3xl">
            <div className="bg-white rounded-2xl border shadow-sm p-5" style={{ borderColor: ativo ? '#FDE68A' : 'var(--color-border)' }}>
                <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: ativo ? '#FFFBEB' : '#F1F5F9' }}>
                            <Icon name="Wrench" size={20} color={ativo ? '#D97706' : '#64748B'} />
                        </div>
                        <div>
                            <h3 className="text-base font-bold" style={{ color: 'var(--color-text-primary)' }}>Modo manutenção</h3>
                            <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>Use antes de mexer no banco ou subir atualizações. Todos os usuários logados — inclusive administradores — são desconectados automaticamente (em até 45 s) e não conseguem entrar; só o desenvolvedor continua usando o sistema.</p>
                        </div>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-bold" style={ativo ? { backgroundColor: '#FEF3C7', color: '#92400E' } : { backgroundColor: '#DCFCE7', color: '#166534' }}>
                        {ativo ? 'EM MANUTENÇÃO' : 'Acesso liberado'}
                    </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 mt-4">
                    <label className="sm:col-span-2 text-xs font-medium" style={{ color: 'var(--color-muted-foreground)' }}>Mensagem exibida aos usuários
                        <textarea value={mensagem} onChange={e => setMensagem(e.target.value)} rows={2} placeholder="Ex.: Atualização do sistema em andamento. Voltamos em instantes."
                            className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" style={{ borderColor: 'var(--color-border)' }} />
                    </label>
                    <label className="text-xs font-medium" style={{ color: 'var(--color-muted-foreground)' }}>Previsão de retorno (opcional)
                        <input type="datetime-local" value={previsao} onChange={e => setPrevisao(e.target.value)}
                            className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" style={{ borderColor: 'var(--color-border)' }} />
                    </label>
                </div>

                <div className="flex gap-2 mt-4 flex-wrap">
                    {!ativo ? (
                        <button type="button" disabled={salvando} onClick={() => salvar(true)} className="px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-60" style={{ backgroundColor: '#D97706' }}>Ligar modo manutenção</button>
                    ) : (
                        <>
                            <button type="button" disabled={salvando} onClick={() => salvar(false)} className="px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-60" style={{ backgroundColor: '#16A34A' }}>Liberar acesso</button>
                            <button type="button" disabled={salvando} onClick={() => salvar(true)} className="px-4 py-2 rounded-xl text-sm font-semibold border disabled:opacity-60" style={{ borderColor: 'var(--color-border)' }}>Atualizar mensagem</button>
                        </>
                    )}
                </div>
            </div>

            <div className="bg-white rounded-2xl border shadow-sm p-5" style={{ borderColor: 'var(--color-border)' }}>
                <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: avisoAtivo ? '#FEF2F2' : '#F1F5F9' }}>
                            <Icon name="AlertTriangle" size={20} color={avisoAtivo ? '#DC2626' : '#64748B'} />
                        </div>
                        <div>
                            <h3 className="text-base font-bold" style={{ color: 'var(--color-text-primary)' }}>Mensagens de cobrança (pagamento do LogiFlow)</h3>
                            <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
                                Controla o aviso central no dashboard e a faixa vermelha abaixo do header. Perfis de motorista, carreteiro e mecânico nunca veem a faixa. Deixe um campo em branco para não exibir aquele texto (aviso central sem título e sem mensagem não aparece).
                            </p>
                        </div>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-bold" style={avisoAtivo ? { backgroundColor: '#FEE2E2', color: '#991B1B' } : { backgroundColor: '#F1F5F9', color: '#475569' }}>
                        {avisoAtivo ? 'Mensagens ATIVAS' : 'Mensagens desativadas'}
                    </span>
                </div>
                <div className="grid gap-3 mt-4">
                    <label className="text-xs font-medium" style={{ color: 'var(--color-muted-foreground)' }}>Título do aviso central (em branco = sem título)
                        <input value={textos.title} onChange={e => setTextos(t => ({ ...t, title: e.target.value }))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" style={{ borderColor: 'var(--color-border)' }} />
                    </label>
                    <label className="text-xs font-medium" style={{ color: 'var(--color-muted-foreground)' }}>Mensagem do aviso central (dashboard) — em branco = sem texto
                        <textarea rows={4} value={textos.message} onChange={e => setTextos(t => ({ ...t, message: e.target.value }))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" style={{ borderColor: 'var(--color-border)' }} />
                    </label>
                    <label className="text-xs font-medium" style={{ color: 'var(--color-muted-foreground)' }}>Texto da faixa vermelha (abaixo do header) — em branco = sem faixa
                        <input value={textos.bannerText} onChange={e => setTextos(t => ({ ...t, bannerText: e.target.value }))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" style={{ borderColor: 'var(--color-border)' }} />
                    </label>
                    <div className="flex items-center gap-2 flex-wrap">
                        <button type="button" disabled={salvandoAviso} onClick={() => salvarAviso(avisoAtivo, 'Textos das mensagens de cobrança salvos')}
                            className="px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-60" style={{ backgroundColor: '#1E3A5F' }}>Salvar textos</button>
                        <button type="button" disabled={salvandoAviso} onClick={() => setTextos({ title: AVISO_COBRANCA_PADRAO.title, message: AVISO_COBRANCA_PADRAO.message, bannerText: AVISO_COBRANCA_PADRAO.bannerText })}
                            className="px-3 py-2 rounded-xl text-sm font-medium border" style={{ borderColor: 'var(--color-border)' }}>Restaurar padrão</button>
                    </div>
                </div>
                <div className="flex gap-2 mt-4">
                    <button type="button" disabled={salvandoAviso} onClick={() => salvarAviso(!avisoAtivo)}
                        className="px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-60" style={{ backgroundColor: avisoAtivo ? '#64748B' : '#DC2626' }}>
                        {avisoAtivo ? 'Desativar mensagens de cobrança' : 'Ativar mensagens de cobrança'}
                    </button>
                </div>
            </div>
        </div>
    );
}
