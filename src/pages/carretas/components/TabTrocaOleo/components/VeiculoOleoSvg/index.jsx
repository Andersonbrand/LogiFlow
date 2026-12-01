import React from 'react';

import { ALERTA_CORES } from 'config/oleoConfig';

// ─── Silhueta do veículo com os 4 pontos de óleo coloridos pelo estado ───────
// estados: { motor, diferencial, cambio, direcao } → 'ok' | 'atencao' | 'vencido' | 'sem_base' | undefined
const PONTOS = [
    { id: 'motor',       label: 'Motor',      x: 52,  y: 64, ly: 24 },
    { id: 'direcao',     label: 'Direção',    x: 72,  y: 96, ly: 118 },
    { id: 'cambio',      label: 'Câmbio',     x: 122, y: 74, ly: 24 },
    { id: 'diferencial', label: 'Diferencial', x: 214, y: 96, ly: 118 },
];

export default function VeiculoOleoSvg({ estados = {}, width = 300 }) {
    return (
        <svg viewBox="0 0 320 130" width={width} style={{ maxWidth: '100%', height: 'auto' }} role="img" aria-label="Pontos de óleo do veículo">
            <style>{`@keyframes oleoPulso { 0% { r: 9; opacity: .9; } 100% { r: 19; opacity: 0; } } .oleo-pulso { animation: oleoPulso 1.6s ease-out infinite; }`}</style>

            {/* chão */}
            <line x1="6" y1="110" x2="314" y2="110" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" />

            {/* chassi */}
            <rect x="14" y="78" width="292" height="9" rx="3" fill="#CBD5E1" />
            {/* baú / carroceria */}
            <rect x="150" y="38" width="156" height="40" rx="5" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="2" />
            <line x1="150" y1="52" x2="306" y2="52" stroke="#E2E8F0" strokeWidth="2" />
            {/* cabine */}
            <path d="M14 78 V52 Q14 44 22 44 H64 L92 62 V78 Z" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2" strokeLinejoin="round" />
            <path d="M44 50 H62 L80 62 H44 Z" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" strokeLinejoin="round" />
            {/* rodas */}
            {[72, 214, 262].map(cx => (
                <g key={cx}>
                    <circle cx={cx} cy="94" r="16" fill="#1E293B" />
                    <circle cx={cx} cy="94" r="7" fill="#94A3B8" />
                </g>
            ))}

            {/* pontos */}
            {PONTOS.map(p => {
                const st = estados[p.id] || 'sem_base';
                const cor = ALERTA_CORES[st]?.cor || '#94A3B8';
                return (
                    <g key={p.id}>
                        <line x1={p.x} y1={p.ly + (p.ly < 60 ? 4 : -10)} x2={p.x} y2={p.y} stroke={cor} strokeWidth="1.5" strokeDasharray="3 3" />
                        {st === 'vencido' && <circle className="oleo-pulso" cx={p.x} cy={p.y} r="9" fill={cor} />}
                        <circle cx={p.x} cy={p.y} r="9" fill={cor} stroke="#fff" strokeWidth="2.5" />
                        <path d={`M${p.x} ${p.y - 5} c0 0 -4 4.5 -4 7 a4 4 0 0 0 8 0 c0 -2.5 -4 -7 -4 -7 Z`} fill="#fff" />
                        <text x={p.x} y={p.ly} textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">{p.label}</text>
                    </g>
                );
            })}
        </svg>
    );
}
