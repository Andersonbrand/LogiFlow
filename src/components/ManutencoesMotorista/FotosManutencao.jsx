import React from 'react';

/** Miniaturas das fotos de uma manutenção (clique abre a foto em tamanho real em nova aba). */
export default function FotosManutencao({ fotos = [], tamanho = 48 }) {
    const lista = Array.isArray(fotos) ? fotos : [];
    if (!lista.length) return null;
    return (
        <div className="flex flex-wrap gap-1.5">
            {lista.map((u, i) => (
                <a key={i} href={u} target="_blank" rel="noreferrer" title="Abrir foto">
                    <img src={u} alt={`Foto ${i + 1}`} loading="lazy" className="rounded-lg border object-cover" style={{ width: tamanho, height: tamanho, borderColor: 'var(--color-border)' }} />
                </a>
            ))}
        </div>
    );
}
