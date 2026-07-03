/*
 * Dados FICTÍCIOS para a versão de demonstração pública.
 * Nenhum dado real de cliente/profissional. Preenche window.SEED.PROFISSIONAIS e
 * window.SEED.CLIENTES. No build público, é publicado no lugar de seed-clients.js.
 */
(function () {
  'use strict';

  const PROFISSIONAIS = [
    'Ana Advogada',
    'Bruno Barros',
    'Carla Campos',
    'Diego Dias',
    'Elisa Esteves',
    'Felipe Freitas',
  ];

  const c = (nome, telefone, email, obs) => ({
    nome: nome || '',
    telefone: telefone || '',
    email: email || '',
    obs: obs || '',
  });

  const CLIENTES = [
    {
      nome: 'Acme Tecnologia',
      ativo: true,
      profissionais: ['Ana Advogada', 'Bruno Barros'],
      contatos: [
        c('João Contato', '(11) 90000-0001', 'juridico@acme.exemplo', 'Head Jurídico'),
        c('Marina Silva', '(11) 90000-0002', 'dpo@acme.exemplo', 'Encarregada (DPO)'),
      ],
    },
    {
      nome: 'Bravo Alimentos',
      ativo: true,
      profissionais: ['Carla Campos'],
      contatos: [c('Ricardo Souza', '(31) 90000-0003', 'financeiro@bravo.exemplo', 'Financeiro')],
    },
    {
      nome: 'Cedro Participações',
      ativo: true,
      profissionais: ['Diego Dias'],
      contatos: [c('Patrícia Lima', '(21) 90000-0004', 'contato@cedro.exemplo', 'Sócia')],
    },
    {
      nome: 'Delta Saúde',
      ativo: true,
      profissionais: ['Ana Advogada', 'Elisa Esteves'],
      contatos: [
        c('Fernando Rocha', '(11) 90000-0005', 'compliance@delta.exemplo', 'Compliance'),
        c('Beatriz Nunes', '', 'ouvidoria@delta.exemplo', 'Ouvidoria'),
      ],
    },
    {
      nome: 'Everest Logística',
      ativo: true,
      profissionais: ['Bruno Barros'],
      contatos: [c('Gustavo Alves', '(41) 90000-0006', 'juridico@everest.exemplo', 'Jurídico interno')],
    },
    {
      nome: 'Fênix Energia',
      ativo: true,
      profissionais: ['Felipe Freitas'],
      contatos: [c('Helena Prado', '(51) 90000-0007', 'ceo@fenix.exemplo', 'CEO')],
    },
    {
      nome: 'Gama Educação',
      ativo: false,
      profissionais: ['Carla Campos', 'Diego Dias'],
      contatos: [c('Igor Martins', '(85) 90000-0008', 'contato@gama.exemplo', 'Diretor')],
    },
    {
      nome: 'Horizonte Varejo',
      ativo: true,
      profissionais: ['Elisa Esteves'],
      contatos: [
        c('Júlia Ferreira', '(11) 90000-0009', 'legal@horizonte.exemplo', 'Head do Legal'),
        c('Lucas Gomes', '(11) 90000-0010', 'ti@horizonte.exemplo', 'TI'),
      ],
    },
    {
      nome: 'Íris Serviços',
      ativo: true,
      profissionais: ['Felipe Freitas', 'Ana Advogada'],
      contatos: [c('Marcelo Dias', '(62) 90000-0011', 'adm@iris.exemplo', 'Administrativo')],
    },
  ];

  window.SEED.PROFISSIONAIS = PROFISSIONAIS;
  window.SEED.CLIENTES = CLIENTES;
})();
