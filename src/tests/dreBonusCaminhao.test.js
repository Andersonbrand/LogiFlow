/** Bônus dos motoristas de caminhão entra como custo operacional da DRE de Caminhões. */
import { describe, it, expect, vi } from 'vitest';
vi.mock('services/supabaseClient', () => ({ supabase: {} }));
import { consolidarDreCaminhoes } from '../utils/dreCaminhoes';

describe('DRE Caminhões — bônus dos motoristas', () => {
    const base = { dreInicioISO: '2026-11-01', dreFimISO: '2026-11-30' };
    it('soma o bônus do período e abate do resultado', () => {
        const sem = consolidarDreCaminhoes({ ...base, bonusCaminhao: [] });
        const com = consolidarDreCaminhoes({ ...base, bonusCaminhao: [
            { dia: '2026-11-05', valor: 2735.16, tipo: 'Romaneio' },
            { dia: '2026-11-20', valor: 250, tipo: 'Extra' },
            { dia: '2026-10-31', valor: 999, tipo: 'Extra' },   // fora do período
        ] });
        const t = com.dreTotais || com.totais;
        expect(t.custoBonus).toBeCloseTo(2985.16);
        const ts = sem.dreTotais || sem.totais;
        expect((ts.resultadoLiquido ?? 0) - (t.resultadoLiquido ?? 0)).toBeCloseTo(2985.16);
    });
});
