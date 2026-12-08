import React from 'react';
import GerenciadorLista from 'pages/carretas/components/TabTrocaOleo/components/GerenciadorLista';
import { saveOpcaoGbi, deleteOpcaoGbi, STATUS_SISTEMA_GBI } from 'services/entregasGbiService';

const TEXTOS = {
    status:          { titulo: 'Status dos pedidos', icone: 'ListChecks', label: 'Nome do status', placeholder: 'Ex.: Aguardando carregamento', vazio: 'Nenhum status cadastrado.',
        aviso: 'Pendente, Parcial, Entregue e Cancelado têm regra própria no sistema e não podem ser renomeados nem excluídos. Status em uso também não podem ser excluídos.' },
    cidade:          { titulo: 'Cidades / bairros', icone: 'MapPin', label: 'Cidade ou bairro', placeholder: 'Ex.: Guanambi, Bairro Centro...', vazio: 'Nenhuma cidade cadastrada.',
        aviso: 'Os pedidos já lançados com este nome continuam com ele; só deixa de aparecer na lista para novos pedidos.' },
    forma_pagamento: { titulo: 'Formas de pagamento', icone: 'Wallet', label: 'Forma de pagamento', placeholder: 'Ex.: Cartão de crédito', vazio: 'Nenhuma forma cadastrada.',
        aviso: 'Os pedidos já lançados com esta forma continuam com ela; só deixa de aparecer na lista para novos pedidos.' },
};

/** Janela para criar, editar e excluir as opções de Status, Cidade/bairro e Forma de pagamento (admin e operador). */
export default function GerenciadorOpcoesGbi({ tipo, opcoes, onChanged, onClose, confirm, showToast }) {
    const t = TEXTOS[tipo];
    const itens = opcoes.filter(o => o.tipo === tipo).map(o => ({ ...o }));
    return (
        <GerenciadorLista titulo={t.titulo} icone={t.icone}
            campos={[{ key: 'valor', label: t.label, placeholder: t.placeholder, obrigatorio: true }]}
            itens={itens} vazio={t.vazio}
            rotulo={o => (tipo === 'status' && STATUS_SISTEMA_GBI.includes(o.valor) ? `${o.valor} (sistema)` : o.valor)}
            avisoExcluir={t.aviso} confirm={confirm} showToast={showToast}
            onSalvar={async (o) => { await saveOpcaoGbi({ id: o.id, tipo, valor: o.valor }, opcoes); await onChanged(); }}
            onExcluir={async (o) => { await deleteOpcaoGbi({ ...o, tipo }); await onChanged(); }}
            onClose={onClose} />
    );
}
