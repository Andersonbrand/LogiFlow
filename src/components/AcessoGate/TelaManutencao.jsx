import React from 'react';
import AppIcon from 'components/AppIcon';

/** Tela "Sistema em manutenção" — usada pelo AcessoGate e pelo login. */
export default function TelaManutencao({ manutencao, onSair, labelSair = 'Sair', overlay = false }) {
    return (
        <div className={overlay ? 'fixed inset-0 z-[300] flex items-center justify-center px-4' : 'min-h-screen flex items-center justify-center px-4'}
            style={overlay ? { backgroundColor: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(4px)' } : { backgroundColor: '#F8FAFC' }}>
            <div className="max-w-md w-full bg-white rounded-2xl p-8 text-center" style={{ boxShadow: '0 8px 40px rgba(0,0,0,0.10)', border: '1px solid #F1F5F9' }}>
                <div className="w-16 h-16 rounded-2xl mx-auto mb-5 flex items-center justify-center" style={{ backgroundColor: '#FFFBEB' }}>
                    <AppIcon name="Wrench" size={30} color="#D97706" />
                </div>
                <h1 className="text-xl font-black text-slate-800 mb-2">Sistema em manutenção</h1>
                <p className="text-sm text-slate-500 leading-relaxed mb-2">
                    {manutencao?.mensagem || 'Estamos realizando uma atualização. O acesso será liberado em breve.'}
                </p>
                {manutencao?.previsao_retorno && (
                    <p className="text-sm font-semibold text-slate-700 mb-2">
                        Previsão de retorno: {new Date(manutencao.previsao_retorno).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                    </p>
                )}
                <button type="button" onClick={onSair} className="mt-5 px-5 py-2.5 rounded-xl text-sm font-semibold border" style={{ color: '#DC2626', borderColor: '#FECACA' }}>
                    {labelSair}
                </button>
            </div>
        </div>
    );
}
