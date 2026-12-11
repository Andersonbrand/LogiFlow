import React from 'react';
import AppIcon from 'components/AppIcon';

/** Aviso "Cadastro desativado" no centro da tela — mesmo padrão visual da tela de manutenção (usado no login). */
export default function TelaCadastroDesativado({ onFechar, labelFechar = 'Entendi' }) {
    return (
        <div className="fixed inset-0 z-[300] flex items-center justify-center px-4" role="alertdialog" aria-modal="true" aria-labelledby="cad-desativado-titulo"
            style={{ backgroundColor: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(4px)' }}>
            <div className="max-w-md w-full bg-white rounded-2xl p-8 text-center" style={{ boxShadow: '0 8px 40px rgba(0,0,0,0.10)', border: '1px solid #F1F5F9' }}>
                <div className="w-16 h-16 rounded-2xl mx-auto mb-5 flex items-center justify-center" style={{ backgroundColor: '#FFF7ED' }}>
                    <AppIcon name="UserX" size={30} color="#EA580C" />
                </div>
                <h1 id="cad-desativado-titulo" className="text-xl font-black text-slate-800 mb-2">Cadastro desativado</h1>
                <p className="text-sm text-slate-500 leading-relaxed mb-2">
                    O seu acesso ao LogiFlow está desativado no momento. Não se preocupe: seus dados e registros continuam guardados.
                </p>
                <p className="text-sm text-slate-500 leading-relaxed">
                    Para voltar a entrar, fale com o <strong className="text-slate-700">administrador do sistema</strong> e peça a reativação do seu cadastro.
                </p>
                <button type="button" onClick={onFechar} className="mt-6 px-6 py-2.5 rounded-xl text-sm font-semibold text-white" style={{ backgroundColor: '#1E3A8A' }}>
                    {labelFechar}
                </button>
            </div>
        </div>
    );
}
