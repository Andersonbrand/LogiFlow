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
<<<<<<< HEAD

describe('impressão GBI — separação por motorista/placa', () => {
    const ped = (n, mot, placa, v) => ({ numero_pedido: n, empresa: 'Aços Confiance', status: 'Pendente', data_entrega: '2026-12-07', cliente: 'X', cidade: 'Guanambi', forma_pagamento: 'Boleto',
        motoristas: mot ? [{ nome: mot, placa }] : [], itens: [{ descricao: 'Cimento', categoria: 'Cimento', quantidade: 1, valor: v }] });
    const lista = [ped('1', 'Ana', 'AAA1A11', 100), ped('2', 'Bruno', 'BBB2B22', 200), ped('3', 'Ana', 'AAA1A11', 50), ped('4', null, '', 10)];

    it('liga: um bloco por motorista, com subtotal, e "Sem motorista" por último', async () => {
        const { montarHtmlImpressaoGbi } = await import('../pages/entregas-gbi/imprimirGbi');
        const html = montarHtmlImpressaoGbi(lista, { rotulo: 'Dia', agruparMotorista: true });
        expect((html.match(/class="gh"/g) || []).length).toBe(3);
        expect(html.indexOf('Ana (AAA1A11)')).toBeLessThan(html.indexOf('Bruno (BBB2B22)'));
        expect(html.indexOf('Bruno (BBB2B22)')).toBeLessThan(html.indexOf('Sem motorista'));
        expect(html).toContain('Subtotal');
    });
    it('desliga: lista única com a coluna Motorista / placa', async () => {
        const { montarHtmlImpressaoGbi } = await import('../pages/entregas-gbi/imprimirGbi');
        const html = montarHtmlImpressaoGbi(lista, { rotulo: 'Dia', agruparMotorista: false });
        expect(html).not.toContain('class="gh"');
        expect(html).toContain('Motorista / placa');
    });
});

describe('status editáveis do GBI', () => {
    it('status personalizado entra na lista e ganha cor neutra; os do sistema não somem', async () => {
        const m = await import('../services/entregasGbiService');
        m.setStatusGbi(['Pendente', 'Aguardando carga']);
        expect(m.STATUS_GBI).toEqual(expect.arrayContaining(['Pendente', 'Parcial', 'Entregue', 'Cancelado', 'Aguardando carga']));
        expect(m.STATUS_GBI_CORES['Aguardando carga']).toBeTruthy();
        expect(m.STATUS_GBI_CORES.Entregue.bg).toBe('#D1FAE5');
        m.setStatusGbi(['Pendente', 'Parcial', 'Entregue', 'Cancelado']);
    });
});
=======
>>>>>>> e54d1d88a62daa46872219036758f939e03c3c31
