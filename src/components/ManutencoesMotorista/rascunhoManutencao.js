// Rascunho do formulário de manutenção: guarda o que o motorista já preencheu para o caso de o celular
// recarregar/fechar a página enquanto o app da câmera está aberto (comum em aparelhos com pouca memória).
const VALIDADE_MS = 6 * 60 * 60 * 1000; // 6 horas

export const chaveRascunhoManutencao = (origem, userId) => `logiflow:rascunho-manutencao:${origem || 'x'}:${userId || 'x'}`;

export function lerRascunhoManutencao(chave) {
    try {
        const r = JSON.parse(localStorage.getItem(chave) || 'null');
        if (!r || !r.form || Date.now() - r.ts > VALIDADE_MS) { if (r) localStorage.removeItem(chave); return null; }
        return r.form;
    } catch { return null; }
}

export function salvarRascunhoManutencao(chave, form) {
    const vazio = !form.oficina && !form.servico && !form.observacao && form.km === '' && form.valor === '' && !(form.fotos || []).length;
    try {
        if (vazio) { localStorage.removeItem(chave); return; }
        localStorage.setItem(chave, JSON.stringify({ ts: Date.now(), form }));
    } catch {
        // fotos grandes podem estourar a cota do navegador: guarda ao menos os campos de texto
        try { localStorage.setItem(chave, JSON.stringify({ ts: Date.now(), form: { ...form, fotos: [] } })); } catch { /* sem espaço: segue sem rascunho */ }
    }
}

export function limparRascunhoManutencao(chave) {
    try { localStorage.removeItem(chave); } catch { /* ignore */ }
}
