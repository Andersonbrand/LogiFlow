import { describe, it, expect, vi } from 'vitest';
vi.mock('services/supabaseClient', () => ({ supabase: {}, subscribeTabela: () => () => {} }));
import { intervaloImpressaoGbi, agruparPorEmpresaGbi } from '../pages/entregas-gbi/imprimirGbi';

describe('impressão GBI — intervalos', () => {
    it('diário', () => expect(intervaloImpressaoGbi('diario', '2026-12-02')).toMatchObject({ inicio: '2026-12-02', fim: '2026-12-02' }));
    it('semanal vai de segunda a domingo', () => {
        // 02/12/2026 é quarta-feira → semana 30/11 a 06/12
        expect(intervaloImpressaoGbi('semanal', '2026-12-02')).toMatchObject({ inicio: '2026-11-30', fim: '2026-12-06' });
        expect(intervaloImpressaoGbi('semanal', '2026-12-06')).toMatchObject({ inicio: '2026-11-30', fim: '2026-12-06' });
    });
    it('mensal', () => expect(intervaloImpressaoGbi('mensal', '2026-02')).toMatchObject({ inicio: '2026-02-01', fim: '2026-02-28' }));
    it('agrupa por empresa ignorando acento/caixa', () => {
        const g = agruparPorEmpresaGbi([{ empresa: 'Aços Confiance' }, { empresa: 'acos confiance ' }, { empresa: 'Comercial Araguaia' }, { empresa: '' }]);
        expect(g.map(x => x.pedidos.length).sort()).toEqual([1, 1, 2]);
    });
});
