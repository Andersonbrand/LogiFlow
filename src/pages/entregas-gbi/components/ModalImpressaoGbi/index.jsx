import React, { useState, useMemo, useRef } from 'react';
import { ModalOverlay, ModalHeader, Field, AppIcon as Icon, Button, PrettySelect } from 'components';
import { fetchEntregasGbi, chaveEmpresaGbi } from 'services/entregasGbiService';
import { intervaloImpressaoGbi, montarHtmlImpressaoGbi, imprimirIframe } from '../../imprimirGbi';

const inputCls = 'w-full px-3 py-2 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500';
const inputStyle = { borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' };
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const TIPOS = [
    { id: 'diario', label: 'Diário' },
    { id: 'semanal', label: 'Semanal' },
    { id: 'mensal', label: 'Mensal' },
];

// Preferências do usuário (resumos abaixo da lista) — lembradas neste navegador
const PREFS_KEY = 'logiflow:impressao-gbi';
const lerPrefs = () => {
<<<<<<< HEAD
    try { return { mostrarFormas: true, mostrarFrete: true, detalhar: false, agruparMotorista: true, ...JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') }; }
    catch { return { mostrarFormas: true, mostrarFrete: true, detalhar: false, agruparMotorista: true }; }
=======
    try { return { mostrarFormas: true, mostrarFrete: true, detalhar: false, ...JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') }; }
    catch { return { mostrarFormas: true, mostrarFrete: true, detalhar: false }; }
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31
};

/**
 * Impressão das entregas por empresa: 1) escolhe o período (diário/semanal/mensal) e a empresa;
 * 2) vê a prévia do documento na tela, liga/desliga os resumos de forma de pagamento e de frete e só
 * então imprime (ou salva em PDF pelo diálogo do navegador).
 */
export default function ModalImpressaoGbi({ empresas = [], empresaInicial = '', onClose, showToast }) {
    const [tipo, setTipo] = useState('diario');
    const [dia, setDia] = useState(hoje());
    const [mes, setMes] = useState(hoje().slice(0, 7));
    const [empresa, setEmpresa] = useState(empresaInicial || '');
    const [campoData, setCampoData] = useState('data_entrega');
    const [cancelados, setCancelados] = useState(false);
    const [gerando, setGerando] = useState(false);
    const [prefs, setPrefs] = useState(lerPrefs);
    const [previa, setPrevia] = useState(null); // { entregas, rotulo, campoData }
    const iframeRef = useRef(null);

    const valor = tipo === 'mensal' ? mes : dia;
    const intervalo = useMemo(() => intervaloImpressaoGbi(tipo, valor), [tipo, valor]);

    const setPref = (k, v) => setPrefs(p => {
        const n = { ...p, [k]: v };
        try { localStorage.setItem(PREFS_KEY, JSON.stringify(n)); } catch { /* sem storage: vale só agora */ }
        return n;
    });

    const html = useMemo(() => (previa ? montarHtmlImpressaoGbi(previa.entregas, { rotulo: previa.rotulo, campoData: previa.campoData, ...prefs }) : ''), [previa, prefs]);

    const visualizar = async () => {
        if (!intervalo) { showToast('Escolha a data do período', 'error'); return; }
        setGerando(true);
        try {
            let lista = await fetchEntregasGbi({ dataInicio: intervalo.inicio, dataFim: intervalo.fim, campo: campoData });
            if (empresa) lista = lista.filter(e => chaveEmpresaGbi(e.empresa) === chaveEmpresaGbi(empresa));
            if (!cancelados) lista = lista.filter(e => e.status !== 'Cancelado');
            if (!lista.length) { showToast('Nenhum pedido encontrado nesse período', 'error'); return; }
            setPrevia({ entregas: lista, rotulo: intervalo.rotulo, campoData });
        } catch (e) { showToast('Erro ao gerar a visualização: ' + e.message, 'error'); }
        finally { setGerando(false); }
    };

    // ─── Etapa 2: prévia em tela cheia (mesmo padrão dos documentos do LogiFlow) ───
    if (previa) {
        const Chk = ({ k, label }) => (
            <label className="flex items-center gap-1.5 text-xs cursor-pointer select-none" style={{ color: '#E5E7EB' }}>
                <input type="checkbox" checked={!!prefs[k]} onChange={e => setPref(k, e.target.checked)} /> {label}
            </label>
        );
        const btn = { display: 'flex', alignItems: 'center', gap: 6, padding: '0 12px', height: 32, borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 12 };
        return (
            <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', flexDirection: 'column', backgroundColor: '#1f2937' }}>
                <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', padding: '8px 16px', backgroundColor: '#111827', boxShadow: '0 2px 8px rgba(0,0,0,0.4)' }}>
                    <span style={{ color: '#9CA3AF', fontSize: 13 }}>Prévia da impressão — {previa.rotulo}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                        <Chk k="mostrarFormas" label="Formas de pagamento" />
                        <Chk k="mostrarFrete" label="Frete" />
                        <Chk k="detalhar" label="Detalhar materiais" />
<<<<<<< HEAD
                        <Chk k="agruparMotorista" label="Separar por motorista/placa" />
=======
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31
                        <button onClick={() => setPrevia(null)} style={{ ...btn, backgroundColor: '#374151', color: '#D1D5DB' }}><Icon name="ArrowLeft" size={14} color="#D1D5DB" /> Voltar</button>
                        <button onClick={() => imprimirIframe(iframeRef.current)} style={{ ...btn, backgroundColor: '#2563EB', color: '#fff', fontWeight: 600 }}><Icon name="Printer" size={14} color="#fff" /> Imprimir</button>
                        <button onClick={onClose} title="Fechar" style={{ ...btn, width: 32, padding: 0, justifyContent: 'center', backgroundColor: '#374151', color: '#D1D5DB', fontSize: 18 }}>✕</button>
                    </div>
                </div>
                {/* "Folha" centralizada sobre fundo cinza: a prévia não encosta nas bordas da tela */}
                <div style={{ flex: 1, minHeight: 0, display: 'flex', justifyContent: 'center', padding: '20px 16px', backgroundColor: '#374151', overflow: 'auto' }}>
                    <div style={{ width: '100%', maxWidth: 1040, height: '100%', backgroundColor: '#fff', borderRadius: 6, boxShadow: '0 8px 30px rgba(0,0,0,.45)', overflow: 'hidden' }}>
                        <iframe ref={iframeRef} title="Prévia da impressão" srcDoc={html} style={{ border: 'none', width: '100%', height: '100%', backgroundColor: '#fff', display: 'block' }} />
                    </div>
                </div>
            </div>
        );
    }

    // ─── Etapa 1: filtros ───
    return (
        <ModalOverlay onClose={onClose}>
            <ModalHeader title="Imprimir entregas por empresa" icon="Printer" onClose={onClose} />
            <div className="p-5 space-y-4 overflow-y-auto flex-1">
                <div className="flex gap-1 p-1 rounded-xl border w-fit" style={{ borderColor: 'var(--color-border)', backgroundColor: '#F9FAFB' }}>
                    {TIPOS.map(t => (
                        <button key={t.id} type="button" onClick={() => setTipo(t.id)}
                            className="px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors"
                            style={tipo === t.id ? { backgroundColor: '#fff', color: '#1D4ED8', boxShadow: '0 1px 2px rgba(0,0,0,.08)' } : { color: 'var(--color-muted-foreground)' }}>
                            {t.label}
                        </button>
                    ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {tipo === 'mensal'
                        ? <Field label="Mês"><input type="month" value={mes} onChange={e => setMes(e.target.value)} className={inputCls} style={inputStyle} /></Field>
                        : <Field label={tipo === 'semanal' ? 'Qualquer dia da semana (segunda a domingo)' : 'Dia'}><input type="date" value={dia} onChange={e => setDia(e.target.value)} className={inputCls} style={inputStyle} /></Field>}
                    <Field label="Empresa">
                        <PrettySelect value={empresa} onChange={e => setEmpresa(e.target.value)} className={inputCls} style={inputStyle}>
                            <option value="">Todas (uma página por empresa)</option>
                            {empresas.map(n => <option key={n} value={n}>{n}</option>)}
                        </PrettySelect>
                    </Field>
                    <Field label="Filtrar pela data">
                        <PrettySelect value={campoData} onChange={e => setCampoData(e.target.value)} className={inputCls} style={inputStyle}>
                            <option value="data_entrega">Data da entrega</option>
                            <option value="data_pedido">Data do pedido</option>
                        </PrettySelect>
                    </Field>
                </div>

                {intervalo && <p className="text-sm font-semibold" style={{ color: '#1D4ED8' }}>📅 {intervalo.rotulo}</p>}

                <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" checked={cancelados} onChange={e => setCancelados(e.target.checked)} /> Incluir pedidos cancelados (não entram nos totais)</label>
                <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>Na próxima tela você vê a prévia, escolhe se exibe os resumos de formas de pagamento e de frete e imprime (ou salva em PDF). Formato A4 paisagem.</p>
            </div>
            <div className="flex gap-3 p-5 justify-end border-t flex-shrink-0" style={{ borderColor: 'var(--color-border)' }}>
                <button onClick={onClose} className="px-4 py-2 rounded-lg border text-sm font-medium hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>Cancelar</button>
                <Button size="sm" iconName={gerando ? 'Loader' : 'Eye'} disabled={gerando} onClick={visualizar}>{gerando ? 'Carregando...' : 'Visualizar'}</Button>
            </div>
        </ModalOverlay>
    );
}
