import { agruparEmpresas } from 'utils/empresasDre';
import React from 'react';
import { AppIcon as Icon } from 'components';
import { brl, fmtPctDre, exportDreExcel, printDre } from 'utils/dreModel';

/**
 * Demonstrativo de Resultado (DRE) — mesmo layout da DRE de Carretas.
 * Recebe um "modelo de DRE" (ver utils/dreModel.js) e renderiza cards de
 * resumo + demonstrativo, com botões de Exportar Excel e Imprimir.
 */
export default function DreDemonstrativo({ dre, nomeArquivo, mostrarBotoes = true }) {
    if (!dre) return null;
    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-3 justify-between px-1">
                <div className="flex items-center gap-2">
                    <Icon name="Calendar" size={16} color="var(--color-muted-foreground)" />
                    <span className="text-sm font-medium" style={{ color: 'var(--color-muted-foreground)' }}>
                        Período: <strong style={{ color: 'var(--color-text-primary)' }}>{dre.periodo}</strong>
                    </span>
                </div>
                {mostrarBotoes && (
                    <div className="flex flex-wrap gap-2">
                        <button onClick={() => exportDreExcel(dre, nomeArquivo)}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium hover:bg-gray-50 transition-colors bg-white"
                            style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}>
                            <Icon name="FileDown" size={16} /> Exportar Excel
                        </button>
                        <button onClick={() => printDre(dre)}
                            className="flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium hover:bg-gray-50 transition-colors bg-white"
                            style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}>
                            <Icon name="Printer" size={16} /> Imprimir
                        </button>
                    </div>
                )}
            </div>

            {(dre.kpis || []).length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {dre.kpis.map(k => (
                        <div key={k.l} className="bg-white rounded-xl border p-4 shadow-sm" style={{ borderColor: 'var(--color-border)' }}>
                            <div className="flex items-center gap-2 mb-2">
                                <div className="rounded-lg flex items-center justify-center" style={{ width: 30, height: 30, backgroundColor: k.bg }}>
                                    <Icon name={k.i} size={15} color={k.c} />
                                </div>
                                <span className="text-xs font-medium" style={{ color: 'var(--color-muted-foreground)' }}>{k.l}</span>
                            </div>
                            <p className="text-lg font-bold font-data leading-tight break-all" style={{ color: k.c }}>{brl(k.v)}</p>
                            {k.sub && <p className="text-xs mt-1" style={{ color: 'var(--color-muted-foreground)' }}>{k.sub}</p>}
                        </div>
                    ))}
                </div>
            )}

            <div className="bg-white rounded-xl border shadow-sm overflow-x-auto" style={{ borderColor: 'var(--color-border)' }}>
                <div className="px-5 py-3 border-b flex items-center gap-2" style={{ borderColor: 'var(--color-border)', backgroundColor: '#F8FAFC' }}>
                    <Icon name="FileText" size={16} color="var(--color-muted-foreground)" />
                    <h3 className="font-heading font-semibold text-sm" style={{ color: 'var(--color-text-primary)' }}>
                        {dre.titulo || 'Demonstrativo de Resultado (DRE)'}
                    </h3>
                </div>
                <div className="p-5 space-y-1">
                    {(dre.rows || []).map((r, i) => {
                        if (r.t === 'secao') return (
                            <div key={i} className="flex justify-between py-2 border-b mt-2 first:mt-0" style={{ borderColor: '#F1F5F9' }}>
                                <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: r.cor || '#15803D' }}>{r.label}</span>
                            </div>
                        );
                        if (r.t === 'linha') return (
                            <div key={i} className="flex justify-between py-1.5 pl-3 gap-3">
                                <span className="text-sm" style={{ color: 'var(--color-text-primary)' }}>{r.label}</span>
                                <span className="font-data font-semibold whitespace-nowrap" style={{ color: r.cor || '#15803D' }}>{r.neg ? `(${brl(r.valor)})` : brl(r.valor)}</span>
                            </div>
                        );
                        if (r.t === 'sub') return (
                            <div key={i} className="flex justify-between py-1 pl-6 gap-3">
                                <span className="text-xs" style={{ color: r.cor || 'var(--color-muted-foreground)' }}>↳ {r.label}</span>
                                <span className="text-xs font-data whitespace-nowrap" style={{ color: r.cor || 'var(--color-muted-foreground)' }}>{brl(r.valor)}</span>
                            </div>
                        );
                        if (r.t === 'nota') return (
                            <div key={i} className="py-1 pl-6">
                                <span className="text-xs" style={{ color: r.aviso ? '#B45309' : 'var(--color-muted-foreground)' }}>{r.label}</span>
                            </div>
                        );
                        if (r.t === 'margem') {
                            const bruta = r.kind === 'bruta';
                            const pos = Number(r.valor) >= 0;
                            const cor = bruta ? '#15803D' : (pos ? '#1D4ED8' : '#DC2626');
                            return (
                                <div key={i} className="flex justify-between py-2.5 px-3 rounded-lg mt-2 gap-3" style={{
                                    backgroundColor: bruta ? '#F0FDF4' : (pos ? '#EFF6FF' : '#FEF2F2'),
                                    border: bruta ? 'none' : `1px solid ${pos ? '#BFDBFE' : '#FECACA'}`,
                                }}>
                                    <div>
                                        <span className={`text-sm ${bruta ? 'font-semibold' : 'font-bold'}`} style={{ color: cor }}>{r.label}</span>
                                        {r.pct != null && (
                                            <span className="ml-2 text-xs px-1.5 py-0.5 rounded-full font-medium"
                                                style={{ backgroundColor: bruta ? '#DCFCE7' : (pos ? '#DBEAFE' : '#FEE2E2'), color: cor }}>
                                                {fmtPctDre(r.pct)}
                                            </span>
                                        )}
                                    </div>
                                    <span className="font-data font-bold whitespace-nowrap" style={{ color: cor }}>{brl(r.valor)}</span>
                                </div>
                            );
                        }
                        return null;
                    })}
                </div>
            </div>

            {(dre.porEmpresa || []).length > 0 && (() => {
                const lista = agruparEmpresas(dre.porEmpresa);
                const total = lista.reduce((sm, x) => sm + x.valor, 0);
                const temOrigem = lista.some(x => x.carregamentos || x.romaneios || x.caminhoes);
                return (
                <div className="bg-white rounded-xl border shadow-sm overflow-x-auto" style={{ borderColor: 'var(--color-border)' }}>
                    <div className="px-5 py-3 border-b" style={{ borderColor: 'var(--color-border)', backgroundColor: '#F8FAFC' }}>
                        <div className="flex items-center gap-2">
                            <Icon name="Building2" size={16} color="var(--color-muted-foreground)" />
                            <h3 className="font-heading font-semibold text-sm" style={{ color: 'var(--color-text-primary)' }}>Receita por Empresa</h3>
                        </div>
                        <p className="text-xs mt-1" style={{ color: 'var(--color-muted-foreground)' }}>
                            Quanto de frete foi faturado para cada empresa (cliente) no período. O percentual é a participação da empresa no faturamento total.
                            Romaneios com mais de uma empresa são divididos pelos pedidos de cada uma. "Sem empresa" são fretes sem empresa informada.
                        </p>
                    </div>
                    <div className="p-5 space-y-3">
                        {lista.map(({ nome, valor, carregamentos, romaneios, caminhoes, qtd }) => {
                            const pct = total > 0 ? (valor / total) * 100 : 0;
                            const partes = [
                                carregamentos ? `Carretas · carregamentos ${brl(carregamentos)}` : null,
                                romaneios ? `Carretas · romaneios ${brl(romaneios)}` : null,
                                caminhoes ? `Caminhões · romaneios ${brl(caminhoes)}` : null,
                            ].filter(Boolean);
                            return (
                                <div key={nome}>
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>{nome}</span>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>{pct.toFixed(1)}%</span>
                                            <span className="font-data font-semibold text-green-700">{brl(valor)}</span>
                                        </div>
                                    </div>
                                    <div className="w-full h-1.5 rounded-full bg-gray-100 overflow-hidden">
                                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: '#059669' }} />
                                    </div>
                                    {temOrigem && partes.length > 0 && (
                                        <p className="text-[11px] mt-1" style={{ color: 'var(--color-muted-foreground)' }}>
                                            {partes.join('  ·  ')}{qtd ? `  ·  ${qtd} frete${qtd !== 1 ? 's' : ''}` : ''}
                                        </p>
                                    )}
                                </div>
                            );
                        })}
                        <div className="flex justify-between items-center pt-3 border-t text-sm font-semibold" style={{ borderColor: 'var(--color-border)' }}>
                            <span>Total atribuído às empresas</span>
                            <span className="font-data text-green-700">{brl(total)}</span>
                        </div>
                        {dre.porEmpresaNota && <p className="text-xs" style={{ color: '#B45309' }}>{dre.porEmpresaNota}</p>}
                    </div>
                </div>
                );
            })()}
        </div>
    );
}
