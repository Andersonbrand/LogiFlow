import React, { useState, useMemo } from 'react';
import { ModalOverlay, ModalHeader, Field, AppIcon as Icon, Button, PrettySelect } from 'components';
import { fetchEntregasGbi, chaveEmpresaGbi } from 'services/entregasGbiService';
import { intervaloImpressaoGbi, imprimirEntregasGbi } from '../../imprimirGbi';

const inputCls = 'w-full px-3 py-2 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500';
const inputStyle = { borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' };
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const TIPOS = [
    { id: 'diario', label: 'Diário' },
    { id: 'semanal', label: 'Semanal' },
    { id: 'mensal', label: 'Mensal' },
];

/** Impressão das entregas por empresa, com filtro diário, semanal ou mensal. */
export default function ModalImpressaoGbi({ empresas = [], empresaInicial = '', onClose, showToast }) {
    const [tipo, setTipo] = useState('diario');
    const [dia, setDia] = useState(hoje());
    const [mes, setMes] = useState(hoje().slice(0, 7));
    const [empresa, setEmpresa] = useState(empresaInicial || '');
    const [campoData, setCampoData] = useState('data_entrega');
    const [cancelados, setCancelados] = useState(false);
    const [detalhar, setDetalhar] = useState(false);
    const [gerando, setGerando] = useState(false);

    const valor = tipo === 'mensal' ? mes : dia;
    const intervalo = useMemo(() => intervaloImpressaoGbi(tipo, valor), [tipo, valor]);

    const imprimir = async () => {
        if (!intervalo) { showToast('Escolha a data do período', 'error'); return; }
        setGerando(true);
        try {
            let lista = await fetchEntregasGbi({ dataInicio: intervalo.inicio, dataFim: intervalo.fim, campo: campoData });
            if (empresa) lista = lista.filter(e => chaveEmpresaGbi(e.empresa) === chaveEmpresaGbi(empresa));
            if (!cancelados) lista = lista.filter(e => e.status !== 'Cancelado');
            if (!lista.length) { showToast('Nenhum pedido encontrado nesse período', 'error'); return; }
            imprimirEntregasGbi(lista, { rotulo: intervalo.rotulo, campoData, detalhar });
            onClose();
        } catch (e) { showToast('Erro ao gerar a impressão: ' + e.message, 'error'); }
        finally { setGerando(false); }
    };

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

                <div className="space-y-2">
                    <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" checked={detalhar} onChange={e => setDetalhar(e.target.checked)} /> Detalhar os materiais de cada pedido</label>
                    <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" checked={cancelados} onChange={e => setCancelados(e.target.checked)} /> Incluir pedidos cancelados (não entram nos totais)</label>
                </div>
                <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>Abre a janela de impressão do navegador — nela você também pode escolher "Salvar como PDF". Formato A4 paisagem.</p>
            </div>
            <div className="flex gap-3 p-5 justify-end border-t flex-shrink-0" style={{ borderColor: 'var(--color-border)' }}>
                <button onClick={onClose} className="px-4 py-2 rounded-lg border text-sm font-medium hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>Cancelar</button>
                <Button size="sm" iconName={gerando ? 'Loader' : 'Printer'} disabled={gerando} onClick={imprimir}>{gerando ? 'Gerando...' : 'Imprimir'}</Button>
            </div>
        </ModalOverlay>
    );
}
