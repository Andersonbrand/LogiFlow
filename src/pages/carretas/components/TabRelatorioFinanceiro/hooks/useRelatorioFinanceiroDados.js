import { useState, useEffect, useCallback, useMemo } from 'react';
import { fetchEmpresas, fetchTodosMotoristas, fetchVeiculosProprios, calcularBonusCarreteiro } from 'services/carretas';
import { calcularDreCarretas } from 'utils/dreCarretas';
import { somarDespesasPorVencimento } from 'utils/despesasParcelasUtils';

/** Estado e ações extraídos da tela — ver o componente que usa este hook. */
export function useRelatorioFinanceiroDados({ bonusConfig, captacaoConfig, showToast }) {
const hoje = new Date();

const mesAtual = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;

const [periodoInicio, setPeriodoInicio] = useState(mesAtual);

const [periodoFim,    setPeriodoFim]    = useState(mesAtual);

const [empresa,       setEmpresa]       = useState('');

const [empresas,      setEmpresas]      = useState([]);

const [motoristas,    setMotoristas]    = useState([]);

const [veiculos,      setVeiculos]      = useState([]);

const [filtroPlaca,   setFiltroPlaca]   = useState('');

// item 7
    const [dados,         setDados]         = useState(null);

const [loading,       setLoading]       = useState(false);

useEffect(() => {
        (async () => {
            try {
                const [e, m, v] = await Promise.all([fetchEmpresas(), fetchTodosMotoristas(), fetchVeiculosProprios()]);
                setEmpresas(e); setMotoristas(m.filter(x => x && (x.tipo_veiculo === 'carreta' || x.role === 'carreteiro'))); setVeiculos(v);
            } catch { /* silencioso */ }
        })();
    }, []);

const calcularRelatorio = useCallback(async () => {
        if (!periodoInicio || !periodoFim) { showToast('Selecione o período', 'error'); return; }
        if (periodoInicio > periodoFim) { showToast('A data inicial não pode ser maior que a final', 'error'); return; }

        setLoading(true);
        try {
            // Converte mês em datas
            const dataInicio = periodoInicio + '-01';
            const anoFim = Number(periodoFim.split('-')[0]);
            const mesFim = Number(periodoFim.split('-')[1]);
            const dataFim = periodoFim + '-' + String(new Date(anoFim, mesFim, 0).getDate()).padStart(2,'0');

            const d = await calcularDreCarretas({
                dataInicio, dataFim, empresaId: empresa || null, bonusConfig, captacaoConfig,
                periodoLabel: periodoInicio === periodoFim ? periodoInicio : `${periodoInicio} a ${periodoFim}`,
            });
            setDados(d);
        } catch (e) { showToast('Erro ao calcular: ' + e.message, 'error'); }
        finally { setLoading(false); }
    }, [periodoInicio, periodoFim, empresa, captacaoConfig.valorPorSaco, bonusConfig]);

// item 7: relatório por placa com export completo
    const dadosPorPlaca = useMemo(() => {
        if (!dados || !filtroPlaca) return null;
        const veic = veiculos.find(v => v.id === filtroPlaca);
        const carrg = (dados._carregamentos || []).filter(c => c.veiculo_id === filtroPlaca);
        const absts = (dados._abastecimentos || []).filter(a => a.veiculo_id === filtroPlaca);
        const viags = (dados._viagens || []).filter(v => v.veiculo_id === filtroPlaca);
        const desps = (dados._despesasExtras || []).filter(d => d.veiculo_id === filtroPlaca);
        const roms  = (dados._romaneios || []).filter(r => r.veiculo_id === filtroPlaca && r.status !== 'Cancelado');
        const diar  = (dados._diarias || []).filter(d => {
            // diárias vinculadas ao veículo via viagem
            const viagIds = viags.map(v => v.id);
            return d.viagem_id && viagIds.includes(d.viagem_id);
        });
        const receitaCarrg = carrg.reduce((s, c) => s + Number(c.valor_frete_calculado || 0), 0);
        const receitaRoms  = roms.reduce((s, r) => s + Number(r.valor_frete || 0), 0);
        const receita     = receitaCarrg + receitaRoms;
        const vDiesel     = absts.reduce((s, a) => s + Number(a.valor_diesel || 0), 0);
        const vArla       = absts.reduce((s, a) => s + Number(a.valor_arla || 0), 0);
        const combustivel = vDiesel + vArla;
        const lDiesel     = absts.reduce((s, a) => s + Number(a.litros_diesel || 0), 0);
        const lArla       = absts.reduce((s, a) => s + Number(a.litros_arla || 0), 0);
        const bonus       = viags.filter(v => v.status === 'Entrega finalizada').reduce((s, v) => s + calcularBonusCarreteiro(v.destino, bonusConfig), 0);
        const despExtra   = somarDespesasPorVencimento(desps, dados.periodoDataInicio, dados.periodoDataFim);
        const diarias     = diar.reduce((s, d) => s + Number(d.valor_total || 0), 0);
        const custoRodagem = dados.custoRodagemPorVeiculo?.[veic?.placa]?.custo || 0;
        const totalDesp   = combustivel + bonus + despExtra + diarias + custoRodagem;
        const margem      = receita - totalDesp;
        return { veic, carrg, roms, absts, viags, desps, diar, receita, receitaCarrg, receitaRoms, combustivel, vDiesel, vArla, lDiesel, lArla, bonus, despExtra, diarias, custoRodagem, totalDesp, margem };
    }, [dados, filtroPlaca, veiculos]);

    return { periodoInicio, setPeriodoInicio, periodoFim, setPeriodoFim, empresa, setEmpresa, empresas, veiculos, filtroPlaca, setFiltroPlaca, dados, loading, calcularRelatorio, dadosPorPlaca };
}
