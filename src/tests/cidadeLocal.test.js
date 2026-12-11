import { describe, it, expect } from 'vitest';
import { chaveCidade, cidadeParaMapa, lerCoordenadas } from '../utils/cidadeLocal';

describe('localização exata das cidades', () => {
    it('chave ignora acento, caixa e UF ausente', () => {
        expect(chaveCidade('Julião, BA')).toBe('juliao, ba');
        expect(chaveCidade('JULIAO')).toBe('juliao, ba');
        expect(chaveCidade('Riacho de Santana (Por Matina)')).toBe('riacho de santana, ba');
    });
    it('com localização cadastrada o mapa recebe lat,lng; sem ela, o nome', () => {
        const locais = { 'juliao, ba': { lat: -14.5, lng: -43.7, referencia: 'Julião — Malhada' } };
        expect(cidadeParaMapa('Julião, BA', locais)).toBe('-14.5,-43.7');
        expect(cidadeParaMapa('Carinhanha, BA', locais, c => `${c}, Brasil`)).toBe('Carinhanha, BA, Brasil');
    });
    it('lê coordenadas coladas do Google Maps', () => {
        expect(lerCoordenadas('-14.5012, -43.7011')).toEqual({ lat: -14.5012, lng: -43.7011 });
        expect(lerCoordenadas('-14,5012 -43,7011')).toEqual({ lat: -14.5012, lng: -43.7011 });
        expect(lerCoordenadas('abc')).toBeNull();
        expect(lerCoordenadas('120, 10')).toBeNull();
    });
});
