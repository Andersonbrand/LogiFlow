import { describe, it, expect, beforeEach } from 'vitest';
import { chaveRascunhoManutencao, salvarRascunhoManutencao, lerRascunhoManutencao, limparRascunhoManutencao } from '../components/ManutencoesMotorista/rascunhoManutencao';

const form = (o = {}) => ({ data_manutencao: '2026-12-09', placa: 'ABC1D23', oficina: 'Oficina X', km: '1000', servico: 'Troca', observacao: 'ok', valor: 100, fotos: ['data:image/jpeg;base64,AAA'], ...o });

describe('rascunho do formulário de manutenção', () => {
    const k = chaveRascunhoManutencao('caminhao', 'u1');
    beforeEach(() => localStorage.clear());

    it('guarda e recupera o que foi preenchido (inclusive fotos)', () => {
        salvarRascunhoManutencao(k, form());
        expect(lerRascunhoManutencao(k)).toMatchObject({ oficina: 'Oficina X', km: '1000', fotos: ['data:image/jpeg;base64,AAA'] });
    });
    it('limpar remove o rascunho', () => {
        salvarRascunhoManutencao(k, form());
        limparRascunhoManutencao(k);
        expect(lerRascunhoManutencao(k)).toBeNull();
    });
    it('formulário vazio não vira rascunho', () => {
        salvarRascunhoManutencao(k, form({ oficina: '', servico: '', observacao: '', km: '', valor: '', fotos: [] }));
        expect(lerRascunhoManutencao(k)).toBeNull();
    });
    it('rascunho velho (mais de 6 h) é descartado', () => {
        localStorage.setItem(k, JSON.stringify({ ts: Date.now() - 7 * 3600 * 1000, form: form() }));
        expect(lerRascunhoManutencao(k)).toBeNull();
    });
    it('cada usuário/origem tem o seu rascunho', () => {
        salvarRascunhoManutencao(k, form());
        expect(lerRascunhoManutencao(chaveRascunhoManutencao('carreta', 'u1'))).toBeNull();
        expect(lerRascunhoManutencao(chaveRascunhoManutencao('caminhao', 'u2'))).toBeNull();
    });
});
