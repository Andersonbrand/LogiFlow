import React, { useState, useMemo, useEffect } from 'react';
import { ModalOverlay, ModalHeader, Field, SearchableSelect, Button } from 'components';
import MultiFotoField from 'components/MultiFotoField';
import InputMoeda from 'components/InputMoeda';
import { enviarFotosManutencao } from 'services/manutencoesMotoristaService';
import { lerRascunhoManutencao, salvarRascunhoManutencao, limparRascunhoManutencao } from './rascunhoManutencao';

const inputCls = 'w-full px-3 py-2 rounded-lg border text-sm outline-none transition-all focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500';
const inputStyle = { borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' };
const hoje = () => new Date().toISOString().split('T')[0];

/**
 * Formulário de manutenção (usado pelo motorista e pelo admin).
 * Oficina e serviço vêm do catálogo cadastrado pelo admin (se o catálogo estiver vazio, aceita digitação).
 * KM obrigatório · valor com máscara de moeda · fotos por câmera/galeria.
 * onSalvar(payload) recebe tudo já com as fotos enviadas (fotos_urls).
 */
export default function ModalManutencao({ inicial, veiculos = [], oficinas = [], servicos = [], onSalvar, onClose, showToast, titulo, rascunhoKey }) {
    // Nova manutenção (não edição): recupera o rascunho guardado, se houver
    const rascunhoInicial = useMemo(() => (!inicial?.id && rascunhoKey ? lerRascunhoManutencao(rascunhoKey) : null), []); // eslint-disable-line
    const [recuperado, setRecuperado] = useState(!!rascunhoInicial);
    const [form, setForm] = useState(() => ({
        data_manutencao: inicial?.data_manutencao || hoje(), placa: inicial?.placa || (veiculos.length === 1 ? veiculos[0].placa : ''),
        oficina: inicial?.oficina || '', km: inicial?.km ?? '', servico: inicial?.servico || '',
        observacao: inicial?.observacao || '', valor: inicial?.valor ?? '', fotos: Array.isArray(inicial?.fotos_urls) ? inicial.fotos_urls : [],
        ...(rascunhoInicial || {}),
    }));
    // guarda o rascunho a cada alteração (só em nova manutenção)
    useEffect(() => { if (!inicial?.id && rascunhoKey) salvarRascunhoManutencao(rascunhoKey, form); }, [form]); // eslint-disable-line
    const descartarRascunho = () => { if (rascunhoKey) limparRascunhoManutencao(rascunhoKey); };
    const cancelar = () => { descartarRascunho(); onClose(); };
    const [saving, setSaving] = useState(false);
    const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

    const placasOpts = useMemo(() => [...new Set(veiculos.map(v => v.placa).filter(Boolean))].map(p => {
        const modelo = veiculos.find(v => v.placa === p)?.modelo;
        return { value: p, label: `${p}${modelo ? ' — ' + modelo : ''}` };
    }), [veiculos]);
    // valor antigo fora do catálogo continua visível ao editar
    const optsCat = (lista, atual) => {
        const o = lista.map(x => ({ value: x.nome, label: x.nome }));
        return atual && !o.some(x => x.value === atual) ? [{ value: atual, label: atual }, ...o] : o;
    };

    const salvar = async () => {
        if (!form.placa.trim()) { showToast('Informe a placa', 'error'); return; }
        if (!form.oficina.trim()) { showToast('Selecione a oficina', 'error'); return; }
        if (form.km === '' || !(Number(form.km) > 0)) { showToast('Informe o KM do veículo (obrigatório)', 'error'); return; }
        if (!form.servico.trim()) { showToast('Selecione o serviço realizado', 'error'); return; }
        if (!(Number(form.valor) > 0)) { showToast('Informe o valor final', 'error'); return; }
        if (!form.observacao.trim()) { showToast('Preencha a observação (obrigatório) — ela serve para consultas futuras', 'error'); return; }
        setSaving(true);
        try {
            const fotos_urls = await enviarFotosManutencao(form.fotos);
            await onSalvar({
                placa: form.placa.trim().toUpperCase(), oficina: form.oficina.trim(), servico: form.servico.trim(),
                observacao: form.observacao.trim() || null, km: Number(form.km), valor: Number(form.valor),
                data_manutencao: form.data_manutencao || hoje(), fotos_urls,
            });
            descartarRascunho();
        } catch (e) { showToast('Erro: ' + e.message, 'error'); setSaving(false); }
    };

    return (
        <ModalOverlay onClose={onClose}>
            <ModalHeader title={titulo} icon="Wrench" onClose={onClose} />
            <div className="p-5 space-y-4 overflow-y-auto flex-1">
                {recuperado && (
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs" style={{ backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', color: '#1E40AF' }}>
                        <span>📝 Recuperamos o que você já tinha preenchido.</span>
                        <button type="button" onClick={() => { descartarRascunho(); setForm({ data_manutencao: hoje(), placa: veiculos.length === 1 ? veiculos[0].placa : '', oficina: '', km: '', servico: '', observacao: '', valor: '', fotos: [] }); setRecuperado(false); }} className="font-semibold underline flex-shrink-0">Começar do zero</button>
                    </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Data"><input type="date" value={form.data_manutencao} onChange={e => set('data_manutencao', e.target.value)} className={inputCls} style={inputStyle} /></Field>
                    <Field label="Placa" required>
                        <SearchableSelect value={form.placa} onChange={v => set('placa', v)} options={placasOpts} allowCustom placeholder="Selecione a placa..." emptyLabel="Digite a placa" />
                    </Field>
                    <Field label="Oficina" required>
                        <SearchableSelect value={form.oficina} onChange={v => set('oficina', v || '')} options={optsCat(oficinas, form.oficina)} allowCustom={oficinas.length === 0}
                            placeholder="Selecione a oficina..." emptyLabel={oficinas.length ? 'Selecione a oficina' : 'Digite a oficina'} />
                        {oficinas.length === 0 && <p className="text-[11px] mt-1 text-amber-600">Nenhuma oficina cadastrada ainda — o administrador pode cadastrar em Carretas → Manutenções Mot.</p>}
                    </Field>
                    <Field label="KM do veículo" required><input type="number" min="1" inputMode="numeric" value={form.km} onChange={e => set('km', e.target.value)} className={inputCls} style={inputStyle} placeholder="Ex.: 245000" /></Field>
                    <Field label="Valor final" required><InputMoeda value={form.valor} onChange={v => set('valor', v)} className={inputCls} style={inputStyle} /></Field>
                </div>
                <Field label="Serviço realizado" required>
                    <SearchableSelect value={form.servico} onChange={v => set('servico', v || '')} options={optsCat(servicos, form.servico)} allowCustom={servicos.length === 0}
                        placeholder="Selecione o serviço..." emptyLabel={servicos.length ? 'Selecione o serviço' : 'Digite o serviço'} />
                    {servicos.length === 0 && <p className="text-[11px] mt-1 text-amber-600">Nenhum serviço cadastrado ainda — o administrador pode cadastrar em Carretas → Manutenções Mot.</p>}
                </Field>
                <Field label="Observação" required><textarea rows={2} value={form.observacao} onChange={e => set('observacao', e.target.value)} className={inputCls} style={inputStyle} placeholder="Detalhes do serviço, peças trocadas..." /></Field>
                <MultiFotoField fotos={form.fotos} onChange={f => set('fotos', f)} max={6} showToast={showToast} />
            </div>
            {/* Rodapé fixo, igual ao dos modais de checklist/abastecimento: no celular os botões ficam empilhados em largura total
                (Salvar em cima, Cancelar embaixo) e fora da área rolável — nunca por cima dos campos */}
            <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 p-5 border-t flex-shrink-0 sm:justify-end" style={{ borderColor: 'var(--color-border)' }}>
                <button onClick={cancelar} disabled={saving} className="w-full sm:w-auto px-4 py-2.5 rounded-lg border text-sm font-medium hover:bg-gray-50 text-center disabled:opacity-50" style={{ borderColor: 'var(--color-border)' }}>Cancelar</button>
                <Button onClick={salvar} disabled={saving} loading={saving} size="sm" iconName="Check" className="w-full sm:w-auto">{saving ? 'Salvando...' : 'Salvar'}</Button>
            </div>
        </ModalOverlay>
    );
}