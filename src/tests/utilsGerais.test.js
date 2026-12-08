/** Testes — utilitários puros: normalização de cidade (usada no cálculo de rota) e mensagens amigáveis de erro. */
import { describe, it, expect, vi } from 'vitest';
import { normalizarCidadeBA } from '../utils/cidadeUtils';
import { mensagemAmigavel, suavizarMensagem, ehErroTecnico, diagnosticarErro } from '../utils/friendlyError';

describe('normalizarCidadeBA', () => {
    it('sempre termina em ", BA"', () => {
        expect(normalizarCidadeBA('Guanambi')).toBe('Guanambi, BA');
    });
    it('remove informação entre parênteses', () => {
        expect(normalizarCidadeBA('Caetité (Por Matina)')).toBe('Caetité, BA');
    });
    it('não duplica a UF e a coloca em maiúsculas', () => {
        expect(normalizarCidadeBA('Brumado, ba')).toBe('Brumado, BA');
        expect(normalizarCidadeBA('Brumado, BA')).toBe('Brumado, BA');
    });
    it('entrada vazia devolve texto vazio', () => {
        expect(normalizarCidadeBA('')).toBe('');
        expect(normalizarCidadeBA(null)).toBe('');
    });
});

describe('friendlyError', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    it('traduz timeout/abort para mensagem compreensível', () => {
        expect(mensagemAmigavel(new Error('signal is aborted without reason'), 'carregar')).toMatch(/não respondeu a tempo/i);
        expect(diagnosticarErro('signal is aborted without reason').codigo).toBe('LF-TIMEOUT');
    });
    it('erro desconhecido mantém o detalhe e o contexto da ação', () => {
        expect(mensagemAmigavel('falha qualquer', 'salvar o romaneio')).toBe('Não foi possível salvar o romaneio. Detalhe: falha qualquer');
    });
    it('suavizarMensagem só mexe em erros/avisos técnicos', () => {
        expect(suavizarMensagem('Salvo com sucesso', 'success')).toBe('Salvo com sucesso');
        expect(suavizarMensagem('Erro ao carregar: Too Many Requests 429', 'error')).toMatch(/^Erro ao carregar\./);
        expect(suavizarMensagem('Preencha o campo X', 'error')).toBe('Preencha o campo X');
    });
    it('ehErroTecnico reconhece apenas padrões conhecidos', () => {
        expect(ehErroTecnico('rate limit exceeded')).toBe(true);
        expect(ehErroTecnico('tudo certo')).toBe(false);
    });
});
