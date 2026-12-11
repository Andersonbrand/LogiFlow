import React, { useEffect, useState, useMemo } from 'react';
import { ModalOverlay, ModalHeader, AppIcon as Icon, Button } from 'components';
import { buscarCandidatosCidade } from 'services/carretas/fretes';
import { lerCoordenadas } from 'utils/cidadeLocal';

const osmEmbed = (lat, lng) => `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.18},${lat - 0.12},${lng + 0.18},${lat + 0.12}&layer=mapnik&marker=${lat},${lng}`;
const googleLink = (lat, lng) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

/**
 * Define a localização EXATA de uma cidade/povoado da Tabela de Frete.
 * Nomes iguais (ex.: dois "Julião" na Bahia) são listados com o município de cada um, para escolher o certo;
 * também dá para colar as coordenadas copiadas do Google Maps. O mapa e a rota do romaneio passam a usar este ponto.
 */
export default function ModalLocalizarCidade({ row, onSalvar, onClose }) {
    const [candidatos, setCandidatos] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');
    const [sel, setSel] = useState(row?.latitude != null ? { lat: Number(row.latitude), lng: Number(row.longitude), ref: row.local_referencia || 'Localização cadastrada' } : null);
    const [manual, setManual] = useState('');
    const [salvando, setSalvando] = useState(false);

    useEffect(() => {
        let vivo = true;
        setCarregando(true); setErro('');
        buscarCandidatosCidade(row.cidade)
            .then(l => { if (vivo) setCandidatos(l); })
            .catch(e => { if (vivo) setErro(e.message || 'Não foi possível buscar.'); })
            .finally(() => { if (vivo) setCarregando(false); });
        return () => { vivo = false; };
    }, [row.cidade]);

    const ambiguo = candidatos.filter(c => c.exato).length > 1;
    const manualOk = useMemo(() => lerCoordenadas(manual), [manual]);

    const escolher = (c) => setSel({ lat: c.lat, lng: c.lng, ref: `${c.nome}${c.municipio ? ` — ${c.municipio}` : ''}, ${c.estado}` });
    const usarManual = () => { if (manualOk) setSel({ lat: manualOk.lat, lng: manualOk.lng, ref: 'Coordenadas informadas (Google Maps)' }); };

    const salvar = async (limpar = false) => {
        setSalvando(true);
        try { await onSalvar(limpar ? { latitude: null, longitude: null, local_referencia: null } : { latitude: sel.lat, longitude: sel.lng, local_referencia: sel.ref }); }
        finally { setSalvando(false); }
    };

    return (
        <ModalOverlay onClose={onClose}>
            <ModalHeader title={`Localizar no mapa — ${row.cidade}`} icon="MapPin" onClose={onClose} />
            <div className="p-5 space-y-4 overflow-y-auto flex-1">
                <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
                    Escolha o ponto correto para que o mapa e o cálculo de rota dos romaneios usem exatamente este lugar, sem confundir com outra localidade de mesmo nome.
                </p>

                {ambiguo && (
                    <div className="flex items-start gap-2 px-3 py-2 rounded-lg text-xs" style={{ backgroundColor: '#FFFBEB', border: '1px solid #FCD34D', color: '#92400E' }}>
                        <Icon name="AlertTriangle" size={14} color="#D97706" className="flex-shrink-0 mt-0.5" />
                        <span><strong>Nome repetido:</strong> existem {candidatos.filter(c => c.exato).length} localidades com este nome. Confira o município de cada uma antes de escolher.</span>
                    </div>
                )}

                {carregando ? (
                    <p className="text-sm text-center py-6" style={{ color: 'var(--color-muted-foreground)' }}>Buscando localidades...</p>
                ) : erro ? (
                    <p className="text-sm px-3 py-2 rounded-lg" style={{ backgroundColor: '#FEF2F2', color: '#B91C1C' }}>{erro}</p>
                ) : candidatos.length === 0 ? (
                    <p className="text-sm px-3 py-2 rounded-lg" style={{ backgroundColor: '#F9FAFB', color: 'var(--color-muted-foreground)' }}>Nenhuma localidade encontrada com este nome. Cole as coordenadas do Google Maps abaixo.</p>
                ) : (
                    <div className="space-y-2">
                        {candidatos.slice(0, 8).map(c => {
                            const ativo = sel && Math.abs(sel.lat - c.lat) < 1e-6 && Math.abs(sel.lng - c.lng) < 1e-6;
                            return (
                                <button key={`${c.id}-${c.lat}`} type="button" onClick={() => escolher(c)}
                                    className="w-full text-left px-3 py-2.5 rounded-xl border flex items-center gap-3 transition-colors"
                                    style={{ borderColor: ativo ? '#2563EB' : 'var(--color-border)', backgroundColor: ativo ? '#EFF6FF' : '#fff' }}>
                                    <Icon name={ativo ? 'CheckCircle2' : 'MapPin'} size={18} color={ativo ? '#2563EB' : '#9CA3AF'} />
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold truncate" style={{ color: 'var(--color-text-primary)' }}>{c.nome}{c.exato ? '' : ' (nome parecido)'}</p>
                                        <p className="text-xs truncate" style={{ color: 'var(--color-muted-foreground)' }}>
                                            {c.municipio ? `Município de ${c.municipio} · ` : ''}{c.estado}{c.dica ? ' · combina com o cadastro' : ''}
                                        </p>
                                    </div>
                                    <span className="text-[11px] font-mono flex-shrink-0" style={{ color: 'var(--color-muted-foreground)' }}>{c.lat.toFixed(3)}, {c.lng.toFixed(3)}</span>
                                </button>
                            );
                        })}
                    </div>
                )}

                <div>
                    <label className="text-xs font-medium block mb-1" style={{ color: 'var(--color-muted-foreground)' }}>Ou cole as coordenadas do Google Maps (botão direito no ponto → clique nos números para copiar)</label>
                    <div className="flex gap-2">
                        <input value={manual} onChange={e => setManual(e.target.value)} placeholder="-14.5012, -43.7011"
                            className="flex-1 px-3 py-2 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" style={{ borderColor: 'var(--color-border)' }} />
                        <button type="button" onClick={usarManual} disabled={!manualOk} className="px-3 py-2 rounded-lg border text-sm font-medium hover:bg-gray-50 disabled:opacity-40" style={{ borderColor: 'var(--color-border)' }}>Usar</button>
                    </div>
                </div>

                {sel && (
                    <div className="rounded-xl overflow-hidden border" style={{ borderColor: 'var(--color-border)' }}>
                        <iframe title="Prévia da localização" src={osmEmbed(sel.lat, sel.lng)} style={{ border: 0, width: '100%', height: 220 }} loading="lazy" />
                        <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs" style={{ backgroundColor: '#F9FAFB' }}>
                            <span className="truncate" style={{ color: 'var(--color-text-primary)' }}>📍 {sel.ref}</span>
                            <a href={googleLink(sel.lat, sel.lng)} target="_blank" rel="noopener noreferrer" className="font-semibold flex-shrink-0" style={{ color: 'var(--color-primary)' }}>Conferir no Google Maps</a>
                        </div>
                    </div>
                )}
            </div>
            <div className="flex flex-wrap gap-2 sm:gap-3 p-4 sm:p-5 justify-end border-t flex-shrink-0" style={{ borderColor: 'var(--color-border)' }}>
                {row.latitude != null && <button type="button" onClick={() => salvar(true)} disabled={salvando} className="px-4 py-2 rounded-lg border text-sm font-medium hover:bg-red-50 mr-auto" style={{ borderColor: '#FCA5A5', color: '#B91C1C' }}>Remover localização</button>}
                <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border text-sm font-medium hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>Cancelar</button>
                <Button size="sm" iconName="Check" disabled={!sel || salvando} onClick={() => salvar(false)}>{salvando ? 'Salvando...' : 'Salvar localização'}</Button>
            </div>
        </ModalOverlay>
    );
}
