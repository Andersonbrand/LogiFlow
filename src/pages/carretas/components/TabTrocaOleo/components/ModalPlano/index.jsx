import React, { useState } from 'react';

import { AppIcon as Icon, PrettySelect, SearchableSelect, Field, ModalHeader, ModalOverlay } from 'components';
import { saveOleoPlano, itensCatalogoDoSistema, rotuloCatalogo } from 'services/oleoService';
import { SISTEMAS_OLEO, parseVeiculoKey, veiculoKey } from 'config/oleoConfig';

import { inputCls, inputStyle } from '../../../../utils/constants';

// ─── Modal: programar troca (criar planos de um veículo ou editar um sistema) ─
// Criar: escolhe a placa e os sistemas (cada um com seus intervalos). Os dados
// da troca INICIAL (data e KM) são a base da previsão da próxima troca.
export default function ModalPlano({ plano, planos, catalogo = [], veiculoOptions, veiculoMap, showToast, onClose, onSaved }) {
    const editando = !!plano;
    const [veiculo, setVeiculo] = useState(plano ? veiculoKey(plano) : '');
    const [sis, setSis] = useState(() => Object.fromEntries(SISTEMAS_OLEO.map(s => [s.id, {
        on: editando ? plano.sistema === s.id : false,
        km: editando && plano.sistema === s.id ? (plano.intervalo_km ?? '') : s.intervaloKm,
        dias: editando && plano.sistema === s.id ? (plano.intervalo_dias ?? '') : s.intervaloDias,
        // quantidades de óleo/aditivo que o veículo usa nesta manutenção: [{ catalogo_id, nome, marca, tipo, quantidade, unidade }]
        itens: editando && plano.sistema === s.id ? (Array.isArray(plano.itens) ? plano.itens.map(i => ({ ...i, quantidade: String(i.quantidade ?? '') })) : []) : [],
    }])));
    const [dataBase, setDataBase] = useState(plano?.data_ultima_troca || '');
    const [kmBase, setKmBase] = useState(plano?.km_ultima_troca ?? '');
    const [alertaKm, setAlertaKm] = useState(plano?.alerta_km ?? 1000);
    const [alertaDias, setAlertaDias] = useState(plano?.alerta_dias ?? 15);
    const [salvando, setSalvando] = useState(false);

    const setS = (id, patch) => setSis(s => ({ ...s, [id]: { ...s[id], ...patch } }));
    const addItem = (sid) => setS(sid, { itens: [...sis[sid].itens, { catalogo_id: '', quantidade: '' }] });
    const setItem = (sid, idx, patch) => setS(sid, { itens: sis[sid].itens.map((it, i) => i === idx ? { ...it, ...patch } : it) });
    const delItem = (sid, idx) => setS(sid, { itens: sis[sid].itens.filter((_, i) => i !== idx) });
    // Converte as linhas do formulário em itens gravados (guarda nome/marca para não perder o histórico se o catálogo mudar)
    const montarItens = (sid) => sis[sid].itens
        .filter(it => it.catalogo_id && Number(it.quantidade) > 0)
        .map(it => {
            const c = catalogo.find(x => x.id === it.catalogo_id);
            return { catalogo_id: it.catalogo_id, nome: c?.nome || it.nome, marca: c?.marca || it.marca || null, tipo: c?.tipo || it.tipo || 'oleo', unidade: c?.unidade || it.unidade || 'L', quantidade: Number(it.quantidade) };
        });

    const salvar = async () => {
        if (!veiculo) { showToast('Selecione a placa do veículo', 'error'); return; }
        const ativos = SISTEMAS_OLEO.filter(s => sis[s.id].on);
        if (!ativos.length) { showToast('Marque ao menos um sistema', 'error'); return; }
        if (!dataBase && kmBase === '') { showToast('Informe a data e/ou o KM da última troca (base da previsão)', 'error'); return; }
        const veic = veiculoMap[veiculo];
        const ids = parseVeiculoKey(veiculo);
        setSalvando(true);
        try {
            for (const s of ativos) {
                const existente = planos.find(p => veiculoKey(p) === veiculo && p.sistema === s.id);
                await saveOleoPlano({
                    id: editando ? plano.id : existente?.id,
                    ...ids,
                    veiculo_placa: veic?.placa || plano?.veiculo_placa || null,
                    veiculo_modelo: veic?.modelo || plano?.veiculo_modelo || null,
                    sistema: s.id,
                    intervalo_km: sis[s.id].km === '' ? null : Number(sis[s.id].km),
                    intervalo_dias: sis[s.id].dias === '' ? null : Number(sis[s.id].dias),
                    alerta_km: Number(alertaKm) || 0,
                    alerta_dias: Number(alertaDias) || 0,
                    data_ultima_troca: dataBase || null,
                    km_ultima_troca: kmBase === '' ? null : Number(kmBase),
                    itens: montarItens(s.id),
                });
            }
            showToast('Programação salva!', 'success');
            onSaved();
        } catch (e) { showToast('Erro: ' + e.message, 'error'); }
        finally { setSalvando(false); }
    };

    return (
        <ModalOverlay onClose={onClose}>
            <ModalHeader title={editando ? 'Editar programação' : 'Programar troca de óleo'} icon="CalendarClock" onClose={onClose} />
            <div className="p-5 space-y-4 overflow-y-auto">
                <Field label="Placa do veículo" required>
                    <SearchableSelect value={veiculo} onChange={setVeiculo} options={veiculoOptions} disabled={editando}
                        placeholder="Selecione a placa..." emptyLabel="Nenhum veículo encontrado" />
                </Field>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field label="Data da última troca (inicial)">
                        <input type="date" value={dataBase} onChange={e => setDataBase(e.target.value)} className={inputCls} style={inputStyle} />
                    </Field>
                    <Field label="KM na última troca (inicial)">
                        <input type="number" inputMode="decimal" min="0" value={kmBase} onChange={e => setKmBase(e.target.value)} className={inputCls} style={inputStyle} placeholder="Ex: 245000" />
                    </Field>
                </div>

                <div>
                    <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Sistemas e intervalos de troca</label>
                    <div className="space-y-2">
                        {SISTEMAS_OLEO.map(s => {
                            const v = sis[s.id];
                            const bloqueado = editando && plano.sistema !== s.id;
                            return (
                                <div key={s.id} className="rounded-lg border p-3" style={{ borderColor: v.on ? s.cor : 'var(--color-border)', backgroundColor: v.on ? s.bg : '#fff', opacity: bloqueado ? 0.4 : 1 }}>
                                    <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer" style={{ color: v.on ? s.cor : 'var(--color-text-secondary)' }}>
                                        <input type="checkbox" checked={v.on} disabled={bloqueado} onChange={e => setS(s.id, { on: e.target.checked })} className="w-4 h-4" />
                                        {s.label}
                                    </label>
                                    {v.on && (
                                        <>
                                        <div className="grid grid-cols-2 gap-2 mt-2">
                                            <div>
                                                <span className="text-[11px]" style={{ color: 'var(--color-muted-foreground)' }}>A cada (km)</span>
                                                <input type="number" min="0" value={v.km} onChange={e => setS(s.id, { km: e.target.value })} className={inputCls} style={inputStyle} />
                                            </div>
                                            <div>
                                                <span className="text-[11px]" style={{ color: 'var(--color-muted-foreground)' }}>ou a cada (dias)</span>
                                                <input type="number" min="0" value={v.dias} onChange={e => setS(s.id, { dias: e.target.value })} className={inputCls} style={inputStyle} />
                                            </div>
                                        </div>
                                        <div className="mt-3">
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="text-[11px] font-semibold" style={{ color: 'var(--color-text-secondary)' }}>Óleos e aditivos usados neste sistema (quantidade)</span>
                                                <button type="button" onClick={() => addItem(s.id)} className="flex items-center gap-1 text-[11px] font-semibold" style={{ color: s.cor }}><Icon name="Plus" size={11} /> Adicionar</button>
                                            </div>
                                            {v.itens.length === 0 && (
                                                <p className="text-[11px]" style={{ color: 'var(--color-muted-foreground)' }}>
                                                    {itensCatalogoDoSistema(catalogo, s.id).length === 0 ? 'Cadastre óleos/aditivos na aba “Óleos e aditivos”.' : 'Nenhum item informado.'}
                                                </p>
                                            )}
                                            {v.itens.map((it, idx) => {
                                                const c = catalogo.find(x => x.id === it.catalogo_id);
                                                const un = c?.unidade || it.unidade || 'L';
                                                return (
                                                    <div key={idx} className="grid grid-cols-[1fr_90px_auto_28px] gap-1.5 items-center mb-1.5">
                                                        <PrettySelect value={it.catalogo_id} onChange={e => setItem(s.id, idx, { catalogo_id: e.target.value })} className={inputCls} style={inputStyle}>
                                                            <option value="">Selecione...</option>
                                                            {itensCatalogoDoSistema(catalogo, s.id).map(o => <option key={o.id} value={o.id}>{(o.tipo || 'oleo') === 'aditivo' ? '[Aditivo] ' : ''}{rotuloCatalogo(o)}</option>)}
                                                            {it.catalogo_id && !c && <option value={it.catalogo_id}>{it.nome}{it.marca ? ` — ${it.marca}` : ''}</option>}
                                                        </PrettySelect>
                                                        <input type="number" min="0" step="0.1" value={it.quantidade} onChange={e => setItem(s.id, idx, { quantidade: e.target.value })} className={inputCls} style={inputStyle} placeholder="Qtd." />
                                                        <span className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>{un}</span>
                                                        <button type="button" onClick={() => delItem(s.id, idx)} className="p-1 rounded hover:bg-red-50" title="Remover"><Icon name="Trash2" size={13} color="#DC2626" /></button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        </>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                    <p className="text-[11px] mt-1.5" style={{ color: 'var(--color-muted-foreground)' }}>Vale o que vencer primeiro (KM ou dias).</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <Field label="Avisar faltando (km)"><input type="number" min="0" value={alertaKm} onChange={e => setAlertaKm(e.target.value)} className={inputCls} style={inputStyle} /></Field>
                    <Field label="Avisar faltando (dias)"><input type="number" min="0" value={alertaDias} onChange={e => setAlertaDias(e.target.value)} className={inputCls} style={inputStyle} /></Field>
                </div>
            </div>
            <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 p-5 sm:justify-end border-t flex-shrink-0" style={{ borderColor: 'var(--color-border)' }}>
                <button onClick={onClose} className="px-4 py-2.5 rounded-lg border text-sm font-medium hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>Cancelar</button>
                <button onClick={salvar} disabled={salvando} className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-60" style={{ backgroundColor: 'var(--color-primary)' }}>
                    <Icon name="Save" size={14} color="#fff" /> Salvar programação
                </button>
            </div>
        </ModalOverlay>
    );
}
