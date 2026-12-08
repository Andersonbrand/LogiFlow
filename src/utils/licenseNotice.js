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
 * Para desligar o aviso por completo: enabled: false (ou pelo Admin → Acesso ao sistema).
 * Textos em branco no Admin = aquele texto não é exibido (aviso central e/ou faixa vermelha).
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
// O aviso só aparece depois que a configuração foi lida do banco E está ligada: antes disso (ou se a
// leitura falhar) nada é exibido — assim o aviso desativado nunca "pisca" nem volta por falha de rede.
export const LICENSE_CONFIG_KEY = 'aviso_cobranca';
const PADRAO = { enabled: LICENSE_NOTICE.enabled, title: LICENSE_NOTICE.title, message: LICENSE_NOTICE.message, bannerText: LICENSE_NOTICE.bannerText };
export const AVISO_COBRANCA_PADRAO = PADRAO;

const ESTADO_INICIAL = { enabled: false, title: '', message: '', bannerText: '', loaded: false };
let _estado = ESTADO_INICIAL;
let _ts = 0;
let _ligado = false;
let _tentativas = 0;

/**
 * Normaliza a configuração salva. Texto ausente (nunca salvo) usa o padrão; texto salvo em branco
 * continua em branco — é assim que o admin escolhe "sem texto".
 */
export function normalizarAvisoCobranca(c) {
    const t = (v, d) => (typeof v === 'string' ? v.trim() : d);
    return { enabled: c?.enabled !== false, title: t(c?.title, PADRAO.title), message: t(c?.message, PADRAO.message), bannerText: t(c?.bannerText, PADRAO.bannerText) };
}

function aplicar(c) { _estado = { ...normalizarAvisoCobranca(c), loaded: true }; _ts = Date.now(); emit(); }

export function setLicenseNoticeConfig(c) { aplicar(c); }
export function setLicenseNoticeEnabled(v) { _estado = { ..._estado, enabled: !!v, loaded: true }; emit(); }

async function recarregar() {
    try {
        const m = await import('services/settingsService');
        m.limparCacheSettings();
        aplicar(await m.fetchSetting(LICENSE_CONFIG_KEY, { enabled: true }));
        _tentativas = 0;
    } catch {
        // falhou: mantém o que já estava (oculto se nunca carregou) e tenta de novo algumas vezes
        if (_tentativas++ < 3) setTimeout(recarregar, 4000 * _tentativas);
    }
}

function ligarAtualizacoes() {
    if (_ligado) return;
    _ligado = true;
    recarregar();
    // admin alterou em outro lugar → atualiza na hora; e ao voltar para a aba
    import('services/supabaseClient').then(({ subscribeTabela }) => subscribeTabela('app_settings', recarregar)).catch(() => {});
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') recarregar(); });
}

/** Configuração completa do aviso (carregada + ligado + título + mensagem + faixa). */
export function useLicenseNoticeConfig() {
    const cfg = useSyncExternalStore(subscribe, () => _estado, () => ESTADO_INICIAL);
    useEffect(() => {
        ligarAtualizacoes();
        if (_ligado && Date.now() - _ts > 60000) recarregar();
    }, []);
    return cfg;
}

export function useLicenseNoticeEnabled() { const c = useLicenseNoticeConfig(); return c.loaded && c.enabled; }
