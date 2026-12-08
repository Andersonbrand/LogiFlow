import React, { useMemo } from 'react';
import { ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Bar, PieChart, Pie, Cell } from 'recharts';
import { AppIcon as Icon } from 'components';
<<<<<<< HEAD
import { calcularFreteGbi, rotuloPctGbi, usePercentuaisGbi, useOpcoesGbi, resumoPorEmpresaGbi, STATUS_GBI, STATUS_GBI_CORES } from 'services/entregasGbiService';
=======
import { calcularFreteGbi, rotuloPctGbi, usePercentuaisGbi, resumoPorEmpresaGbi, STATUS_GBI, STATUS_GBI_CORES } from 'services/entregasGbiService';
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31

const BRL = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const BRLc = v => Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
const PCT = v => `${(Number(v) || 0).toFixed(1).replace('.', ',')}%`;
const COR = { cimento: '#D97706', outros: '#7C3AED', valor: '#059669', frete: '#2563EB' };

function Ranking({ titulo, icone, linhas, fmt = BRL, cor = '#2563EB', vazio = 'Sem dados no período.' }) {
    const max = Math.max(...linhas.map(l => l.valor), 0) || 1;
    return (
        <div className="bg-white rounded-xl border shadow-sm" style={{ borderColor: 'var(--color-border)' }}>
            <div className="px-4 py-3 border-b flex items-center gap-2" style={{ borderColor: 'var(--color-border)', backgroundColor: '#F8FAFC' }}>
                <Icon name={icone} size={15} color="var(--color-muted-foreground)" />
                <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>{titulo}</h3>
            </div>
            <div className="p-4 space-y-3">
                {linhas.length === 0 && <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>{vazio}</p>}
                {linhas.map(l => (
                    <div key={l.nome}>
                        <div className="flex justify-between items-baseline gap-2 text-xs mb-1">
                            <span className="font-medium truncate" style={{ color: 'var(--color-text-primary)' }}>{l.nome}</span>
                            <span className="font-data font-semibold flex-shrink-0">{fmt(l.valor)}{l.sub ? <span className="ml-1.5 font-normal" style={{ color: 'var(--color-muted-foreground)' }}>{l.sub}</span> : null}</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-gray-100 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${(l.valor / max) * 100}%`, backgroundColor: cor }} /></div>
                    </div>
                ))}
            </div>
        </div>
    );
}

/** Dashboard de Entregas em GBI — recebe os pedidos já filtrados (período/status/motorista/busca). */
export default function DashboardGbi({ entregas, onExportar }) {
    const pct = usePercentuaisGbi();
<<<<<<< HEAD
    const { status: statusLista } = useOpcoesGbi();
=======
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31
    const d = useMemo(() => {
        const validas = entregas.filter(e => e.status !== 'Cancelado');
        const calc = validas.map(e => ({ e, c: calcularFreteGbi(e.itens) }));
        const soma = f => calc.reduce((s, x) => s + f(x), 0);
        const valor = soma(x => x.c.valorTotal), frete = soma(x => x.c.freteTotal);
        const cimento = soma(x => x.c.freteCimento), outros = soma(x => x.c.freteOutros);
        const status = STATUS_GBI.map(s => ({ nome: s, qtd: entregas.filter(e => e.status === s).length }));
        const porEmpresa = resumoPorEmpresaGbi(entregas);
        const alertas = entregas.filter(e => e.alerta && e.status !== 'Cancelado');

        const acum = (chaveFn, valFn) => {
            const m = new Map();
            calc.forEach(x => { chaveFn(x).forEach(([k, share]) => { const a = m.get(k) || { nome: k, valor: 0, pedidos: 0 }; a.valor += valFn(x) * share; a.pedidos += share; m.set(k, a); }); });
            return [...m.values()].sort((a, b) => b.valor - a.valor);
        };
        // pedido com mais de um motorista/placa: divide o frete igualmente
        const porMot = acum(x => { const ms = (x.e.motoristas || []).filter(m => m.nome); return ms.length ? ms.map(m => [m.nome, 1 / ms.length]) : [['Sem motorista', 1]]; }, x => x.c.freteTotal);
        const porPlaca = acum(x => { const ms = (x.e.motoristas || []).filter(m => m.placa); return ms.length ? ms.map(m => [m.placa, 1 / ms.length]) : [['Sem placa', 1]]; }, x => x.c.freteTotal);
        const porCliente = acum(x => [[x.e.cliente || 'Sem cliente', 1]], x => x.c.valorTotal);

        const mat = new Map();
        calc.forEach(x => x.c.itens.forEach(i => { const k = i.descricao || 'Item'; const a = mat.get(k) || { nome: k, valor: 0, qtd: 0, unidade: i.unidade }; a.valor += i.valor; a.qtd += Number(i.quantidade) || 0; mat.set(k, a); }));
        const porMaterial = [...mat.values()].sort((a, b) => b.valor - a.valor);

        // Materiais mais ENTREGUES (quantidade): só pedidos Entregue/Parcial; no Parcial desconta o que faltou
        const ent = new Map();
        entregas.filter(e => e.status === 'Entregue' || e.status === 'Parcial').forEach(e => {
            const falt = new Map((e.itens_faltantes || []).map(f => [f.descricao, Number(f.quantidade_pendente ?? f.quantidade) || 0]));
            (e.itens || []).forEach(i => {
                const q = Math.max(0, (Number(i.quantidade) || 0) - (e.status === 'Parcial' ? (falt.get(i.descricao) || 0) : 0));
                if (!q) return;
                const k = `${i.descricao || 'Item'}|${i.unidade || ''}`;
                const a = ent.get(k) || { nome: i.descricao || 'Item', unidade: i.unidade || '', valor: 0, pedidos: 0 };
                a.valor += q; a.pedidos += 1; ent.set(k, a);
            });
        });
        const maisEntregues = [...ent.values()].sort((a, b) => b.valor - a.valor);

        // série temporal: por dia (ou por mês se o período for longo)
        const dias = new Map();
        calc.forEach(x => { const k = String(x.e.data_entrega).slice(0, 10); const a = dias.get(k) || { k, frete: 0, valor: 0 }; a.frete += x.c.freteTotal; a.valor += x.c.valorTotal; dias.set(k, a); });
        let serie = [...dias.values()].sort((a, b) => a.k.localeCompare(b.k));
        let porMes = false;
        if (serie.length > 45) {
            porMes = true;
            const meses = new Map();
            serie.forEach(s => { const k = s.k.slice(0, 7); const a = meses.get(k) || { k, frete: 0, valor: 0 }; a.frete += s.frete; a.valor += s.valor; meses.set(k, a); });
            serie = [...meses.values()];
        }
        serie = serie.map(s => ({ ...s, rotulo: porMes ? `${s.k.slice(5, 7)}/${s.k.slice(2, 4)}` : `${s.k.slice(8, 10)}/${s.k.slice(5, 7)}` }));
        return { porEmpresa, alertas, validas: validas.length, valor, frete, cimento, outros, status, porMot, porPlaca, porCliente, porMaterial, maisEntregues, serie, porMes };
<<<<<<< HEAD
    }, [entregas, pct, statusLista.length]);
=======
    }, [entregas, pct]);
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31

    const n = d.validas;
    const kpis = [
        { l: 'Pedidos (sem cancelados)', v: n, c: '#1D4ED8', bg: '#EFF6FF', i: 'Package', sub: `${d.status.find(s => s.nome === 'Entregue').qtd} entregues · ${d.status.find(s => s.nome === 'Pendente').qtd + d.status.find(s => s.nome === 'Parcial').qtd} pendentes/parciais` },
        { l: 'Valor dos pedidos', v: BRL(d.valor), c: '#065F46', bg: '#D1FAE5', i: 'DollarSign', sub: `ticket médio ${BRL(n ? d.valor / n : 0)}` },
        { l: 'Frete total', v: BRL(d.frete), c: '#BE123C', bg: '#FFE4E6', i: 'Wallet', sub: `${PCT(d.valor ? (d.frete / d.valor) * 100 : 0)} do valor vendido` },
        { l: 'Frete médio / pedido', v: BRL(n ? d.frete / n : 0), c: '#7C3AED', bg: '#EDE9FE', i: 'Calculator', sub: `${d.porMot.filter(m => m.nome !== 'Sem motorista').length} motorista(s)` },
        { l: `Frete — cimento (${rotuloPctGbi('Cimento')})`, v: BRL(d.cimento), c: '#B45309', bg: '#FEF9C3', i: 'Truck', sub: PCT(d.frete ? (d.cimento / d.frete) * 100 : 0) + ' do frete' },
        { l: 'Frete — demais (3%)', v: BRL(d.outros), c: '#6D28D9', bg: '#F3E8FF', i: 'Truck', sub: PCT(d.frete ? (d.outros / d.frete) * 100 : 0) + ' do frete' },
    ];
    const mix = [{ nome: `Cimento (${rotuloPctGbi('Cimento')})`, v: d.cimento, c: COR.cimento }, { nome: `Demais itens (${rotuloPctGbi('Outros')})`, v: d.outros, c: COR.outros }].filter(x => x.v > 0);

    if (!entregas.length) return <div className="bg-white rounded-xl border p-12 text-center text-sm" style={{ borderColor: 'var(--color-border)', color: 'var(--color-muted-foreground)' }}>Nenhum pedido no período/filtros selecionados.</div>;

    const totEmp = d.porEmpresa.reduce((a, e) => ({ pedidos: a.pedidos + e.pedidos, valor: a.valor + e.valor, cimento: a.cimento + e.freteCimento, outros: a.outros + e.freteOutros, frete: a.frete + e.frete }), { pedidos: 0, valor: 0, cimento: 0, outros: 0, frete: 0 });

    return (
        <div className="space-y-5">
            <div className="flex justify-end">
                <button type="button" onClick={onExportar} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium hover:bg-gray-50" style={{ borderColor: 'var(--color-border)' }}>
                    <Icon name="FileDown" size={14} /> Exportar dashboard (Excel)
                </button>
            </div>

            {d.alertas.length > 0 && (
                <div className="rounded-xl border" style={{ borderColor: '#FCA5A5', backgroundColor: '#FEF2F2' }}>
                    <div className="px-4 py-3 border-b flex items-center gap-2" style={{ borderColor: '#FCA5A5' }}>
                        <Icon name="AlertTriangle" size={16} color="#DC2626" />
                        <h3 className="text-sm font-bold" style={{ color: '#B91C1C' }}>Entregas com alerta ({d.alertas.length})</h3>
                    </div>
                    <div className="p-4 space-y-2">
                        {d.alertas.map(e => (
                            <div key={e.id} className="text-xs p-2.5 rounded-lg bg-white border" style={{ borderColor: '#FECACA' }}>
                                <p><strong className="font-data">{e.numero_pedido}</strong> · {e.empresa || 'Sem empresa'} · {e.cliente || 'Sem cliente'}{e.cidade ? ` (${e.cidade})` : ''} · <span className="font-semibold">{e.status}</span></p>
                                {(e.itens_faltantes || []).length > 0 && <p className="mt-0.5">Faltou: {e.itens_faltantes.map(i => i.descricao).join('; ')}</p>}
                                {e.baixa_obs && <p className="mt-0.5 italic" style={{ color: '#991B1B' }}>💬 {e.baixa_obs}</p>}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="bg-white rounded-xl border shadow-sm overflow-x-auto" style={{ borderColor: 'var(--color-border)' }}>
                <div className="px-4 py-3 border-b flex items-center gap-2" style={{ borderColor: 'var(--color-border)', backgroundColor: '#F8FAFC' }}>
                    <Icon name="Building2" size={15} color="var(--color-muted-foreground)" />
                    <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>Entregas e frete por empresa</h3>
                </div>
                <table className="w-full text-sm">
                    <thead className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
                        <tr>
                            <th className="px-4 py-2 text-left font-medium">Empresa</th>
                            <th className="px-3 py-2 text-right font-medium">Pedidos</th>
                            <th className="px-3 py-2 text-right font-medium">Pendentes</th>
                            <th className="px-3 py-2 text-right font-medium">Valor</th>
                            <th className="px-3 py-2 text-right font-medium">Frete cimento ({rotuloPctGbi('Cimento')})</th>
                            <th className="px-3 py-2 text-right font-medium">Frete demais (3%)</th>
                            <th className="px-4 py-2 text-right font-medium">Frete total</th>
                            <th className="px-3 py-2 text-right font-medium">% frete</th>
                        </tr>
                    </thead>
                    <tbody>
                        {d.porEmpresa.map(e => (
                            <tr key={e.nome} className="border-t" style={{ borderColor: 'var(--color-border)' }}>
                                <td className="px-4 py-2 font-medium">{e.nome}{e.alertas > 0 && <span className="ml-2 text-[10px] font-bold px-1.5 py-0.5 rounded-full" style={{ backgroundColor: '#DC2626', color: '#fff' }}>🚨 {e.alertas}</span>}</td>
                                <td className="px-3 py-2 text-right font-data">{e.pedidos}</td>
                                <td className="px-3 py-2 text-right font-data">{e.pendentes}</td>
                                <td className="px-3 py-2 text-right font-data">{BRL(e.valor)}</td>
                                <td className="px-3 py-2 text-right font-data">{BRL(e.freteCimento)}</td>
                                <td className="px-3 py-2 text-right font-data">{BRL(e.freteOutros)}</td>
                                <td className="px-4 py-2 text-right font-data font-semibold" style={{ color: '#BE123C' }}>{BRL(e.frete)}</td>
                                <td className="px-3 py-2 text-right font-data text-xs">{PCT(totEmp.frete ? (e.frete / totEmp.frete) * 100 : 0)}</td>
                            </tr>
                        ))}
                        <tr className="border-t font-bold" style={{ borderColor: 'var(--color-border)', backgroundColor: '#F8FAFC' }}>
                            <td className="px-4 py-2">TOTAL</td>
                            <td className="px-3 py-2 text-right font-data">{totEmp.pedidos}</td>
                            <td className="px-3 py-2 text-right font-data">{d.porEmpresa.reduce((s, e) => s + e.pendentes, 0)}</td>
                            <td className="px-3 py-2 text-right font-data">{BRL(totEmp.valor)}</td>
                            <td className="px-3 py-2 text-right font-data">{BRL(totEmp.cimento)}</td>
                            <td className="px-3 py-2 text-right font-data">{BRL(totEmp.outros)}</td>
                            <td className="px-4 py-2 text-right font-data" style={{ color: '#BE123C' }}>{BRL(totEmp.frete)}</td>
                            <td className="px-3 py-2 text-right font-data text-xs">100%</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
                {kpis.map(k => (
                    <div key={k.l} className="bg-white rounded-xl border p-4 shadow-sm" style={{ borderColor: 'var(--color-border)' }}>
                        <div className="flex items-center gap-2 mb-1">
                            <div className="rounded-lg flex items-center justify-center" style={{ width: 28, height: 28, backgroundColor: k.bg }}><Icon name={k.i} size={14} color={k.c} /></div>
                            <span className="text-xs leading-tight" style={{ color: 'var(--color-muted-foreground)' }}>{k.l}</span>
                        </div>
                        <p className="text-lg font-bold font-data break-all" style={{ color: k.c }}>{k.v}</p>
                        <p className="text-[11px] mt-0.5" style={{ color: 'var(--color-muted-foreground)' }}>{k.sub}</p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl border shadow-sm xl:col-span-2" style={{ borderColor: 'var(--color-border)' }}>
                    <div className="px-4 py-3 border-b" style={{ borderColor: 'var(--color-border)', backgroundColor: '#F8FAFC' }}>
                        <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>Valor vendido e frete {d.porMes ? 'por mês' : 'por dia'}</h3>
                    </div>
                    <div className="p-4" style={{ height: 280 }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={d.serie} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                                <XAxis dataKey="rotulo" tick={{ fontSize: 11 }} />
                                <YAxis tick={{ fontSize: 11 }} tickFormatter={BRLc} width={60} />
                                <Tooltip formatter={(v, n2) => [BRL(v), n2]} />
                                <Bar dataKey="valor" name="Valor dos pedidos" fill={COR.valor} radius={[4, 4, 0, 0]} />
                                <Bar dataKey="frete" name="Frete" fill={COR.frete} radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="px-4 pb-3 flex gap-4 text-xs" style={{ color: 'var(--color-muted-foreground)' }}>
                        <span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: COR.valor }} />Valor dos pedidos</span>
                        <span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: COR.frete }} />Frete</span>
                    </div>
                </div>

                <div className="bg-white rounded-xl border shadow-sm" style={{ borderColor: 'var(--color-border)' }}>
                    <div className="px-4 py-3 border-b" style={{ borderColor: 'var(--color-border)', backgroundColor: '#F8FAFC' }}>
                        <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>De onde vem o frete</h3>
                    </div>
                    <div className="p-4">
                        {mix.length ? (
                            <>
                                <div style={{ height: 170 }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart><Pie data={mix} dataKey="v" nameKey="nome" innerRadius={48} outerRadius={72} paddingAngle={2}>{mix.map(m => <Cell key={m.nome} fill={m.c} />)}</Pie><Tooltip formatter={v => BRL(v)} /></PieChart>
                                    </ResponsiveContainer>
                                </div>
                                <div className="space-y-1.5 mt-2">
                                    {mix.map(m => (
                                        <div key={m.nome} className="flex justify-between text-xs"><span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: m.c }} />{m.nome}</span><span className="font-data font-semibold">{BRL(m.v)} · {PCT(d.frete ? (m.v / d.frete) * 100 : 0)}</span></div>
                                    ))}
                                </div>
                            </>
                        ) : <p className="text-xs" style={{ color: 'var(--color-muted-foreground)' }}>Sem frete no período.</p>}
                        <div className="mt-4 pt-3 border-t space-y-1.5" style={{ borderColor: 'var(--color-border)' }}>
                            <p className="text-xs font-semibold mb-1" style={{ color: 'var(--color-text-secondary)' }}>Pedidos por status</p>
                            {d.status.map(s => { const cor = STATUS_GBI_CORES[s.nome]; return (
                                <div key={s.nome} className="flex justify-between items-center text-xs"><span className="px-2 py-0.5 rounded-full font-semibold" style={{ backgroundColor: cor.bg, color: cor.text }}>{s.nome}</span><span className="font-data font-semibold">{s.qtd}</span></div>
                            ); })}
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Ranking titulo="Frete por motorista" icone="User" cor="#2563EB" linhas={d.porMot.slice(0, 8).map(m => ({ nome: m.nome, valor: m.valor, sub: `${Math.round(m.pedidos * 10) / 10} ped.` }))} />
                <Ranking titulo="Frete por placa" icone="Truck" cor="#7C3AED" linhas={d.porPlaca.slice(0, 8).map(m => ({ nome: m.nome, valor: m.valor, sub: `${Math.round(m.pedidos * 10) / 10} ped.` }))} />
                <Ranking titulo="Maiores clientes (valor dos pedidos)" icone="Users" cor="#059669" linhas={d.porCliente.slice(0, 8).map(m => ({ nome: m.nome, valor: m.valor, sub: `${Math.round(m.pedidos)} ped.` }))} />
                <Ranking titulo="Materiais mais entregues em Guanambi (quantidade)" icone="PackageCheck" cor="#059669" fmt={v => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
                    linhas={d.maisEntregues.slice(0, 10).map(m => ({ nome: m.nome, valor: m.valor, sub: `${m.unidade} · ${m.pedidos} ped.` }))} vazio="Nenhuma entrega concluída no período." />
                <Ranking titulo="Materiais mais vendidos (valor)" icone="Package" cor="#D97706" linhas={d.porMaterial.slice(0, 8).map(m => ({ nome: m.nome, valor: m.valor, sub: m.qtd ? `${m.qtd.toLocaleString('pt-BR')} ${m.unidade || ''}` : '' }))} />
            </div>
        </div>
    );
}
