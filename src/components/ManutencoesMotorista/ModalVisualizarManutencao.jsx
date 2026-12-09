import React from 'react';
import { ModalOverlay, ModalHeader, AppIcon as Icon } from 'components';
import { imprimirManutencoes } from './imprimirManutencao';

const BRL = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const FMT = d => (d ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString('pt-BR') : '—');

const Campo = ({ l, children, className = '' }) => (
    <div className={`rounded-xl border p-3 ${className}`} style={{ borderColor: 'var(--color-border)' }}>
        <span className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>{l}</span>
        <div className="font-semibold text-sm mt-0.5 break-words">{children}</div>
    </div>
);

/** Visualização de um registro de manutenção (com fotos) + impressão. */
export default function ModalVisualizarManutencao({ m, onClose, onEditar, onExcluir, semImprimir = false }) {
    if (!m) return null;
    const fotos = Array.isArray(m.fotos_urls) ? m.fotos_urls : [];
    return (
        <ModalOverlay onClose={onClose}>
            <ModalHeader title="Manutenção" icon="Wrench" onClose={onClose} />
            <div className="p-5 space-y-3 overflow-y-auto flex-1">
                <div className="grid grid-cols-2 gap-3">
                    <Campo l="Data">{FMT(m.data_manutencao)}</Campo>
                    <Campo l="Placa"><span className="font-data">{m.placa}</span> <span className="text-xs font-normal" style={{ color: 'var(--color-muted-foreground)' }}>{m.origem === 'carreta' ? 'Carreta' : 'Caminhão'}</span></Campo>
                    {m.motorista?.name && <Campo l="Motorista">{m.motorista.name}</Campo>}
                    <Campo l="KM do veículo"><span className="font-data">{m.km != null && m.km !== '' ? Number(m.km).toLocaleString('pt-BR') : '—'}</span></Campo>
                    <Campo l="Oficina" className="col-span-2">{m.oficina}</Campo>
                    <Campo l="Serviço realizado" className="col-span-2">{m.servico}{m.observacao && <span className="block text-xs font-normal mt-1" style={{ color: 'var(--color-muted-foreground)' }}>{m.observacao}</span>}</Campo>
                    <Campo l="Valor final" className="col-span-2"><span className="font-data text-lg" style={{ color: '#7C3AED' }}>{BRL(m.valor)}</span></Campo>
                </div>
                <div>
                    <p className="text-xs font-semibold mb-2" style={{ color: 'var(--color-muted-foreground)' }}>Fotos ({fotos.length})</p>
                    {fotos.length === 0 ? <p className="text-xs italic" style={{ color: 'var(--color-muted-foreground)' }}>Nenhuma foto anexada.</p> : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {fotos.map((u, i) => (
                                <a key={i} href={u} target="_blank" rel="noreferrer" title="Abrir em tamanho real">
                                    <img src={u} alt={`Foto ${i + 1}`} loading="lazy" className="w-full h-28 object-cover rounded-lg border" style={{ borderColor: 'var(--color-border)' }} />
                                </a>
                            ))}
                        </div>
                    )}
                </div>
            </div>
            <div className="flex flex-wrap gap-2 sm:gap-3 p-4 sm:p-5 justify-end border-t flex-shrink-0" style={{ borderColor: 'var(--color-border)' }}>
                <button onClick={onClose} className="px-4 py-2 rounded-lg border text-sm font-medium hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>Fechar</button>
                {onExcluir && <button onClick={() => onExcluir(m)} className="px-4 py-2 rounded-lg border text-sm font-medium hover:bg-red-50" style={{ borderColor: '#FCA5A5', color: '#B91C1C' }}>Excluir</button>}
                {onEditar && <button onClick={() => onEditar(m)} className="px-4 py-2 rounded-lg border text-sm font-medium hover:bg-blue-50" style={{ borderColor: '#93C5FD', color: '#1D4ED8' }}>Editar</button>}
                {!semImprimir && <button onClick={() => imprimirManutencoes(m)} className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white" style={{ backgroundColor: 'var(--color-primary)' }}><Icon name="Printer" size={14} color="#fff" /> Imprimir</button>}
            </div>
        </ModalOverlay>
    );
}
