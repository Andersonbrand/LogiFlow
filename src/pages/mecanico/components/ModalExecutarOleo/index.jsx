import React, { useState, useMemo } from 'react';

import { AppIcon as Icon, SearchableSelect, MultiFotoField, Field } from 'components';
import SelectComOpcaoNova from 'pages/carretas/components/TabPneus/components/SelectComOpcaoNova';
import { addOleoCatalogo, fetchOleoCatalogo, finalizarOleoRequisicao, oleosDoSistema } from 'services/oleoService';
import { SISTEMAS_OLEO, parseVeiculoKey, veiculoKey, numeroRequisicao } from 'config/oleoConfig';

import ModalOverlay from '../ModalOverlay';
import GaleriaFotos from 'pages/carretas/components/TabTrocaOleo/components/GaleriaFotos';
import { inputCls, inputStyle } from '../../utils/constants';

const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// ─── Modal do mecânico: executar / finalizar a troca de óleo ─────────────────
export default function ModalExecutarOleo({ req, user, profile, catalogo, setCatalogo, pecasCatalogo, motoristas, veiculoOptions, veiculos, caminhoes, showToast, onClose, onDone }) {
    const [veiculo, setVeiculo] = useState(veiculoKey(req));
    const [motoristaId, setMotoristaId] = useState(req.motorista_id || '');
    const [km, setKm] = useState('');
    const [data, setData] = useState(hojeISO());
    const [itens, setItens] = useState(() => {
        const pedidos = (req.sistemas && req.sistemas.length) ? req.sistemas : [];
        return Object.fromEntries(SISTEMAS_OLEO.map(s => [s.id, { on: pedidos.includes(s.id), oleo: '', litros: '' }]));
    });
    const [pecas, setPecas] = useState(req.pecas_solicitadas || []);
    const [pecaItem, setPecaItem] = useState('');
    const [pecaQtd, setPecaQtd] = useState('1');
    const [necessitaCompra, setNecessitaCompra] = useState(!!req.necessita_compra);
    const [compraDesc, setCompraDesc] = useState(req.compra_descricao || '');
    const [obs, setObs] = useState(req.obs_mecanico || '');
    const [fotos, setFotos] = useState(req.fotos_mecanico || []);
    const [assinar, setAssinar] = useState(!!profile?.assinatura_digital);
    const [salvando, setSalvando] = useState(false);

    const setItem = (id, patch) => setItens(m => ({ ...m, [id]: { ...m[id], ...patch } }));

    const veiculoInfo = useMemo(() => {
        const o = veiculoOptions.find(x => x.value === veiculo);
        const all = [...veiculos.map(v => ({ key: `cv:${v.id}`, ...v })), ...caminhoes.map(v => ({ key: `vh:${v.id}`, ...v }))];
        const v = all.find(x => x.key === veiculo);
        return { placa: o?.label || req.veiculo_placa, modelo: v?.modelo || req.veiculo_modelo || '' };
    }, [veiculo, veiculoOptions, veiculos, caminhoes, req]);

    const addOleoNovo = async (sistema, nome) => {
        if (!nome?.trim()) return;
        try {
            await addOleoCatalogo(nome, sistema);
            setCatalogo(await fetchOleoCatalogo());
            setItem(sistema, { oleo: nome.trim() });
        } catch (e) { showToast('Erro: ' + e.message, 'error'); }
    };

    const adicionarPeca = () => {
        if (!pecaItem.trim()) { showToast('Selecione ou digite a peça/acessório', 'error'); return; }
        setPecas(p => [...p, { id: `${Date.now()}`, item: pecaItem.trim(), quantidade: Number(pecaQtd) || 1, status: 'Pendente', solicitado_em: new Date().toISOString() }]);
        setPecaItem(''); setPecaQtd('1');
    };

    const finalizar = async () => {
        if (!veiculo) { showToast('Informe a placa do veículo', 'error'); return; }
        if (!motoristaId) { showToast('Informe o motorista', 'error'); return; }
        if (km === '' || Number(km) < 0) { showToast('Informe o KM do veículo na troca', 'error'); return; }
        const ativos = SISTEMAS_OLEO.filter(s => itens[s.id].on);
        if (!ativos.length) { showToast('Marque ao menos um sistema trocado', 'error'); return; }
        const semOleo = ativos.find(s => !itens[s.id].oleo);
        if (semOleo) { showToast(`Informe o óleo usado em ${semOleo.label}`, 'error'); return; }
        const mot = motoristas.find(m => m.id === motoristaId);
        const ids = parseVeiculoKey(veiculo);
        setSalvando(true);
        try {
            await finalizarOleoRequisicao(req, {
                veiculo: { ...ids, placa: veiculoInfo.placa, modelo: veiculoInfo.modelo },
                motoristaId, motoristaNome: mot?.name || req.motorista_nome,
                trocas: ativos.map(s => ({ sistema: s.id, oleo: itens[s.id].oleo, litros: itens[s.id].litros, km_troca: km, data_troca: data })),
                pecas, necessitaCompra, compraDescricao: compraDesc, obs, fotos,
                assinatura: assinar && profile?.assinatura_digital ? profile.assinatura_digital : null,
                userId: user.id,
            });
            showToast('Troca de óleo finalizada!', 'success');
            onDone();
        } catch (e) { showToast('Erro: ' + e.message, 'error'); }
        finally { setSalvando(false); }
    };

    return (
        <ModalOverlay onClose={onClose}>
            <div className="flex justify-center pt-3 pb-1 sm:hidden"><div className="w-10 h-1 rounded-full bg-gray-300" /></div>
            <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b sticky top-0 bg-white z-10" style={{ borderColor: 'var(--color-border)' }}>
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: '#FEF3C7' }}><Icon name="Droplets" size={18} color="#D97706" /></div>
                    <h2 className="font-heading font-bold text-base sm:text-lg truncate">Finalizar {numeroRequisicao(req.numero)}</h2>
                </div>
                <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100"><Icon name="X" size={18} color="var(--color-muted-foreground)" /></button>
            </div>

            <div className="px-4 sm:px-5 py-4 space-y-4">
                {(req.servicos_solicitados || req.fotos_admin?.length > 0) && (
                    <div className="p-3 rounded-lg space-y-2" style={{ backgroundColor: '#F8FAFC' }}>
                        {req.servicos_solicitados && <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}><b>Solicitação:</b> {req.servicos_solicitados}</p>}
                        <GaleriaFotos fotos={req.fotos_admin || []} />
                    </div>
                )}

                <Field label="Placa do veículo" required>
                    <SearchableSelect value={veiculo} onChange={setVeiculo} options={veiculoOptions} placeholder="Selecione a placa..." emptyLabel="Nenhum veículo encontrado" />
                </Field>
                <Field label="Nome do motorista" required>
                    <SearchableSelect value={motoristaId} onChange={setMotoristaId} options={motoristas.map(m => ({ value: m.id, label: m.name }))} placeholder="Selecione o motorista..." emptyLabel="Nenhum motorista encontrado" />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                    <Field label="KM do veículo na troca" required>
                        <input type="number" inputMode="decimal" min="0" value={km} onChange={e => setKm(e.target.value)} className={inputCls} style={inputStyle} placeholder="Ex: 245000" />
                    </Field>
                    <Field label="Data da troca" required>
                        <input type="date" value={data} onChange={e => setData(e.target.value)} className={inputCls} style={inputStyle} />
                    </Field>
                </div>

                <div className="space-y-2">
                    <label className="block text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>Óleos trocados <span className="text-red-500">*</span></label>
                    {SISTEMAS_OLEO.map(s => {
                        const it = itens[s.id];
                        return (
                            <div key={s.id} className="rounded-lg border p-3" style={{ borderColor: it.on ? s.cor : 'var(--color-border)', backgroundColor: it.on ? s.bg : '#fff' }}>
                                <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer" style={{ color: it.on ? s.cor : 'var(--color-text-secondary)' }}>
                                    <input type="checkbox" checked={it.on} onChange={e => setItem(s.id, { on: e.target.checked })} className="w-4 h-4" />
                                    {s.label}
                                </label>
                                {it.on && (
                                    <div className="grid grid-cols-[1fr_90px] gap-2 mt-2">
                                        <SelectComOpcaoNova value={it.oleo} onChange={v => setItem(s.id, { oleo: v })} opcoes={oleosDoSistema(catalogo, s.id)}
                                            onAddNova={(nome) => addOleoNovo(s.id, nome)} placeholder="Óleo usado..." />
                                        <input type="number" inputMode="decimal" min="0" step="0.1" value={it.litros} onChange={e => setItem(s.id, { litros: e.target.value })}
                                            className={inputCls} style={inputStyle} placeholder="Litros" />
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                <div>
                    <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Peças ou acessórios complementares</label>
                    <div className="grid grid-cols-[1fr_70px_auto] gap-2">
                        <SearchableSelect value={pecaItem} onChange={setPecaItem} allowCustom
                            options={pecasCatalogo.map(p => ({ value: p.nome, label: p.nome }))} placeholder="Peça (ou digite)..." emptyLabel="Digite para usar um item novo" />
                        <input type="number" min="1" value={pecaQtd} onChange={e => setPecaQtd(e.target.value)} className={inputCls} style={inputStyle} />
                        <button type="button" onClick={adicionarPeca} className="px-3 rounded-lg text-white" style={{ backgroundColor: 'var(--color-primary)' }}><Icon name="Plus" size={16} color="#fff" /></button>
                    </div>
                    {pecas.length > 0 && (
                        <div className="mt-2 space-y-1.5">
                            {pecas.map(p => (
                                <div key={p.id} className="flex items-center gap-2 px-3 py-2 rounded-lg border text-sm" style={{ borderColor: 'var(--color-border)' }}>
                                    <span className="flex-1 truncate">{p.item}</span>
                                    <span className="text-xs font-data">x{p.quantidade}</span>
                                    <span className="text-[11px] px-1.5 py-0.5 rounded-full" style={{ backgroundColor: '#FEF9C3', color: '#B45309' }}>{p.status || 'Pendente'}</span>
                                    <button type="button" onClick={() => setPecas(l => l.filter(x => x.id !== p.id))} className="p-1 hover:bg-red-50 rounded"><Icon name="X" size={14} color="#DC2626" /></button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div>
                    <label className="flex items-center gap-2 text-sm font-medium cursor-pointer" style={{ color: 'var(--color-text-primary)' }}>
                        <input type="checkbox" checked={necessitaCompra} onChange={e => setNecessitaCompra(e.target.checked)} className="w-4 h-4" />
                        Necessita compra (óleo, peças ou serviço complementar)
                    </label>
                    {necessitaCompra && (
                        <textarea value={compraDesc} onChange={e => setCompraDesc(e.target.value)} rows={2} className={`${inputCls} mt-2`} style={inputStyle}
                            placeholder="O que precisa ser comprado/contratado? (ex.: 20 L de 15W40, filtro de combustível...)" />
                    )}
                </div>

                <Field label="Observações">
                    <textarea value={obs} onChange={e => setObs(e.target.value)} rows={3} className={inputCls} style={inputStyle} placeholder="O que foi feito, vazamentos, recomendações..." />
                </Field>

                <div>
                    <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Fotos</label>
                    <MultiFotoField fotos={fotos} onChange={setFotos} showToast={showToast} max={8} />
                </div>

                {profile?.assinatura_digital ? (
                    <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg cursor-pointer"
                        style={{ backgroundColor: assinar ? '#EFF6FF' : 'var(--color-muted)', border: `1px solid ${assinar ? '#93C5FD' : 'var(--color-border)'}` }}>
                        <input type="checkbox" checked={assinar} onChange={e => setAssinar(e.target.checked)} className="w-4 h-4" />
                        <Icon name="PenTool" size={14} color={assinar ? '#1D4ED8' : 'var(--color-muted-foreground)'} />
                        <span className="text-xs font-medium" style={{ color: assinar ? '#1D4ED8' : 'var(--color-text-secondary)' }}>Autenticar com minha assinatura digital ({profile.assinatura_digital})</span>
                    </label>
                ) : (
                    <p className="text-xs flex items-center gap-1.5" style={{ color: 'var(--color-muted-foreground)' }}>
                        <Icon name="Info" size={12} /> Você ainda não tem uma assinatura digital cadastrada. Peça ao administrador para cadastrar.
                    </p>
                )}
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 px-4 sm:px-5 pb-5 sm:justify-end">
                <button onClick={onClose} className="w-full sm:w-auto px-4 py-2.5 rounded-lg border text-sm font-medium hover:bg-gray-50 text-center" style={{ borderColor: 'var(--color-border)' }}>Cancelar</button>
                <button onClick={finalizar} disabled={salvando} className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-60" style={{ backgroundColor: '#059669' }}>
                    <Icon name="CheckCircle2" size={15} color="#fff" /> Confirmar finalização
                </button>
            </div>
        </ModalOverlay>
    );
}
