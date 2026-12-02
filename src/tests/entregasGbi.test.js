/**
 * Testes — Entregas GBI: frete por item (5% cimento / 3% demais) e resumo por empresa.
 * Regras que afetam diretamente o valor financeiro cobrado.
 */
import { describe, it, expect, vi } from 'vitest';

vi.mock('services/supabaseClient', () => ({ supabase: {} }));

import { calcularFreteGbi, detectarCategoriaGbi, resumoPorEmpresaGbi, chaveEmpresaGbi } from '../services/entregasGbiService';

describe('detectarCategoriaGbi', () => {
    it('identifica cimento pela descrição ou pela categoria do material', () => {
        expect(detectarCategoriaGbi('Cimento CP-II 50kg')).toBe('Cimento');
        expect(detectarCategoriaGbi('Saco 50kg', 'CIMENTO')).toBe('Cimento');
    });
    it('qualquer outro item é "Outros"', () => {
        expect(detectarCategoriaGbi('Argamassa AC-II')).toBe('Outros');
        expect(detectarCategoriaGbi('', null)).toBe('Outros');
    });
});

describe('calcularFreteGbi', () => {
    it('aplica 5% no cimento e 3% nos demais, somando por pedido', () => {
        const r = calcularFreteGbi([
            { categoria: 'Cimento', valor: 1000 },
            { categoria: 'Outros', valor: 500 },
        ]);
        expect(r.freteCimento).toBeCloseTo(50);
        expect(r.freteOutros).toBeCloseTo(15);
        expect(r.freteTotal).toBeCloseTo(65);
        expect(r.valorTotal).toBe(1500);
    });
    it('arredonda o frete de cada item em centavos', () => {
        const r = calcularFreteGbi([{ categoria: 'Outros', valor: 33.33 }]);
        expect(r.itens[0].frete).toBe(1);
    });
    it('categoria desconhecida cai na regra de "Outros" e valor inválido vira zero', () => {
        const r = calcularFreteGbi([{ categoria: 'Telha', valor: 'abc' }]);
        expect(r.valorTotal).toBe(0);
        expect(r.itens[0].percentual).toBe(0.03);
    });
    it('lista vazia não quebra', () => {
        expect(calcularFreteGbi().freteTotal).toBe(0);
    });
});

describe('resumoPorEmpresaGbi', () => {
    const entregas = [
        { empresa: 'Confiance',          status: 'Entregue', itens: [{ categoria: 'Cimento', valor: 1000 }] },
        { empresa: 'Confiance Industria', status: 'Pendente', alerta: true, itens: [{ categoria: 'Outros', valor: 1000 }] },
        { empresa: 'Outra Ltda',          status: 'Cancelado', itens: [{ categoria: 'Cimento', valor: 9999 }] },
        { empresa: '',                    status: 'Pendente', itens: [] },
    ];
    it('trata "Confiance" e "Confiance Industria" como a mesma empresa', () => {
        expect(chaveEmpresaGbi('Confiance')).toBe(chaveEmpresaGbi('Confiance Industria'));
    });
    it('agrupa por empresa, ignora cancelados e conta entregues/pendências/alertas', () => {
        const r = resumoPorEmpresaGbi(entregas);
        const conf = r.find(x => x.pedidos === 2);
        expect(conf).toBeTruthy();
        expect(conf.entregues).toBe(1);
        expect(conf.pendentes).toBe(1);
        expect(conf.alertas).toBe(1);
        expect(conf.frete).toBeCloseTo(80);
        expect(r.some(x => x.nome === 'Outra Ltda')).toBe(false);
        expect(r.some(x => x.nome === 'Sem empresa')).toBe(true);
    });
});

describe('percentuais editáveis do frete GBI', () => {
    it('usa os percentuais configurados pelo admin e volta ao padrão', async () => {
        const { setPercentuaisGbi, rotuloPctGbi } = await import('../services/entregasGbiService');
        setPercentuaisGbi({ cimento: 4, outros: 2.5 });
        const r = calcularFreteGbi([{ categoria: 'Cimento', valor: 1000 }, { categoria: 'Outros', valor: 1000 }]);
        expect(r.freteCimento).toBeCloseTo(40);
        expect(r.freteOutros).toBeCloseTo(25);
        expect(rotuloPctGbi('Outros')).toBe('2,5%');
        setPercentuaisGbi({ cimento: 5, outros: 3 });
        expect(calcularFreteGbi([{ categoria: 'Cimento', valor: 1000 }]).freteTotal).toBeCloseTo(50);
    });
});
