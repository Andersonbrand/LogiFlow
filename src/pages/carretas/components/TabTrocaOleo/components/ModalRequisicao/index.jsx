import React, { useState, useMemo } from 'react';

import { AppIcon as Icon, SearchableSelect, MultiFotoField, Field, ModalHeader, ModalOverlay } from 'components';
import { createOleoRequisicao, updateOleoRequisicao } from 'services/oleoService';
import { SISTEMAS_OLEO, parseVeiculoKey, veiculoKey } from 'config/oleoConfig';

import { inputCls, inputStyle } from '../../../../utils/constants';

// ─── Modal: criar / editar requisição de troca de óleo (admin) ───────────────
export default function ModalRequisicao({ req, veiculoOptions, veiculoMap, motoristas, mecanicos, alertas, preset, profile, showToast, onClose, onSaved }) {
    const editando = !!req;
    const [form, setForm] = useState(() => ({
        veiculo: req ? veiculoKey(req) : (preset?.veiculo || ''),
        motorista_id: req?.motorista_id || '',
        mecanico_id: req?.mecanico_id || '',
        sistemas: req?.sistemas || preset?.sistemas || [],
        servicos_solicitados: req?.servicos_solicitados || '',
        prioridade: req?.prioridade || 'Normal',
        fotos_admin: req?.fotos_admin || [],
        assinar: !!req?.assinatura_admin,
    }));
    const [salvando, setSalvando] = useState(false);
    const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

    // Sistemas do veículo escolhido que já estão vencidos / perto de vencer
    const sugeridos = useMemo(() => {
        if (!form.veiculo) return [];
        return alertas
            .filter(a => veiculoKey(a.plano) === form.veiculo && ['vencido', 'atencao'].includes(a.previsao.status))
            .map(a => a.plano.sistema);
    }, [alertas, form.veiculo]);

    const toggleSistema = (id) => set('sistemas', form.sistemas.includes(id) ? form.sistemas.filter(s => s !== id) : [...form.sistemas, id]);

    const salvar = async (enviar) => {
        if (!form.veiculo) { showToast('Selecione a placa do veículo', 'error'); return; }
        if (!form.motorista_id) { showToast('Selecione o motorista', 'error'); return; }
        if (!form.sistemas.length && !form.servicos_solicitados.trim()) { showToast('Escolha ao menos um sistema ou descreva o serviço', 'error'); return; }
        const veic = veiculoMap[form.veiculo];
        const mot = motoristas.find(m => m.id === form.motorista_id);
        const ids = parseVeiculoKey(form.veiculo);
        const payload = {
            ...ids,
            veiculo_placa: veic?.placa || req?.veiculo_placa || null,
            veiculo_modelo: veic?.modelo || req?.veiculo_modelo || null,
            motorista_id: form.motorista_id,
            motorista_nome: mot?.name || req?.motorista_nome || null,
            mecanico_id: form.mecanico_id || null,
            sistemas: form.sistemas,
            servicos_solicitados: form.servicos_solicitados.trim() || null,
            prioridade: form.prioridade,
            fotos_admin: form.fotos_admin,
            assinatura_admin: form.assinar ? (profile?.assinatura_digital || null) : null,
        };
        setSalvando(true);
        try {
            if (editando) {
                if (enviar && req.status === 'Rascunho') payload.status = 'Pendente';
                await updateOleoRequisicao(req.id, payload);
                showToast(enviar ? 'Requisição enviada ao mecânico!' : 'Requisição atualizada!', 'success');
            } else {
                await createOleoRequisicao({ ...payload, status: enviar ? 'Pendente' : 'Rascunho', criada_por: profile?.id || null });
                showToast(enviar ? 'Requisição enviada ao mecânico!' : 'Rascunho salvo!', 'success');
            }
            onSaved();
        } catch (e) { showToast('Erro: ' + e.message, 'error'); }
        finally { setSalvando(false); }
    };

    const ehRascunho = !editando || req.status === 'Rascunho';

    return (
        <ModalOverlay onClose={onClose}>
            <ModalHeader title={editando ? 'Editar requisição de óleo' : 'Nova requisição de óleo'} icon="Droplets" onClose={onClose} />
            <div className="p-5 space-y-4 overflow-y-auto">
                <Field label="Placa do veículo" required>
                    <SearchableSelect value={form.veiculo} onChange={v => set('veiculo', v)} options={veiculoOptions}
                        placeholder="Selecione a placa..." emptyLabel="Nenhum veículo encontrado" />
                </Field>

                <Field label="Motorista" required>
                    <SearchableSelect value={form.motorista_id} onChange={v => set('motorista_id', v)}
                        options={motoristas.map(m => ({ value: m.id, label: m.name }))}
                        placeholder="Selecione o motorista..." emptyLabel="Nenhum motorista encontrado" />
                </Field>

                <div>
                    <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>
                            Óleos a trocar <span className="text-red-500">*</span>
                        </label>
                        {sugeridos.length > 0 && (
                            <button type="button" onClick={() => set('sistemas', Array.from(new Set([...form.sistemas, ...sugeridos])))}
                                className="text-xs font-semibold flex items-center gap-1" style={{ color: '#B45309' }}>
                                <Icon name="AlertTriangle" size={12} color="#B45309" />
                                Marcar vencidos/em atenção ({sugeridos.length})
                            </button>
                        )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        {SISTEMAS_OLEO.map(s => {
                            const on = form.sistemas.includes(s.id);
                            const sug = sugeridos.includes(s.id);
                            return (
                                <button key={s.id} type="button" onClick={() => toggleSistema(s.id)}
                                    className="flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm font-medium text-left transition-colors"
                                    style={on ? { backgroundColor: s.bg, borderColor: s.cor, color: s.cor } : { borderColor: 'var(--color-border)', color: 'var(--color-muted-foreground)' }}>
                                    <Icon name={on ? 'CheckSquare' : 'Square'} size={16} color={on ? s.cor : 'currentColor'} />
                                    <span className="flex-1">{s.label}</span>
                                    {sug && <span className="w-2 h-2 rounded-full" style={{ backgroundColor: '#DC2626' }} title="Troca vencida ou próxima do vencimento" />}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <Field label="Serviços solicitados / observações para o mecânico">
                    <textarea value={form.servicos_solicitados} onChange={e => set('servicos_solicitados', e.target.value)} rows={3}
                        className={inputCls} style={inputStyle} placeholder="Ex.: trocar óleo e filtros do motor, verificar vazamento no diferencial..." />
                </Field>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field label="Mecânico responsável">
                        <SearchableSelect value={form.mecanico_id} onChange={v => set('mecanico_id', v)}
                            options={mecanicos.map(m => ({ value: m.id, label: m.name }))}
                            placeholder="Qualquer mecânico" emptyLabel="Nenhum mecânico encontrado" />
                    </Field>
                    <Field label="Prioridade">
                        <div className="flex gap-1.5">
                            {['Normal', 'Urgente'].map(p => (
                                <button key={p} type="button" onClick={() => set('prioridade', p)}
                                    className="flex-1 px-2 py-2 rounded-lg border text-xs font-semibold transition-colors"
                                    style={form.prioridade === p
                                        ? (p === 'Urgente' ? { backgroundColor: '#FEE2E2', borderColor: '#DC2626', color: '#B91C1C' } : { backgroundColor: '#EFF6FF', borderColor: '#2563EB', color: '#1D4ED8' })
                                        : { borderColor: 'var(--color-border)', color: 'var(--color-muted-foreground)' }}>
                                    {p}
                                </button>
                            ))}
                        </div>
                    </Field>
                </div>

                <div>
                    <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Fotos (opcional)</label>
                    <MultiFotoField fotos={form.fotos_admin} onChange={f => set('fotos_admin', f)} showToast={showToast} max={6} />
                </div>

                {profile?.assinatura_digital ? (
                    <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg cursor-pointer"
                        style={{ backgroundColor: form.assinar ? '#EFF6FF' : 'var(--color-muted)', border: `1px solid ${form.assinar ? '#93C5FD' : 'var(--color-border)'}` }}>
                        <input type="checkbox" checked={form.assinar} onChange={e => set('assinar', e.target.checked)} className="w-4 h-4" />
                        <Icon name="PenTool" size={14} color={form.assinar ? '#1D4ED8' : 'var(--color-muted-foreground)'} />
                        <span className="text-xs font-medium" style={{ color: form.assinar ? '#1D4ED8' : 'var(--color-text-secondary)' }}>
                            Assinar como responsável ({profile.assinatura_digital})
                        </span>
                    </label>
                ) : (
                    <p className="text-xs flex items-center gap-1.5" style={{ color: 'var(--color-muted-foreground)' }}>
                        <Icon name="Info" size={12} /> Você ainda não tem assinatura digital cadastrada (cadastre no seu perfil).
                    </p>
                )}
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 p-5 sm:justify-end border-t flex-shrink-0" style={{ borderColor: 'var(--color-border)' }}>
                <button onClick={onClose} className="px-4 py-2.5 rounded-lg border text-sm font-medium hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>Cancelar</button>
                {ehRascunho ? (
                    <>
                        <button onClick={() => salvar(false)} disabled={salvando} className="px-4 py-2.5 rounded-lg border text-sm font-semibold hover:bg-gray-50 disabled:opacity-60" style={{ borderColor: 'var(--color-border)' }}>
                            Salvar rascunho
                        </button>
                        <button onClick={() => salvar(true)} disabled={salvando} className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-60" style={{ backgroundColor: 'var(--color-primary)' }}>
                            <Icon name="Send" size={14} color="#fff" /> Enviar ao mecânico
                        </button>
                    </>
                ) : (
                    <button onClick={() => salvar(false)} disabled={salvando} className="px-4 py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-60" style={{ backgroundColor: 'var(--color-primary)' }}>
                        Salvar alterações
                    </button>
                )}
            </div>
        </ModalOverlay>
    );
}
