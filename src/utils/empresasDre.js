const semAcento = (n) => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

/**
 * Nomes que são a MESMA empresa. Em caminhões o cadastro antigo usava "Confiance"; nas carretas
 * (cadastro de Empresas) é "Confiance Industria". Tudo vira o nome canônico abaixo, então a DRE
 * soma caminhões + carretas numa linha só.
 */
export const EMPRESA_CANONICA = {
    'confiance': 'Confiance Industria',
    'confiance industria': 'Confiance Industria',
    'industria confiance': 'Confiance Industria',
    'confiance industrial': 'Confiance Industria',
};
export const nomeCanonicoEmpresa = (n) => {
    const limpo = String(n || 'Sem empresa').replace(/\s+/g, ' ').trim();
    return EMPRESA_CANONICA[semAcento(limpo)] || limpo;
};

/** Normaliza nome de empresa: sem acento, sem espaços duplicados, minúsculo, aliases unificados. */
export const chaveEmpresa = (n) => semAcento(nomeCanonicoEmpresa(n));
const limpaNome = (n) => nomeCanonicoEmpresa(n);

/**
 * Agrupa linhas { nome, valor, carregamentos?, romaneios?, caminhoes?, qtd? } por empresa (chave normalizada),
 * somando valores e origens. Mantém o nome mais completo/primeiro encontrado.
 */
export function agruparEmpresas(linhas = []) {
    const mapa = new Map();
    linhas.forEach(l => {
        const k = chaveEmpresa(l.nome);
        const a = mapa.get(k) || { nome: limpaNome(l.nome), valor: 0, carregamentos: 0, romaneios: 0, caminhoes: 0, qtd: 0 };
        a.valor += Number(l.valor || 0);
        a.carregamentos += Number(l.carregamentos || 0);
        a.romaneios += Number(l.romaneios || 0);
        a.caminhoes += Number(l.caminhoes || 0);
        a.qtd += Number(l.qtd || 0);
        mapa.set(k, a);
    });
    return [...mapa.values()].filter(x => Math.abs(x.valor) > 0.009).sort((a, b) => b.valor - a.valor);
}

/** Soma `v` em `mapa[nome]` reaproveitando a chave já existente com o mesmo nome normalizado. */
export function somarEmpresa(mapa, nome, v) {
    const k = chaveEmpresa(nome);
    const existente = Object.keys(mapa).find(n => chaveEmpresa(n) === k);
    const alvo = existente ?? limpaNome(nome);
    mapa[alvo] = (mapa[alvo] || 0) + Number(v || 0);
}
