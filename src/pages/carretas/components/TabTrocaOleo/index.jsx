import React, { useState, useCallback, useEffect, useMemo } from 'react';

import { useToast } from 'hooks/useToast';
import { useConfirm, useFiltroMesPeriodo, AppIcon as Icon, Toast } from 'components';
import { fetchVeiculosProprios, fetchMotoristasProprios, fetchMecanicos } from 'services/carretas';
import { fetchCaminhoesPlacas } from 'services/vehicleService';
import { subscribeTabela } from 'services/supabaseClient';
import { printRequisicaoOleo } from 'utils/excel';
import {
    fetchOleoRequisicoes, fetchOleoCatalogo, fetchOleoPlanos, fetchOleoTrocas, fetchOleoTrocasDaRequisicao, fetchKmReferencias,
    updateOleoRequisicao, deleteOleoRequisicao, deleteOleoPlano, montarAlertas,
    fetchAlertasLidos, marcarAlertasLidos, reativarAlertas, alertaAtivo,
    useSistemasOleo,
} from 'services/oleoService';
import { buildVeiculoOptions } from 'config/oleoConfig';

import OleoBanner from './components/OleoBanner';
import PainelRequisicoes from './components/PainelRequisicoes';
import PainelPlanos from './components/PainelPlanos';
import PainelDashboard from './components/PainelDashboard';
import PainelCatalogo from './components/PainelCatalogo';
import ModalRequisicao from './components/ModalRequisicao';
import DetalheRequisicao from './components/DetalheRequisicao';
import ModalPlano from './components/ModalPlano';

const SUBTABS = [
    { id: 'requisicoes', label: 'Requisições', icon: 'ClipboardList' },
    { id: 'planos',      label: 'Planos e alertas', icon: 'CalendarClock' },
    { id: 'catalogo',    label: 'Óleos e aditivos', icon: 'Droplets' },
    { id: 'dashboard',   label: 'Dashboard', icon: 'BarChart3' },
];

const mesAtual = () => { const h = new Date(); return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}`; };

// ─── TAB: Troca de Óleo (Gestão) ─────────────────────────────────────────────
export default function TabTrocaOleo({ isAdmin, profile, onResumo }) {
    const { toast, showToast } = useToast();
    const { confirm, ConfirmDialog } = useConfirm();

    useSistemasOleo(); // carrega os sistemas (Motor, Graxa...) e re-renderiza ao admin alterar
    const [subAba, setSubAba] = useState('requisicoes');
    const filtroData = useFiltroMesPeriodo(mesAtual());
    const { inicio: dataInicio, fim: dataFim } = filtroData.intervalo;

    const [requisicoes, setRequisicoes] = useState([]);
    const [planos, setPlanos] = useState([]);
    const [trocas, setTrocas] = useState([]);
    const [catalogo, setCatalogo] = useState([]);
    const [leituras, setLeituras] = useState({});
    const [lidos, setLidos] = useState(() => new Set());
    const [veiculos, setVeiculos] = useState([]);
    const [caminhoes, setCaminhoes] = useState([]);
    const [motoristas, setMotoristas] = useState([]);
    const [mecanicos, setMecanicos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [erroTabela, setErroTabela] = useState(false);

    const [modalReq, setModalReq] = useState(null);     // { req?, preset? }
    const [detalhe, setDetalhe] = useState(null);
    const [modalPlano, setModalPlano] = useState(null); // { plano? }

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [rq, pl, tr, km, ld, v, c, mo, me, cat] = await Promise.all([
                fetchOleoRequisicoes({ dataInicio, dataFim }),
                fetchOleoPlanos(), fetchOleoTrocas(), fetchKmReferencias(), fetchAlertasLidos(profile?.id),
                fetchVeiculosProprios(), fetchCaminhoesPlacas(), fetchMotoristasProprios(), fetchMecanicos(),
                fetchOleoCatalogo().catch(() => []),
            ]);
            setCatalogo(cat);
            setRequisicoes(rq); setPlanos(pl); setTrocas(tr); setLeituras(km); setLidos(ld);
            setVeiculos(v); setCaminhoes(c); setMotoristas(mo); setMecanicos(me);
            setErroTabela(false);
            const al = montarAlertas(pl, tr, km, ld);
            onResumo?.({ vencidos: al.filter(a => a.previsao.status === 'vencido' && !a.lido).length, atencao: al.filter(a => a.previsao.status === 'atencao' && !a.lido).length });
        } catch (e) {
            if (/oleo_|does not exist|42P01/i.test(`${e.code} ${e.message}`)) setErroTabela(true);
            else showToast('Erro ao carregar: ' + e.message, 'error');
        } finally { setLoading(false); }
    }, [dataInicio, dataFim, profile?.id]); // eslint-disable-line

    useEffect(() => { load(); }, [load]);
    useEffect(() => {
        // Atualiza sozinho quando o mecânico inicia/finaliza uma requisição
        const unsub = subscribeTabela('oleo_requisicoes', load);
        return () => unsub();
    }, [load]);

    const veiculoOptions = useMemo(() => buildVeiculoOptions(veiculos, caminhoes), [veiculos, caminhoes]);
    const veiculoMap = useMemo(() => Object.fromEntries(veiculoOptions.map(o => [o.value, { placa: o.label, modelo: (o.sublabel || '').split(' · ')[0].replace(/^(Carreta|Caminhão)$/, '') }])), [veiculoOptions]);
    const alertas = useMemo(() => montarAlertas(planos, trocas, leituras, lidos), [planos, trocas, leituras, lidos]);
    // O selo e a faixa contam só os alertas NÃO lidos; o estado do plano (Vencido/Atenção) continua visível nos cards
    const nVencidos = alertas.filter(a => a.previsao.status === 'vencido' && !a.lido).length;
    const nAtencao = alertas.filter(a => a.previsao.status === 'atencao' && !a.lido).length;

    const atualizarResumo = (al) => onResumo?.({ vencidos: al.filter(a => a.previsao.status === 'vencido' && !a.lido).length, atencao: al.filter(a => a.previsao.status === 'atencao' && !a.lido).length });
    const marcarLido = async (chaves) => {
        try {
            await marcarAlertasLidos(profile?.id, chaves);
            const novos = new Set([...lidos, ...chaves]);
            setLidos(novos);
            atualizarResumo(montarAlertas(planos, trocas, leituras, novos));
            showToast(chaves.length > 1 ? 'Alertas marcados como lidos' : 'Alerta marcado como lido', 'success');
        } catch (e) { showToast('Erro: ' + e.message, 'error'); }
    };
    const reativar = async (chaves) => {
        try {
            await reativarAlertas(profile?.id, chaves);
            const novos = new Set([...lidos].filter(c => !chaves.includes(c)));
            setLidos(novos);
            atualizarResumo(montarAlertas(planos, trocas, leituras, novos));
            showToast('Alerta reativado', 'success');
        } catch (e) { showToast('Erro: ' + e.message, 'error'); }
    };

    const enviarRascunho = async (r) => {
        try { await updateOleoRequisicao(r.id, { status: 'Pendente' }); showToast('Requisição enviada ao mecânico!', 'success'); load(); }
        catch (e) { showToast('Erro: ' + e.message, 'error'); }
    };
    const excluirReq = async (r) => {
        const ok = await confirm({ title: 'Excluir requisição?', message: 'Esta ação não pode ser desfeita. As trocas registradas nela também serão removidas.', confirmLabel: 'Excluir', variant: 'danger' });
        if (!ok) return;
        try { await deleteOleoRequisicao(r.id); showToast('Requisição excluída!', 'warning'); load(); }
        catch (e) { showToast('Erro: ' + e.message, 'error'); }
    };
    const excluirPlano = async (p) => {
        const ok = await confirm({ title: 'Remover programação?', message: `Remover o plano de ${p.sistema} de ${p.veiculo_placa}? O histórico de trocas é mantido.`, confirmLabel: 'Remover', variant: 'danger' });
        if (!ok) return;
        try { await deleteOleoPlano(p.id); showToast('Programação removida', 'warning'); load(); }
        catch (e) { showToast('Erro: ' + e.message, 'error'); }
    };
    const imprimir = async (r) => {
        const tr = await fetchOleoTrocasDaRequisicao(r.id).catch(() => []);
        printRequisicaoOleo(r, tr);
    };

    if (erroTabela) {
        return (
            <div className="flex flex-col gap-4">
                <OleoBanner />
                <div className="rounded-xl border p-5" style={{ backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }}>
                    <p className="font-bold text-sm mb-1" style={{ color: '#92400E' }}>Falta criar as tabelas da Troca de Óleo no banco</p>
                    <p className="text-sm" style={{ color: '#78350F' }}>Execute o arquivo <code>supabase/migrations/20260826_troca_oleo.sql</code> no SQL Editor do Supabase e recarregue a página.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            <OleoBanner />

            {(nVencidos > 0 || nAtencao > 0) && (
                <div className="flex items-center gap-3 rounded-xl border px-4 py-3"
                    style={{ backgroundColor: nVencidos ? '#FEF2F2' : '#FFFBEB', borderColor: nVencidos ? '#FCA5A5' : '#FDE68A' }}>
                    <Icon name="AlertTriangle" size={20} color={nVencidos ? '#DC2626' : '#D97706'} />
                    <button onClick={() => setSubAba('planos')} className="text-sm flex-1 text-left" style={{ color: nVencidos ? '#991B1B' : '#92400E' }}>
                        <b>{nVencidos > 0 ? `${nVencidos} troca(s) de óleo vencida(s)` : ''}</b>
                        {nVencidos > 0 && nAtencao > 0 ? ' e ' : ''}
                        <b>{nAtencao > 0 ? `${nAtencao} em atenção` : ''}</b> — ver planos e alertas
                    </button>
                    <button onClick={() => marcarLido(alertas.filter(a => alertaAtivo(a)).map(a => a.chave))}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold bg-white hover:bg-gray-50 flex-shrink-0"
                        style={{ borderColor: nVencidos ? '#FCA5A5' : '#FDE68A', color: nVencidos ? '#991B1B' : '#92400E' }}>
                        <Icon name="CheckCheck" size={14} /> Marcar como lido
                    </button>
                </div>
            )}

            <div className="flex gap-2 flex-wrap">
                {SUBTABS.map(t => (
                    <button key={t.id} onClick={() => setSubAba(t.id)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                        style={subAba === t.id ? { backgroundColor: 'var(--color-primary)', color: '#fff' } : { backgroundColor: '#F1F5F9', color: 'var(--color-text-secondary)' }}>
                        <Icon name={t.icon} size={14} color={subAba === t.id ? '#fff' : 'var(--color-muted-foreground)'} />
                        {t.label}
                    </button>
                ))}
            </div>

            {loading && requisicoes.length === 0 && planos.length === 0 ? (
                <div className="flex justify-center py-16">
                    <div className="animate-spin h-7 w-7 rounded-full border-4" style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }} />
                </div>
            ) : subAba === 'requisicoes' ? (
                <PainelRequisicoes requisicoes={requisicoes} filtroData={filtroData}
                    onNova={() => setModalReq({})} onEditar={r => setModalReq({ req: r })} onVer={setDetalhe}
                    onEnviar={enviarRascunho} onExcluir={excluirReq} onImprimir={imprimir} />
            ) : subAba === 'planos' ? (
                <PainelPlanos alertas={alertas} onMarcarLido={(c) => marcarLido([c])} onReativar={(c) => reativar([c])}
                    onNovo={() => setModalPlano({})} onEditar={p => setModalPlano({ plano: p })} onExcluir={excluirPlano}
                    onSolicitar={(veiculo, sistemas) => setModalReq({ preset: { veiculo, sistemas } })} />
            ) : subAba === 'catalogo' ? (
                <PainelCatalogo catalogo={catalogo} showToast={showToast} confirm={confirm} onChanged={load} />
            ) : (
                <PainelDashboard trocas={trocas} requisicoes={requisicoes} alertas={alertas} />
            )}

            {modalReq && (
                <ModalRequisicao req={modalReq.req} preset={modalReq.preset} veiculoOptions={veiculoOptions} veiculoMap={veiculoMap}
                    motoristas={motoristas} mecanicos={mecanicos} alertas={alertas} profile={profile} showToast={showToast}
                    onClose={() => setModalReq(null)} onSaved={() => { setModalReq(null); setSubAba('requisicoes'); load(); }} />
            )}
            {detalhe && (
                <DetalheRequisicao req={detalhe} showToast={showToast} onClose={() => setDetalhe(null)} onChanged={load} />
            )}
            {modalPlano && (
                <ModalPlano plano={modalPlano.plano} planos={planos} catalogo={catalogo} veiculoOptions={veiculoOptions} veiculoMap={veiculoMap}
                    showToast={showToast} onClose={() => setModalPlano(null)} onSaved={() => { setModalPlano(null); load(); }} />
            )}

            <Toast toast={toast} />
            {ConfirmDialog}
        </div>
    );
}
