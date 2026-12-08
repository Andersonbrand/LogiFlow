import React from 'react';

// ─── Banner ilustrativo do módulo (SVG original: gota de óleo + engrenagens girando) ───
export default function OleoBanner() {
    return (
        <div className="relative overflow-hidden rounded-2xl" style={{ background: 'linear-gradient(120deg, #0F172A 0%, #92400E 60%, #D97706 100%)' }}>
            <style>{`
                @keyframes oleoGira { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                @keyframes oleoGiraInv { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
                @keyframes oleoGota { 0% { transform: translateY(-6px); opacity: 0; } 20% { opacity: 1; } 80% { opacity: 1; } 100% { transform: translateY(22px); opacity: 0; } }
                .oleo-eng-grande { animation: oleoGira 14s linear infinite; transform-origin: 50px 50px; }
                .oleo-eng-pequena { animation: oleoGiraInv 9s linear infinite; transform-origin: 20px 20px; }
                .oleo-gota { animation: oleoGota 2.4s ease-in infinite; }
            `}</style>

            <svg className="absolute inset-0 w-full h-full opacity-[0.07]" preserveAspectRatio="xMidYMid slice">
                <pattern id="oleoGridPattern" width="26" height="26" patternUnits="userSpaceOnUse">
                    <circle cx="2" cy="2" r="1.4" fill="#fff" />
                </pattern>
                <rect width="100%" height="100%" fill="url(#oleoGridPattern)" />
            </svg>

            <div className="relative flex items-center justify-between gap-4 px-6 py-6 sm:px-8 sm:py-7">
                <div>
                    <p className="text-[11px] font-bold uppercase tracking-widest mb-1" style={{ color: '#FDE68A' }}>Módulo · Oficina</p>
                    <h2 className="text-xl sm:text-2xl font-black text-white mb-1">Gestão de Troca de Óleo</h2>
                    <p className="text-sm max-w-md" style={{ color: '#FEF3C7' }}>
                        Requisições para a oficina, execução pelo mecânico e previsão automática da próxima troca de motor, diferencial, câmbio e direção hidráulica.
                    </p>
                </div>

                <div className="relative hidden sm:flex items-center justify-center flex-shrink-0" style={{ width: 170, height: 120 }}>
                    {/* engrenagem pequena */}
                    <svg className="absolute" style={{ left: 0, bottom: 0, opacity: 0.55 }} width="44" height="44" viewBox="0 0 40 40">
                        <g className="oleo-eng-pequena"><Engrenagem cx={20} cy={20} r={12} dentes={8} /></g>
                    </svg>
                    {/* engrenagem grande */}
                    <svg className="absolute" style={{ right: 4, bottom: -6 }} width="100" height="100" viewBox="0 0 100 100">
                        <g className="oleo-eng-grande"><Engrenagem cx={50} cy={50} r={32} dentes={12} /></g>
                    </svg>
                    {/* gota de óleo */}
                    <svg className="relative" style={{ left: -18, top: -4 }} width="64" height="88" viewBox="0 0 64 88">
                        <path d="M32 4 C32 4 8 34 8 54 a24 24 0 0 0 48 0 C56 34 32 4 32 4 Z" fill="#FBBF24" stroke="#FFFBEB" strokeWidth="2.5" />
                        <path d="M20 54 a12 12 0 0 0 10 12" fill="none" stroke="#FFFBEB" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
                        <ellipse className="oleo-gota" cx="32" cy="78" rx="3.5" ry="5" fill="#FBBF24" />
                    </svg>
                </div>
            </div>
        </div>
    );
}

function Engrenagem({ cx, cy, r, dentes }) {
    const passo = 360 / dentes;
    return (
        <g>
            {Array.from({ length: dentes }).map((_, i) => (
                <rect key={i} x={cx - r * 0.14} y={cy - r - r * 0.22} width={r * 0.28} height={r * 0.34} rx={r * 0.06}
                    fill="#FFFBEB" transform={`rotate(${i * passo} ${cx} ${cy})`} />
            ))}
            <circle cx={cx} cy={cy} r={r} fill="#FFFBEB" />
            <circle cx={cx} cy={cy} r={r * 0.5} fill="#92400E" />
            <circle cx={cx} cy={cy} r={r * 0.22} fill="#FFFBEB" />
        </g>
    );
}
