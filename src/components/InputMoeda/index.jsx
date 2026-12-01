import React from 'react';

const fmt = (n) => (Number.isFinite(n) ? n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '');

/**
 * Campo de valor em R$ com máscara contábil: digita-se só números e eles "entram" pela direita
 * (1 → R$ 0,01 · 15000 → R$ 150,00). value: número (ou '' vazio) · onChange(número | '').
 */
export default function InputMoeda({ value, onChange, className, style, placeholder = 'R$ 0,00', ...rest }) {
    const n = value === '' || value == null ? null : Number(value);
    const handle = (e) => {
        const digitos = e.target.value.replace(/\D/g, '').slice(0, 12);
        onChange(digitos ? Number(digitos) / 100 : '');
    };
    return <input {...rest} type="text" inputMode="numeric" value={n == null ? '' : fmt(n)} onChange={handle} className={className} style={style} placeholder={placeholder} />;
}
