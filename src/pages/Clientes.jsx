import React from 'react';
import RegistryPage from '@/components/RegistryPage';

export default function Clientes() {
  return (
    <RegistryPage
      entityName="Cliente"
      title="Clientes"
      subtitle="Empresas e pessoas atendidas pelas execuções"
      auditPrefix="cliente"
      fields={[
        { key: 'name', label: 'Nome / Razão social', required: true, list: true, primary: true },
        { key: 'document', label: 'CNPJ / CPF', list: true },
        { key: 'type', label: 'Tipo', type: 'select', default: 'pessoa_juridica',
          options: [{ value: 'pessoa_juridica', label: 'Pessoa jurídica' }, { value: 'pessoa_fisica', label: 'Pessoa física' }] },
        { key: 'contact_name', label: 'Contato' },
        { key: 'phone', label: 'Telefone', list: true },
        { key: 'email', label: 'E-mail' },
        { key: 'address', label: 'Endereço' },
        { key: 'city', label: 'Cidade', list: true },
        { key: 'state', label: 'Estado' },
        { key: 'notes', label: 'Observações', type: 'textarea' },
        { key: 'active', label: 'Ativo', type: 'switch', default: true, list: true,
          render: (item) => item.active ? 'Ativo' : 'Inativo' },
      ]}
    />
  );
}