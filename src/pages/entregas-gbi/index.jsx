import React, { useState, useEffect, useMemo, useCallback } from 'react';

import { useAuth } from 'context/AuthContext';
import { useToast } from 'hooks/useToast';
import { useRecarregarAoVoltar } from 'hooks/useRecarregarAoVoltar';
import { NavigationBar, BreadcrumbTrail, AppIcon as Icon, Button, Toast, useConfirm, usePagination, PaginationBar, SearchInput, PrettySelect, FiltroMesPeriodo, useFiltroMesPeriodo } from 'components';
import { fetchMotoristasCaminhao, fetchEmpresas } from 'services/carretas';
import { fetchCaminhoesPlacas } from 'services/vehicleService';
import { fetchMaterials } from 'services/materialService';
<<<<<<< HEAD
import { fetchEntregasGbi, createEntregaGbi, updateEntregaGbi, deleteEntregaGbi, setStatusEntregaGbi, darBaixaEntregaGbi, revogarBaixaEntregaGbi, calcularFreteGbi, rotuloPctGbi, usePercentuaisGbi, useOpcoesGbi, chaveEmpresaGbi, STATUS_GBI, STATUS_GBI_CORES } from 'services/entregasGbiService';
=======
import { fetchEntregasGbi, createEntregaGbi, updateEntregaGbi, deleteEntregaGbi, setStatusEntregaGbi, darBaixaEntregaGbi, revogarBaixaEntregaGbi, calcularFreteGbi, rotuloPctGbi, usePercentuaisGbi, chaveEmpresaGbi, STATUS_GBI, STATUS_GBI_CORES } from 'services/entregasGbiService';
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31
import ModalEntregaGbi from './components/ModalEntregaGbi';
import DashboardGbi from './components/DashboardGbi';
import ModalBaixaGbi from './components/ModalBaixaGbi';
import ModalVisualizarGbi from './components/ModalVisualizarGbi';
import ModalBaixaLancamentoGbi from './components/ModalBaixaLancamentoGbi';
import { exportarGbiExcel } from './exportGbi';
import ModalImpressaoGbi from './components/ModalImpressaoGbi';

const BRL = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const FMT = d => (d ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('pt-BR') : '—');
/** UUID v4 válido mesmo em contextos sem crypto.randomUUID (http / navegadores antigos). */
const novoUuid = () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    const b = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(b); else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};
/** Status do registro: igual em todos os pedidos → ele mesmo; senão "Parcial" (algum entregue) ou "Pendente". */
const statusDoGrupo = rows => {
    const v = rows.filter(r => r.status !== 'Cancelado');
    if (!v.length) return 'Cancelado';
    if (v.every(r => r.status === v[0].status)) return v[0].status;
    return v.some(r => r.status === 'Entregue' || r.status === 'Parcial') ? 'Parcial' : 'Pendente';
};
const mesAtual = () => { const h = new Date(); return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}`; };

/** Painel de Entregas em Guanambi — pedidos, motoristas/placas e frete (% de cimento e de demais itens editáveis em Admin → Configurações). */
export default function EntregasGbi() {
    const { profile } = useAuth();
    const { toast, showToast } = useToast();
    const { confirm, ConfirmDialog } = useConfirm();
    const filtroData = useFiltroMesPeriodo(mesAtual());
<<<<<<< HEAD
    const pctGbi = usePercentuaisGbi();
    useOpcoesGbi(); // carrega os status editáveis e re-renderiza ao alterar // carrega os % configurados pelo admin e re-renderiza ao mudar
=======
    const pctGbi = usePercentuaisGbi(); // carrega os % configurados pelo admin e re-renderiza ao mudar
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31

    const [entregas, setEntregas] = useState([]);
    const [motoristas, setMotoristas] = useState([]);
    const [placas, setPlacas] = useState([]);
    const [materiais, setMateriais] = useState([]);
    const [empresas, setEmpresas] = useState([]);
    const [filtroEmpresa, setFiltroEmpresa] = useState('');
    const [soAlertas, setSoAlertas] = useState(false);
    const [baixa, setBaixa] = useState(null);
    const [aba, setAba] = useState('pedidos'); // 'pedidos' | 'dashboard'
    const [loading, setLoading] = useState(true);
    const [pesquisa, setPesquisa] = useState('');
    const [filtroStatus, setFiltroStatus] = useState('');
    const [filtroMotorista, setFiltroMotorista] = useState('');
    const [modal, setModal] = useState(null); // { data? }
    const [popover, setPopover] = useState(null); // { id, top, left } — painel com os pedidos de um registro
    const [baixaGrupo, setBaixaGrupo] = useState(null); // id do registro (lançamento) com vários pedidos
    const [imprimirAberto, setImprimirAberto] = useState(false);
    const [visualizar, setVisualizar] = useState(null); // id do lançamento (lancamento_id ou id do pedido avulso)

    const { inicio, fim } = filtroData.intervalo;
    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [e, m, vc, mats, emps] = await Promise.all([
                fetchEntregasGbi({ dataInicio: inicio || undefined, dataFim: fim || undefined }),
                fetchMotoristasCaminhao().catch(() => []),
                fetchCaminhoesPlacas().catch(() => []),
                fetchMaterials().catch(() => []),
                fetchEmpresas().catch(() => []),
            ]);
            setEmpresas([...new Set((emps || []).map(x => x.nome).filter(Boolean))]);
            setEntregas(e); setMotoristas(m || []); setMateriais(mats || []);
            // somente caminhões (nada de carretas)
            setPlacas((vc || []).filter(v => v.placa).map(v => ({ placa: v.placa, modelo: v.modelo || v.nome || '' })).sort((a, b) => a.placa.localeCompare(b.placa)));
        } catch (err) { showToast('Erro ao carregar (rode a migration 20261128 no Supabase?): ' + err.message, 'error'); }
        finally { setLoading(false); }
    }, [inicio, fim]); // eslint-disable-line
    useEffect(() => { load(); }, [load]);
    useRecarregarAoVoltar(load);

    const filtradas = useMemo(() => entregas.filter(e => {
        if (filtroStatus && e.status !== filtroStatus) return false;
        if (soAlertas && !e.alerta) return false;
        if (filtroEmpresa && chaveEmpresaGbi(e.empresa) !== chaveEmpresaGbi(filtroEmpresa)) return false;
        if (filtroMotorista && !(e.motoristas || []).some(m => m.nome === filtroMotorista)) return false;
        if (pesquisa.trim()) {
            const q = pesquisa.toLowerCase();
            return (e.numero_pedido || '').toLowerCase().includes(q) || (e.cliente || '').toLowerCase().includes(q) || (e.cidade || '').toLowerCase().includes(q) || (e.empresa || '').toLowerCase().includes(q)
                || (e.motoristas || []).some(m => (m.nome || '').toLowerCase().includes(q) || (m.placa || '').toLowerCase().includes(q))
                || (e.itens || []).some(i => (i.descricao || '').toLowerCase().includes(q));
        }
        return true;
    }), [entregas, filtroStatus, filtroMotorista, pesquisa, soAlertas, filtroEmpresa]);

    // Lançamento agrupado: pedidos gravados juntos (mesmo lancamento_id) aparecem como um romaneio
    const grupos = useMemo(() => {
        const m = new Map(); const out = [];
        filtradas.forEach(e => {
            if (!e.lancamento_id) { out.push({ id: e.id, rows: [e], agrupado: false }); return; }
            let g = m.get(e.lancamento_id);
            if (!g) { g = { id: e.lancamento_id, rows: [], agrupado: true }; m.set(e.lancamento_id, g); out.push(g); }
            g.rows.push(e);
        });
        return out;
    }, [filtradas]);
    const pag = usePagination(grupos, 15, [grupos.length, pesquisa, filtroStatus, filtroMotorista, soAlertas, filtroEmpresa]);

    const resumo = useMemo(() => {
        const validas = filtradas.filter(e => e.status !== 'Cancelado');
        const calc = validas.map(e => calcularFreteGbi(e.itens));
        return {
            pedidos: validas.length,
            valor: calc.reduce((s, c) => s + c.valorTotal, 0),
            frete: calc.reduce((s, c) => s + c.freteTotal, 0),
            cimento: calc.reduce((s, c) => s + c.freteCimento, 0),
            outros: calc.reduce((s, c) => s + c.freteOutros, 0),
        };
    }, [filtradas, pctGbi]);

    const nomesMotoristas = useMemo(() => [...new Set(entregas.flatMap(e => (e.motoristas || []).map(m => m.nome)).filter(Boolean))].sort(), [entregas]);

    const salvar = async (lista, grupoOrig = []) => {
        const montar = (form) => {
            const calc = calcularFreteGbi(form.itens);
            return {
                numero_pedido: form.numero_pedido.trim(),
                data_pedido: form.data_pedido || null,
                forma_pagamento: (form.forma_pagamento || '').trim() || null,
                empresa: (form.empresa || '').trim() || null,
                cliente: (form.cliente || '').trim() || null,
                cidade: (form.cidade || '').trim() || null,
                data_entrega: form.data_entrega,
                status: form.status,
                lancamento_id: form.lancamento_id || null,
                itens: calc.itens,
                motoristas: form.motoristas,
                valor_total: calc.valorTotal,
                frete_total: calc.freteTotal,
                observacoes: (form.observacoes || '').trim() || null,
            };
        };
        const lancId = lista.length > 1 ? (grupoOrig[0]?.lancamento_id || novoUuid()) : null;
        const idsMantidos = new Set(lista.map(f => f._id).filter(Boolean));
        for (const f of lista) {
            const payload = montar({ ...f, lancamento_id: lancId });
            if (f._id) await updateEntregaGbi(f._id, payload);
            else await createEntregaGbi({ ...payload, criado_por: profile?.id || null });
        }
        for (const o of grupoOrig) if (!idsMantidos.has(o.id)) await deleteEntregaGbi(o.id);
        showToast(lista.length > 1 ? `${lista.length} pedidos salvos juntos!` : 'Pedido salvo!', 'success');
        setModal(null); load();
    };

    const abrirEdicao = e => {
        const rows = e.lancamento_id ? entregas.filter(x => x.lancamento_id === e.lancamento_id) : [e];
        setModal({ grupo: rows });
    };

    const excluir = async e => {
        const ok = await confirm({ title: 'Excluir pedido?', message: `Pedido ${e.numero_pedido} será removido. Esta ação não pode ser desfeita.`, confirmLabel: 'Excluir', variant: 'danger' });
        if (!ok) return;
        try { await deleteEntregaGbi(e.id); showToast('Excluído!', 'success'); load(); }
        catch (err) { showToast('Erro: ' + err.message, 'error'); }
    };

    const excluirGrupo = async rows => {
        const multi = rows.length > 1;
        const ok = await confirm({ title: multi ? 'Excluir entrega com vários pedidos?' : 'Excluir pedido?', message: multi ? `Os ${rows.length} pedidos (${rows.map(r => r.numero_pedido).join(', ')}) serão removidos. Esta ação não pode ser desfeita.` : `Pedido ${rows[0].numero_pedido} será removido. Esta ação não pode ser desfeita.`, confirmLabel: 'Excluir', variant: 'danger' });
        if (!ok) return;
        try { for (const r of rows) await deleteEntregaGbi(r.id); showToast('Excluído!', 'success'); load(); }
        catch (err) { showToast('Erro: ' + err.message, 'error'); }
    };

    const mudarStatus = async (e, status) => {
        try { await setStatusEntregaGbi(e.id, status); setEntregas(prev => prev.map(x => x.id === e.id ? { ...x, status, ...(status === 'Entregue' ? { alerta: false } : {}) } : x)); }
        catch (err) { showToast('Erro: ' + err.message, 'error'); }
    };

    const revogarBaixa = async (r) => {
        const ok = await confirm({ title: 'Revogar baixa?', message: `O pedido ${r.numero_pedido} voltará para "Pendente" e os dados da baixa (observação, itens faltantes e alerta) serão apagados.`, confirmLabel: 'Revogar baixa', variant: 'danger' });
        if (!ok) return false;
        try { await revogarBaixaEntregaGbi(r.id); showToast(`Baixa do pedido ${r.numero_pedido} revogada.`, 'warning'); load(); return true; }
        catch (err) { showToast('Erro: ' + err.message, 'error'); return false; }
    };

    const salvarBaixa = async (dados) => {
        await darBaixaEntregaGbi(baixa.id, { ...dados, userId: profile?.id || null, userNome: profile?.name || null });
        showToast(dados.resultado === 'entregue' ? 'Baixa registrada — entrega concluída!' : (dados.alerta ? 'Baixa registrada com ALERTA de pendência' : 'Baixa registrada'), dados.resultado === 'entregue' ? 'success' : 'warning');
        setBaixa(null); load();
    };

    const alertas = useMemo(() => entregas.filter(e => e.alerta && e.status !== 'Cancelado'), [entregas]);
    const nomesEmpresas = useMemo(() => {
        const m = new Map();
        [...empresas, ...entregas.map(e => e.empresa).filter(Boolean)].forEach(n => { const k = chaveEmpresaGbi(n); if (k && !m.has(k)) m.set(k, n.trim()); });
        return [...m.values()].sort((a, b) => a.localeCompare(b));
    }, [empresas, entregas]);

    const exportar = () => {
        if (!filtradas.length) { showToast('Nada para exportar', 'error'); return; }
        exportarGbiExcel(filtradas, `entregas_gbi_${(inicio || 'todos')}_${(fim || '')}`);
    };

    const cards = [
        { l: 'Pedidos', v: resumo.pedidos, c: '#1D4ED8', bg: '#EFF6FF', i: 'Package' },
        { l: 'Valor dos pedidos', v: BRL(resumo.valor), c: '#065F46', bg: '#D1FAE5', i: 'DollarSign' },
        { l: `Frete — cimento (${rotuloPctGbi('Cimento')})`, v: BRL(resumo.cimento), c: '#B45309', bg: '#FEF9C3', i: 'Truck' },
        { l: 'Frete — demais (3%)', v: BRL(resumo.outros), c: '#7C3AED', bg: '#EDE9FE', i: 'Truck' },
        { l: 'Frete total', v: BRL(resumo.frete), c: '#BE123C', bg: '#FFE4E6', i: 'Wallet' },
    ];

    return (
        <div className="min-h-screen" style={{ backgroundColor: 'var(--color-background)' }}>
            <NavigationBar />
            <main className="main-content">
                <div className="max-w-[1920px] mx-auto px-4 sm:px-6 py-6">
                    <BreadcrumbTrail className="mb-4" />
                    <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
                        <div>
                            <h1 className="font-heading font-bold text-xl sm:text-2xl" style={{ color: 'var(--color-text-primary)' }}>Entregas em Guanambi</h1>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => setImprimirAberto(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>
                                <Icon name="Printer" size={14} /> Imprimir
                            </button>
                            <button onClick={exportar} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>
                                <Icon name="FileDown" size={14} /> Exportar
                            </button>
                            <Button size="sm" iconName="Plus" onClick={() => setModal({})}>Nova entrega</Button>
                        </div>
                    </div>

                    <div className="flex gap-1 mb-5 p-1 rounded-xl border w-fit" style={{ borderColor: 'var(--color-border)', backgroundColor: '#F9FAFB' }}>
                        {[{ id: 'pedidos', label: 'Pedidos', icon: 'List' }, { id: 'dashboard', label: 'Dashboard', icon: 'BarChart3' }].map(g => (
                            <button key={g.id} type="button" onClick={() => setAba(g.id)} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all"
                                style={aba === g.id ? { backgroundColor: 'white', color: 'var(--color-primary)', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', fontWeight: 600 } : { color: 'var(--color-muted-foreground)' }}>
                                <Icon name={g.icon} size={14} color={aba === g.id ? 'var(--color-primary)' : 'var(--color-muted-foreground)'} />{g.label}
                            </button>
                        ))}
                    </div>

                    {aba === 'pedidos' && (
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
                        {cards.map(k => (
                            <div key={k.l} className="bg-white rounded-xl border p-4 shadow-sm" style={{ borderColor: 'var(--color-border)' }}>
                                <div className="flex items-center gap-2 mb-1">
                                    <div className="rounded-lg flex items-center justify-center" style={{ width: 28, height: 28, backgroundColor: k.bg }}><Icon name={k.i} size={14} color={k.c} /></div>
                                    <span className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>{k.l}</span>
                                </div>
                                <p className="text-lg font-bold font-data break-all" style={{ color: k.c }}>{k.v}</p>
                            </div>
                        ))}
                    </div>
                    )}

                    {alertas.length > 0 && aba === 'pedidos' && (
                        <button type="button" onClick={() => { setAba('pedidos'); setSoAlertas(v => !v); }} data-no-press
                            className="w-full mb-4 flex items-center gap-2.5 px-4 py-3 rounded-xl text-left text-sm font-semibold"
                            style={{ backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5', color: '#B91C1C' }}>
                            <Icon name="AlertTriangle" size={18} color="#DC2626" />
                            <span className="flex-1">{alertas.length} entrega(s) com ALERTA de pendência / falta de material{soAlertas ? ' — mostrando somente elas' : ''}</span>
                            <span className="text-xs underline">{soAlertas ? 'Ver todas' : 'Ver só os alertas'}</span>
                        </button>
                    )}

                    <div className="flex flex-wrap items-center gap-2 mb-4">
                        <PrettySelect value={filtroEmpresa} onChange={e => setFiltroEmpresa(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" style={{ borderColor: 'var(--color-border)' }}>
                            <option value="">Todas as empresas</option>
                            {nomesEmpresas.map(n => <option key={n} value={n}>{n}</option>)}
                        </PrettySelect>
                        <PrettySelect value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" style={{ borderColor: 'var(--color-border)' }}>
                            <option value="">Todos os status</option>
                            {STATUS_GBI.map(s => <option key={s} value={s}>{s}</option>)}
                        </PrettySelect>
                        <PrettySelect value={filtroMotorista} onChange={e => setFiltroMotorista(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" style={{ borderColor: 'var(--color-border)' }}>
                            <option value="">Todos os motoristas</option>
                            {nomesMotoristas.map(n => <option key={n} value={n}>{n}</option>)}
                        </PrettySelect>
                        <FiltroMesPeriodo filtro={filtroData} />
                        <SearchInput value={pesquisa} onChange={setPesquisa} placeholder="Pedido, cliente, motorista, placa, item..." />
                    </div>

                    {aba === 'dashboard' ? (
                        loading ? <div className="flex justify-center py-16"><div className="animate-spin h-7 w-7 rounded-full border-4" style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }} /></div>
                            : <DashboardGbi entregas={filtradas} onExportar={exportar} />
                    ) : loading ? (
                        <div className="flex justify-center py-16"><div className="animate-spin h-7 w-7 rounded-full border-4" style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }} /></div>
                    ) : filtradas.length === 0 ? (
                        <div className="bg-white rounded-xl border p-12 text-center text-sm" style={{ borderColor: 'var(--color-border)', color: 'var(--color-muted-foreground)' }}>Nenhum pedido encontrado.</div>
                    ) : (
                        <div className="bg-white rounded-xl border shadow-sm overflow-hidden" style={{ borderColor: 'var(--color-border)' }}>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="text-xs border-b" style={{ backgroundColor: 'var(--color-muted)', borderColor: 'var(--color-border)', color: 'var(--color-muted-foreground)' }}>
                                        <tr>
                                            <th className="px-3 py-3 text-left font-medium">Pedido</th>
                                            <th className="px-3 py-3 text-left font-medium hidden sm:table-cell">Data</th>
                                            <th className="px-3 py-3 text-left font-medium hidden md:table-cell">Cliente</th>
                                            <th className="px-3 py-3 text-left font-medium">Motorista / Placa</th>
                                            <th className="px-3 py-3 text-right font-medium hidden lg:table-cell">Valor</th>
                                            <th className="px-3 py-3 text-right font-medium">Frete</th>
                                            <th className="px-3 py-3 text-center font-medium">Status</th>
                                            <th className="px-3 py-3 text-center font-medium">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {pag.pageItems.map(g => {
                                            const rows = g.rows;
                                            const e = rows[0];
                                            const multi = rows.length > 1;
                                            const validas = rows.filter(r => r.status !== 'Cancelado');
                                            const tot = validas.reduce((a, r) => { const k = calcularFreteGbi(r.itens); return { v: a.v + k.valorTotal, f: a.f + k.freteTotal }; }, { v: 0, f: 0 });
                                            const st = statusDoGrupo(rows);
                                            const cor = STATUS_GBI_CORES[st] || STATUS_GBI_CORES.Pendente;
                                            const alerta = rows.some(r => r.alerta && r.status !== 'Cancelado');
                                            const empresasG = [...new Set(rows.map(r => r.empresa).filter(Boolean))];
                                            const clientes = [...new Set(rows.map(r => r.cliente).filter(Boolean))];
                                            const cidades = [...new Set(rows.map(r => r.cidade).filter(Boolean))];
                                            const pendente = validas.some(r => r.status !== 'Entregue');
                                            return (
                                                <tr key={g.id} className="border-t hover:bg-gray-50" style={{ borderColor: 'var(--color-border)', opacity: st === 'Cancelado' ? 0.6 : 1, ...(alerta ? { backgroundColor: '#FEF2F2', boxShadow: 'inset 4px 0 0 #DC2626' } : {}) }}>
                                                    <td className="px-3 py-3">
                                                        {multi ? (
                                                            <button onClick={ev => {
                                                                const r = ev.currentTarget.getBoundingClientRect();
                                                                setPopover(p => (p?.id === g.id ? null : { id: g.id, bottom: window.innerHeight - r.top + 6, left: Math.max(8, Math.min(r.left, window.innerWidth - 340)) }));
                                                            }} className="flex items-center gap-1.5 font-semibold text-left px-2 py-1 rounded-lg border hover:bg-purple-50" style={{ color: '#6D28D9', borderColor: '#DDD6FE' }} title="Ver os pedidos deste registro">
                                                                <Icon name={popover?.id === g.id ? 'ChevronUp' : 'ChevronDown'} size={15} /> {rows.length} pedidos
                                                            </button>
                                                        ) : (
                                                            <span className="font-semibold font-data" style={{ color: '#1D4ED8' }}>{e.numero_pedido}</span>
                                                        )}
                                                        {alerta && <span className="mt-1 ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold" style={{ backgroundColor: '#DC2626', color: '#fff' }}>🚨 ALERTA</span>}
                                                    </td>
                                                    <td className="px-3 py-3 hidden sm:table-cell text-xs">{FMT(e.data_entrega)}{e.data_pedido && <span className="block text-[10px]" style={{ color: 'var(--color-muted-foreground)' }}>Pedido: {FMT(e.data_pedido)}</span>}</td>
                                                    <td className="px-3 py-3 hidden md:table-cell">
                                                        {empresasG.length > 0 && <span className="block text-[11px] font-semibold" style={{ color: '#1D4ED8' }}>{empresasG.join(' + ')}</span>}
                                                        {clientes.join(' · ') || '—'}
                                                        {cidades.length > 0 && <span className="block text-xs" style={{ color: 'var(--color-muted-foreground)' }}>{cidades.join(' · ')}</span>}
                                                    </td>
                                                    <td className="px-3 py-3 text-xs">
                                                        {(e.motoristas || []).length === 0 ? '—' : e.motoristas.map((m, i) => (
                                                            <span key={i} className="block">{m.nome} <span className="font-data px-1.5 py-0.5 rounded bg-gray-100">{m.placa || 's/ placa'}</span></span>
                                                        ))}
                                                    </td>
                                                    <td className="px-3 py-3 text-right hidden lg:table-cell font-data text-xs">{BRL(tot.v)}</td>
                                                    <td className="px-3 py-3 text-right font-data font-semibold" style={{ color: '#7C3AED' }}>{BRL(tot.f)}</td>
                                                    <td className="px-3 py-3 text-center">
                                                        {multi ? (
                                                            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold" style={{ backgroundColor: cor.bg, color: cor.text }}>{st}</span>
                                                        ) : (
                                                            <PrettySelect value={e.status} onChange={ev => mudarStatus(e, ev.target.value)} className="px-2 py-1 rounded-full text-xs font-semibold border-0" style={{ backgroundColor: cor.bg, color: cor.text }}>
                                                                {STATUS_GBI.map(s => <option key={s} value={s}>{s}</option>)}
                                                            </PrettySelect>
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        <div className="flex items-center justify-center gap-1">
                                                            <button onClick={() => setVisualizar(g.id)} title="Visualizar" className="p-1.5 rounded-lg hover:bg-gray-100"><Icon name="Eye" size={15} color="#475569" /></button>
                                                            {pendente && (
                                                                <button onClick={() => (multi ? setBaixaGrupo(g.id) : setBaixa(e))} title={multi ? 'Dar baixa — escolher o pedido' : 'Dar baixa na entrega'} className="p-1.5 rounded-lg hover:bg-green-100"><Icon name="CheckCircle2" size={16} color="#16A34A" /></button>
                                                            )}
                                                            {rows.some(r => r.baixa_em || r.status === 'Entregue') && (
                                                                <button onClick={() => (multi ? setBaixaGrupo(g.id) : revogarBaixa(rows.find(r => r.baixa_em || r.status === 'Entregue')))} title={multi ? 'Revogar baixa — escolher o pedido' : 'Revogar baixa'} className="p-1.5 rounded-lg hover:bg-amber-100"><Icon name="Undo2" size={15} color="#D97706" /></button>
                                                            )}
                                                            <button onClick={() => abrirEdicao(e)} title="Editar" className="p-1.5 rounded-lg hover:bg-blue-100"><Icon name="Pencil" size={15} color="#2563EB" /></button>
                                                            <button onClick={() => excluirGrupo(rows)} title="Excluir" className="p-1.5 rounded-lg hover:bg-red-100"><Icon name="Trash2" size={15} color="#DC2626" /></button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                            <PaginationBar {...pag} />
                        </div>
                    )}
                </div>
            </main>
            {imprimirAberto && <ModalImpressaoGbi empresas={nomesEmpresas} empresaInicial={filtroEmpresa} onClose={() => setImprimirAberto(false)} showToast={showToast} />}
<<<<<<< HEAD
            {modal && <ModalEntregaGbi grupo={modal.grupo || []} motoristas={motoristas} placas={placas} materiais={materiais} empresas={nomesEmpresas} confirm={confirm} showToast={showToast} onClose={() => setModal(null)} onSave={salvar} />}
=======
            {modal && <ModalEntregaGbi grupo={modal.grupo || []} motoristas={motoristas} placas={placas} materiais={materiais} empresas={nomesEmpresas} onClose={() => setModal(null)} onSave={salvar} />}
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31
            {visualizar && (() => {
                const rows = entregas.filter(x => (x.lancamento_id || x.id) === visualizar);
                return rows.length ? <ModalVisualizarGbi rows={rows} onClose={() => setVisualizar(null)} onStatus={mudarStatus} onBaixa={e => setBaixa(e)} onEditar={e => { setVisualizar(null); abrirEdicao(e); }} /> : null;
            })()}
            {popover && (() => {
                const rows = entregas.filter(x => x.lancamento_id === popover.id);
                if (!rows.length) return null;
                return (
                    <>
                        <div className="fixed inset-0 z-[90]" onClick={() => setPopover(null)} />
                        <div className="fixed z-[91] w-80 rounded-xl border bg-white shadow-xl" style={{ bottom: popover.bottom, left: popover.left, borderColor: '#DDD6FE' }}>
                            <p className="px-3 py-2 text-xs font-semibold border-b" style={{ color: '#6D28D9', borderColor: '#EDE9FE' }}>Pedidos deste registro ({rows.length})</p>
                            <div className="max-h-56 overflow-y-auto divide-y" style={{ borderColor: 'var(--color-border)' }}>
                                {rows.map(r => (
                                    <div key={r.id} className="px-3 py-2 flex items-center gap-2 text-xs">
                                        <div className="flex-1 min-w-0">
                                            <span className="font-data font-bold" style={{ color: '#1D4ED8' }}>{r.numero_pedido}</span>
                                            <span className="block truncate" style={{ color: 'var(--color-muted-foreground)' }}>{[r.empresa, r.cliente].filter(Boolean).join(' · ') || '—'}</span>
                                        </div>
                                        <span className="px-2 py-0.5 rounded-full font-semibold" style={{ backgroundColor: (STATUS_GBI_CORES[r.status] || STATUS_GBI_CORES.Pendente).bg, color: (STATUS_GBI_CORES[r.status] || STATUS_GBI_CORES.Pendente).text }}>{r.status}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </>
                );
            })()}
            {baixaGrupo && (() => {
                const rows = entregas.filter(x => x.lancamento_id === baixaGrupo);
                return rows.length ? (
                    <ModalBaixaLancamentoGbi rows={rows} onClose={() => setBaixaGrupo(null)}
                        onEscolher={r => { setBaixaGrupo(null); setBaixa(r); }}
                        onRevogar={revogarBaixa}
                        onEntregarTodos={async pend => {
                            for (const r of pend) await darBaixaEntregaGbi(r.id, { resultado: 'entregue', userId: profile?.id || null, userNome: profile?.name || null });
                            showToast(`${pend.length} pedidos baixados como entregues!`, 'success');
                            setBaixaGrupo(null); load();
                        }} />
                ) : null;
            })()}
            {baixa && <ModalBaixaGbi entrega={baixa} onClose={() => setBaixa(null)} onSave={salvarBaixa} />}
            <Toast toast={toast} />
            {ConfirmDialog}
        </div>
    );
}
