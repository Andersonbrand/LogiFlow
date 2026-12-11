import { normalizarCidadeBA } from './cidadeUtils';

const semAcento = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Chave estável de uma cidade da rota: "Julião, BA" / "JULIAO,ba" / "Julião" → "juliao, ba". */
export const chaveCidade = (txt) => semAcento(normalizarCidadeBA(txt));

/**
 * Como a cidade vai para o Google Maps: com localização cadastrada usa "lat,lng" (exato, sem ambiguidade);
 * sem localização, só o nome — o Google escolhe sozinho entre localidades com o mesmo nome.
 */
export function cidadeParaMapa(cidade, locais, fallbackNome) {
    const loc = locais?.[chaveCidade(cidade)];
    if (loc && Number.isFinite(loc.lat) && Number.isFinite(loc.lng)) return `${loc.lat},${loc.lng}`;
    return fallbackNome ? fallbackNome(cidade) : String(cidade || '');
}

/** Aceita "-14.5012, -43.7011" (como o Google Maps copia ao clicar com o botão direito). */
export function lerCoordenadas(texto) {
    const m = String(texto || '').trim().replace(/;/g, ',').match(/^(-?\d{1,2}(?:[.,]\d+)?)\s*[, ]\s*(-?\d{1,3}(?:[.,]\d+)?)$/);
    if (!m) return null;
    const lat = parseFloat(m[1].replace(',', '.')), lng = parseFloat(m[2].replace(',', '.'));
    if (!(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180)) return null;
    return { lat, lng };
}
