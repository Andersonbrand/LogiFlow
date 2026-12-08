import { useState, useCallback, useEffect, useRef } from 'react';
import { fetchRomaneios } from 'services/romaneio';
import { fetchVehicles } from 'services/vehicleService';
import { fetchDespesasCaminhoes } from 'services/despesas/caminhoesDespesas';
import { fetchMotoristasCaminhao, fetchDiarias, fetchAbastecimentos, fetchRomaneiosCarretasCaminhao } from 'services/carretas';
import { fetchDadosMargemFrete } from 'services/custosFrotaService';
import { fetchBonusCaminhaoDre } from 'services/bonificacaoService';
import { useRecarregarAoVoltar } from 'hooks/useRecarregarAoVoltar';
import { mesAtualLocal } from '../utils/helpers';

/** Estado e ações extraídos da tela — ver o componente que usa este hook. */
export function useRelatoriosDados({ showToast }) {
const [romaneios, setRomaneios] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [despesasCaminhoes, setDespesasCaminhoes] = useState([]);
    const [diariasAvulsasCaminhao, setDiariasAvulsasCaminhao] = useState([]);
    const [abastecimentosCaminhao, setAbastecimentosCaminhao] = useState([]);
    const [dadosMargemCaminhao, setDadosMargemCaminhao] = useState(null);
    const [bonusCaminhao, setBonusCaminhao] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dreCarregando, setDreCarregando] = useState(false);
    const idsCaminhaoRef = useRef([]);
    // Período padrão = mês (atual). Só muda quando o usuário escolhe outro mês ou um atalho (7d/30d/90d/1 ano).
    const [periodo, setPeriodo] = useState('mes'); // 'mes' | '7' | '30' | '90' | '365'
    const [mesRef, setMesRef] = useState(() => mesAtualLocal());
    const [dreMesInicio, setDreMesInicio] = useState(() => new Date().toISOString().slice(0, 7));
    const [dreMesFim, setDreMesFim] = useState(() => new Date().toISOString().slice(0, 7));
    const [tab, setTab] = useState('operacional');
    const [empresaFiltro, setEmpresaFiltro] = useState('Comercial Araguaia');
    const [mesFiltro, setMesFiltro] = useState(() => new Date().toISOString().slice(0, 7)); // YYYY-MM

    const load = useCallback(async () => {
        try {
            setLoading(true);
            const [rom, veh, desp, motorCaminhao, romCarCam] = await Promise.all([
                fetchRomaneios(), fetchVehicles(), fetchDespesasCaminhoes(), fetchMotoristasCaminhao(),
                fetchRomaneiosCarretasCaminhao().catch(() => []),
            ]);
            // romaneios de caminhão lançados em Carretas também compõem a DRE/relatórios de Caminhões
            setRomaneios([...(rom || []), ...(romCarCam || [])]); setVehicles(veh); setDespesasCaminhoes(desp);
            // Diárias avulsas e dados de margem (custo de rodagem) só são buscados ao clicar em "Gerar DRE"
            const idsCaminhao = (motorCaminhao || []).map(m => m.id);
            idsCaminhaoRef.current = idsCaminhao;
            // Custo real de combustível: vem dos registros de abastecimento feitos
            // por cada motorista de caminhão (cadastro de motorista), não da previsão
            // de consumo lançada dentro do romaneio.
            const todosAbast = await fetchAbastecimentos();
            const idsCaminhaoSet = new Set(idsCaminhao);
            setAbastecimentosCaminhao((todosAbast || []).filter(a => idsCaminhaoSet.has(a.motorista_id)));
        } catch (err) { showToast('Erro: ' + err.message, 'error'); }
        finally { setLoading(false); }
    }, []); // eslint-disable-line

    /** Busca só o que a DRE de Caminhões precisa e a tela ainda não tem (acionado pelo botão "Gerar DRE"). */
    const carregarDadosDre = useCallback(async ({ mesIni, mesFim } = {}) => {
        setDreCarregando(true);
        try {
            const ids = idsCaminhaoRef.current;
            // Bônus dos motoristas (Veículos → Bônus): busca só o intervalo escolhido para a DRE
            let intervalo = {};
            if (mesIni && mesFim) {
                const [ay, am] = mesFim.split('-').map(Number);
                intervalo = { dataInicio: `${mesIni}-01`, dataFim: `${mesFim}-${String(new Date(ay, am, 0).getDate()).padStart(2, '0')}` };
            }
            const [margem, diavs, bonus] = await Promise.all([
                fetchDadosMargemFrete('caminhao').catch(() => null),
                ids.length > 0 ? fetchDiarias({ motoristasIds: ids }) : Promise.resolve([]),
                fetchBonusCaminhaoDre(intervalo),
            ]);
            setDadosMargemCaminhao(margem);
            setBonusCaminhao(bonus || []);
            setDiariasAvulsasCaminhao(diavs || []);
        } finally { setDreCarregando(false); }
    }, []);

    useEffect(() => { load(); }, [load]);
    useRecarregarAoVoltar(load);

    // Recarrega romaneios ao trocar empresa ou mês na aba Por Empresa
    useEffect(() => {
        if (tab !== 'empresas') return;
        Promise.all([fetchRomaneios(), fetchRomaneiosCarretasCaminhao().catch(() => [])])
            .then(([a, b]) => setRomaneios([...(a || []), ...(b || [])]))
            .catch(err => showToast('Erro ao atualizar: ' + err.message, 'error'));
    }, [tab, empresaFiltro, mesFiltro]);

    return { romaneios, vehicles, despesasCaminhoes, diariasAvulsasCaminhao, bonusCaminhao, abastecimentosCaminhao, dadosMargemCaminhao, loading, dreCarregando, carregarDadosDre, periodo, setPeriodo, mesRef, setMesRef, dreMesInicio, setDreMesInicio, dreMesFim, setDreMesFim, tab, setTab, empresaFiltro, setEmpresaFiltro, mesFiltro, setMesFiltro };
}
