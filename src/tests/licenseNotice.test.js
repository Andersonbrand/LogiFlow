import { describe, it, expect } from 'vitest';
import { normalizarAvisoCobranca, AVISO_COBRANCA_PADRAO } from '../utils/licenseNotice';

describe('aviso de cobrança — normalização', () => {
    it('nunca configurado usa o padrão', () => {
        const n = normalizarAvisoCobranca({ enabled: true });
        expect(n.message).toBe(AVISO_COBRANCA_PADRAO.message);
    });
    it('texto salvo em branco continua em branco ("sem texto")', () => {
        const n = normalizarAvisoCobranca({ enabled: true, title: '', message: '  ', bannerText: '' });
        expect(n.title).toBe(''); expect(n.message).toBe(''); expect(n.bannerText).toBe('');
    });
    it('enabled:false desliga', () => {
        expect(normalizarAvisoCobranca({ enabled: false }).enabled).toBe(false);
    });
});
