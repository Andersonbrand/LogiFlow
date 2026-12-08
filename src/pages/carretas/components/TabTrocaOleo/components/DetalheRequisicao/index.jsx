import React, { useEffect, useState } from 'react';

import { AppIcon as Icon, Field, ModalHeader, ModalOverlay } from 'components';
import { printRequisicaoOleo } from 'utils/excel';
import { fetchOleoTrocasDaRequisicao, updateOleoRequisicao, fmtData } from 'services/oleoService';
import { STATUS_OLEO_CORES, labelSistema, numeroRequisicao } from 'config/oleoConfig';

import GaleriaFotos from '../GaleriaFotos';

const COR_PECA = {
    Pendente:  { bg: '#FEF9C3', text: '#B45309' },
    Aprovado:  { bg: '#D1FAE5', text: '#065F46' },
    Reprovado: { bg: '#FEE2E2', text: '#B91C1C' },
};

// ─── Modal: detalhe da requisição + retorno do mecânico (admin) ──────────────
export default function DetalheRequisicao({ req, showToast, onClose, onChanged }) {
    const [trocas, setTrocas] = useState([]);
    const [pecas, setPecas] = useState(req.pecas_solicitadas || []);
    const [salvando, setSalvando] = useState(false);
    const st = STATUS_OLEO_CORES[req.status] || STATUS_OLEO_CORES.Pendente;

    useEffect(() => {
        fetchOleoTrocasDaRequisicao(req.id).then(setTrocas).catch(() => setTrocas([]));
    }, [req.id]);

    const responderPeca = async (id, status) => {
        const novas = pecas.map(p => (p.id === id ? { ...p, status, respondido_em: new Date().toISOString() } : p));
        setSalvando(true);
        try {
            await updateOleoRequisicao(req.id, { pecas_solicitadas: novas });
            setPecas(novas);
            showToast(status === 'Aprovado' ? 'Peça aprovada' : 'Peça reprovada', 'success');
            onChanged();
        } catch (e) { showToast('Erro: ' + e.message, 'error'); }
        finally { setSalvando(false); }
    };

    const reenviar = async () => {
        setSalvando(true);
        try {
            await updateOleoRequisicao(req.id, { status: 'Pendente' });
            showToast('Requisição reenviada ao mecânico', 'success');
            onChanged(); onClose();
        } catch (e) { showToast('Erro: ' + e.message, 'error'); }
        finally { setSalvando(false); }
    };

    const Linha = ({ rotulo, children }) => (
        <div className="flex gap-3 text-sm py-1.5 border-b last:border-b-0" style={{ borderColor: 'var(--color-border)' }}>
            <span className="w-32 flex-shrink-0 text-xs font-medium pt-0.5" style={{ color: 'var(--color-muted-foreground)' }}>{rotulo}</span>
            <span className="flex-1 min-w-0" style={{ color: 'var(--color-text-primary)' }}>{children}</span>
        </div>
    );

    return (
        <ModalOverlay onClose={onClose}>
            <ModalHeader title={`Requisição ${numeroRequisicao(req.numero)}`} icon="Droplets" onClose={onClose} />
            <div className="p-5 space-y-4 overflow-y-auto">
                <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold" style={{ backgroundColor: st.bg, color: st.text }}>{req.status}</span>
                    {req.prioridade === 'Urgente' && <span className="px-2.5 py-1 rounded-full text-xs font-semibold" style={{ backgroundColor: '#FEE2E2', color: '#B91C1C' }}>Urgente</span>}
                    {req.necessita_compra && <span className="px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1" style={{ backgroundColor: '#FFEDD5', color: '#C2410C' }}><Icon name="ShoppingCart" size={11} color="#C2410C" /> Necessita compra</span>}
                </div>

                <div className="rounded-xl border px-4 py-2" style={{ borderColor: 'var(--color-border)' }}>
                    <Linha rotulo="Veículo"><span className="font-data font-semibold">{req.veiculo_placa || '—'}</span>{req.veiculo_modelo ? ` · ${req.veiculo_modelo}` : ''}</Linha>
                    <Linha rotulo="Motorista">{req.motorista_nome || '—'}</Linha>
                    <Linha rotulo="Mecânico">{req.mecanico?.name || 'Não atribuído'}</Linha>
                    <Linha rotulo="Óleos solicitados">{(req.sistemas || []).length ? req.sistemas.map(labelSistema).join(', ') : '—'}</Linha>
                    <Linha rotulo="Serviços">{req.servicos_solicitados || '—'}</Linha>
                    <Linha rotulo="Aberta em">{fmtData(req.created_at)}</Linha>
                    {req.finalizada_em && <Linha rotulo="Finalizada em">{fmtData(req.finalizada_em)}</Linha>}
                </div>

                <GaleriaFotos fotos={req.fotos_admin || []} titulo="Fotos da solicitação" />

                {req.problema_encontrado && (
                    <div className="rounded-xl p-3 border" style={{ backgroundColor: '#FEF2F2', borderColor: '#FECACA' }}>
                        <p className="text-xs font-bold mb-1 flex items-center gap-1.5" style={{ color: '#B91C1C' }}><Icon name="AlertTriangle" size={13} color="#B91C1C" /> Problema reportado pelo mecânico</p>
                        <p className="text-sm" style={{ color: '#7F1D1D' }}>{req.problema_encontrado}</p>
                    </div>
                )}

                {trocas.length > 0 && (
                    <div>
                        <p className="text-xs font-semibold mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Trocas executadas</p>
                        <div className="rounded-xl border overflow-x-auto" style={{ borderColor: 'var(--color-border)' }}>
                            <table className="w-full text-xs min-w-[420px]">
                                <thead><tr style={{ backgroundColor: '#F8FAFC' }}>
                                    {['Sistema', 'Óleo usado', 'Litros', 'KM', 'Data'].map(h => <th key={h} className="px-3 py-2 text-left font-semibold" style={{ color: 'var(--color-muted-foreground)' }}>{h}</th>)}
                                </tr></thead>
                                <tbody>
                                    {trocas.map(t => (
                                        <tr key={t.id} className="border-t" style={{ borderColor: 'var(--color-border)' }}>
                                            <td className="px-3 py-2 font-medium">{labelSistema(t.sistema)}</td>
                                            <td className="px-3 py-2">{t.oleo}</td>
                                            <td className="px-3 py-2">{t.litros != null ? `${Number(t.litros).toLocaleString('pt-BR')} L` : '—'}</td>
                                            <td className="px-3 py-2 font-data">{t.km_troca != null ? `${Number(t.km_troca).toLocaleString('pt-BR')} km` : '—'}</td>
                                            <td className="px-3 py-2">{fmtData(t.data_troca)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {pecas.length > 0 && (
                    <div>
                        <p className="text-xs font-semibold mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>Peças / acessórios solicitados pelo mecânico</p>
                        <div className="space-y-2">
                            {pecas.map(p => {
                                const cp = COR_PECA[p.status || 'Pendente'] || COR_PECA.Pendente;
                                return (
                                    <div key={p.id} className="flex items-center gap-2 px-3 py-2 rounded-lg border" style={{ borderColor: 'var(--color-border)' }}>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium truncate">{p.item}</p>
                                            <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>Qtd.: {p.quantidade}</p>
                                        </div>
                                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold" style={{ backgroundColor: cp.bg, color: cp.text }}>{p.status || 'Pendente'}</span>
                                        {(p.status || 'Pendente') === 'Pendente' && (
                                            <>
                                                <button disabled={salvando} onClick={() => responderPeca(p.id, 'Aprovado')} title="Aprovar" className="p-1.5 rounded-lg hover:bg-green-50"><Icon name="Check" size={16} color="#059669" /></button>
                                                <button disabled={salvando} onClick={() => responderPeca(p.id, 'Reprovado')} title="Reprovar" className="p-1.5 rounded-lg hover:bg-red-50"><Icon name="X" size={16} color="#DC2626" /></button>
                                            </>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {req.necessita_compra && (
                    <div className="rounded-xl p-3 border" style={{ backgroundColor: '#FFF7ED', borderColor: '#FED7AA' }}>
                        <p className="text-xs font-bold mb-1 flex items-center gap-1.5" style={{ color: '#C2410C' }}><Icon name="ShoppingCart" size={13} color="#C2410C" /> Necessidade de compra</p>
                        <p className="text-sm" style={{ color: '#7C2D12' }}>{req.compra_descricao || 'O mecânico sinalizou necessidade de compra (óleo, peças ou serviço complementar).'}</p>
                    </div>
                )}

                {req.obs_mecanico && (
                    <Field label="Observações do mecânico"><p className="text-sm rounded-lg p-3" style={{ backgroundColor: '#F8FAFC' }}>{req.obs_mecanico}</p></Field>
                )}

                <GaleriaFotos fotos={req.fotos_mecanico || []} titulo="Fotos da execução" />

                {(req.assinatura_mecanico || req.assinatura_admin) && (
                    <div className="flex gap-6 flex-wrap text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
                        {req.assinatura_mecanico && <span className="flex items-center gap-1"><Icon name="PenTool" size={12} color="#059669" /> Mecânico: <b style={{ color: '#1D4ED8' }}>{req.assinatura_mecanico}</b></span>}
                        {req.assinatura_admin && <span className="flex items-center gap-1"><Icon name="PenTool" size={12} color="#059669" /> Responsável: <b style={{ color: '#1D4ED8' }}>{req.assinatura_admin}</b></span>}
                    </div>
                )}
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 p-5 sm:justify-end border-t flex-shrink-0" style={{ borderColor: 'var(--color-border)' }}>
                <button onClick={onClose} className="px-4 py-2.5 rounded-lg border text-sm font-medium hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>Fechar</button>
                {req.status === 'Problema Reportado' && (
                    <button onClick={reenviar} disabled={salvando} className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border text-sm font-semibold hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>
                        <Icon name="RotateCcw" size={14} /> Reenviar ao mecânico
                    </button>
                )}
                <button onClick={() => printRequisicaoOleo(req, trocas)} className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold text-white" style={{ backgroundColor: 'var(--color-primary)' }}>
                    <Icon name="Printer" size={14} color="#fff" /> Imprimir
                </button>
            </div>
        </ModalOverlay>
    );
}
