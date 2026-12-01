import React, { useState, useEffect } from 'react';

import { AppIcon as Icon } from 'components';

// ─── Miniaturas de fotos + visualizador com setas (← →) ──────────────────────
export default function GaleriaFotos({ fotos = [], titulo }) {
    const [idx, setIdx] = useState(null);

    useEffect(() => {
        if (idx == null) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape') setIdx(null);
            if (e.key === 'ArrowRight') setIdx(i => (i + 1) % fotos.length);
            if (e.key === 'ArrowLeft')  setIdx(i => (i - 1 + fotos.length) % fotos.length);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [idx, fotos.length]);

    if (!fotos.length) return null;

    return (
        <div>
            {titulo && <p className="text-xs font-semibold mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>{titulo}</p>}
            <div className="flex flex-wrap gap-2">
                {fotos.map((f, i) => (
                    <button key={i} type="button" onClick={() => setIdx(i)} className="rounded-lg overflow-hidden border hover:opacity-90"
                        style={{ width: 64, height: 64, borderColor: 'var(--color-border)' }}>
                        <img src={f} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                    </button>
                ))}
            </div>

            {idx != null && (
                <div className="fixed inset-0 z-[400] flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.88)' }} onClick={() => setIdx(null)}>
                    <button type="button" onClick={() => setIdx(null)} aria-label="Fechar"
                        className="absolute top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}>
                        <Icon name="X" size={20} color="#fff" />
                    </button>
                    {fotos.length > 1 && (
                        <>
                            <button type="button" aria-label="Foto anterior" onClick={(e) => { e.stopPropagation(); setIdx((idx - 1 + fotos.length) % fotos.length); }}
                                className="absolute left-3 sm:left-6 w-11 h-11 rounded-full flex items-center justify-center" style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}>
                                <Icon name="ChevronLeft" size={24} color="#fff" />
                            </button>
                            <button type="button" aria-label="Próxima foto" onClick={(e) => { e.stopPropagation(); setIdx((idx + 1) % fotos.length); }}
                                className="absolute right-3 sm:right-6 w-11 h-11 rounded-full flex items-center justify-center" style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}>
                                <Icon name="ChevronRight" size={24} color="#fff" />
                            </button>
                        </>
                    )}
                    <img src={fotos[idx]} alt={`Foto ${idx + 1}`} onClick={(e) => e.stopPropagation()}
                        style={{ maxWidth: '88vw', maxHeight: '86vh', objectFit: 'contain', borderRadius: 8 }} />
                    <span className="absolute bottom-4 text-xs text-white/80">{idx + 1} / {fotos.length}</span>
                </div>
            )}
        </div>
    );
}
