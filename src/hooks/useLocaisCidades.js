import { useState, useEffect } from 'react';
import { fetchLocaisCidades } from 'services/carretas/fretes';

/** Localizações exatas cadastradas na Tabela de Frete (mapa { chaveCidade: { lat, lng, referencia } }). */
export function useLocaisCidades() {
    const [locais, setLocais] = useState({});
    useEffect(() => {
        let vivo = true;
        fetchLocaisCidades().then(m => { if (vivo) setLocais(m); });
        return () => { vivo = false; };
    }, []);
    return locais;
}
