/**
 * Aviso de fim do período gratuito — configuração + estado compartilhado.
 *
 * Fluxo:
 *  1. A cada login, o dashboard mostra o aviso centralizado (LicenseNoticeModal).
 *  2. Ao clicar no X, o aviso é dispensado e passa a aparecer a faixa vermelha
 *     abaixo do header, em todas as páginas (LicenseNoticeBanner).
 *  3. No logout o estado é limpo, então o modal volta no próximo login.
 *
 * Para mudar datas/textos, edite apenas LICENSE_NOTICE abaixo.
 * Para desligar o aviso por completo: enabled: false.
 */
import { useEffect, useSyncExternalStore } from 'react';

export const LICENSE_NOTICE = {
    enabled: true,
    title: 'ATENÇÃO!',
    message:
        'O período de utilização gratuita do LogiFlow termina no dia 30/11. ' +
        'Para continuar aproveitando todas as funcionalidades do sistema sem interrupções, ' +
        'regularize seu pagamento antes do vencimento.',
    bannerText: 'O prazo de vencimento para licença gratuita do LogiFlow, expira em 30/11.',
};

const STORAGE_KEY = 'logiflow:license-notice-dismissed';
const listeners = new Set();

function read() {
    try { return sessionStorage.getItem(STORAGE_KEY) === '1'; } catch { return false; }
}

function emit() { listeners.forEach((l) => l()); }

export function dismissLicenseNotice() {
    try { sessionStorage.setItem(STORAGE_KEY, '1'); } catch { /* ignora */ }
    emit();
}

/** Chamar no logout: faz o modal reaparecer no próximo login. */
export function resetLicenseNotice() {
    try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* ignora */ }
    emit();
}

function subscribe(cb) {
    listeners.add(cb);
    return () => listeners.delete(cb);
}

/** true se o usuário já fechou o aviso central nesta sessão de login. */
export function useLicenseNoticeDismissed() {
    return useSyncExternalStore(subscribe, read, () => false);
}

// ─── Liga/desliga pelo Admin → Acesso ao sistema (app_settings, chave `aviso_cobranca`) ───
// Padrão = ligado (comportamento atual). Falha de leitura nunca desliga o aviso.
export const LICENSE_CONFIG_KEY = 'aviso_cobranca';
const PADRAO = { enabled: LICENSE_NOTICE.enabled, title: LICENSE_NOTICE.title, message: LICENSE_NOTICE.message, bannerText: LICENSE_NOTICE.bannerText };
let _cfg = PADRAO;
let _carregado = false;

/** Mescla a configuração salva (textos vazios caem no padrão). */
export function normalizarAvisoCobranca(c) {
    const t = (v, d) => (typeof v === 'string' && v.trim() ? v.trim() : d);
    return { enabled: c?.enabled !== false, title: t(c?.title, PADRAO.title), message: t(c?.message, PADRAO.message), bannerText: t(c?.bannerText, PADRAO.bannerText) };
}
export const AVISO_COBRANCA_PADRAO = PADRAO;

export function setLicenseNoticeConfig(c) { _cfg = normalizarAvisoCobranca(c); emit(); }
export function setLicenseNoticeEnabled(v) { _cfg = { ..._cfg, enabled: !!v }; emit(); }

/** Configuração completa do aviso (ligado + título + mensagem + faixa). */
export function useLicenseNoticeConfig() {
    const cfg = useSyncExternalStore(subscribe, () => _cfg, () => PADRAO);
    useEffect(() => {
        if (_carregado) return;
        _carregado = true;
        import('services/settingsService')
            .then(m => m.fetchSetting(LICENSE_CONFIG_KEY, { enabled: true }))
            .then(c => setLicenseNoticeConfig(c))
            .catch(() => { _carregado = false; });
    }, []);
    return cfg;
}

export function useLicenseNoticeEnabled() { return useLicenseNoticeConfig().enabled; }
