import React from 'react';
import RegistryPage from '@/components/RegistryPage';

export default function Produtos() {
  return (
    <RegistryPage
      entityName="Produto"
      title="Produtos"
      subtitle="Itens que podem ser conferidos durante as execuções"
      auditPrefix="produto"
      fields={[
        { key: 'name', label: 'Nome', required: true, list: true, primary: true },
        { key: 'sku', label: 'Código / SKU', list: true },
        { key: 'category', label: 'Categoria', list: true },
        { key: 'unit', label: 'Unidade (un, kg, cx...)' },
        { key: 'description', label: 'Descrição', type: 'textarea' },
        { key: 'active', label: 'Ativo', type: 'switch', default: true, list: true,
          render: (item) => item.active ? 'Ativo' : 'Inativo' },
      ]}
    />
  );
}