/*
 * Dados-semente (seed) e listas fixas do sistema.
 * Fonte: planilha de clientes do escritório Camargo e Vieira.
 * Clientes que aparecem sob mais de um profissional foram unificados,
 * somando os profissionais responsáveis e os contatos.
 */
(function () {
  'use strict';

  // ---- Listas fixas (enums) -------------------------------------------------
  const AREAS = [
    'Proteção de Dados',
    'Societário',
    'Tributário',
    'Trabalhista',
    'Cível',
  ];

  const STATUS = [
    'Para fazer',
    'Fazendo',
    'Parado',
    'Concluído',
    'Cancelado',
    'Prejudicado',
  ];

  const COMPLEXIDADE = ['Alta', 'Média', 'Baixa'];

  const SOLICITACOES = [
    'Análise ou elaboração de documento',
    'Análise Prévia',
    'Auditoria',
    'Benefício Fiscal',
    'Comitê de Privacidade',
    'Compromisso',
    'Contrato de Honorários',
    'Conteúdo',
    'Diagnóstico Fiscal',
    'Elaboração de Contratos e Termos',
    'Elaboração de petição inicial',
    'Elaboração de Políticas',
    'Gerenciamento de Contrato',
    'Habilitação de crédito',
    'Levantamento de valores',
    'Mapeamento',
    'Opinião Legal',
    'Parecer',
    'Planejamento',
    'Proposta de atuação',
    'Recuperação de crédito',
    'Relatório',
    'Reunião Interna',
    'Revisão Fiscal',
    'Teste de regime',
    'Transação Tributária',
    'Tratamento de Incidente',
    'Treinamento',
    'Reunião de Comitê',
    'Reunião',
    'Ligação',
    'Revisão',
    'Compensação',
    'Gestão de Passivo',
  ];

  // ---- Gestão de Projetos ---------------------------------------------------
  const PRIORIDADES = ['Alta', 'Média', 'Baixa'];

  // Status usados na gestão de projetos (baseados no diagnóstico LGPD)
  const PROJ_STATUS = ['Pendente', 'Em andamento', 'Parcialmente Atendido', 'Concluído'];

  // Modelo pronto: diagnóstico/plano de ação de adequação à LGPD.
  // Colunas: Domínio | Controle para Adequação | Plano de Ação | Medidas | Prioridade | Status
  const it = (dominio, controle, planoAcao, medidas, prioridade, status) => ({
    dominio, controle, planoAcao, medidas, prioridade, status,
  });

  const ROPA_CONTROLE = 'Registro estruturado e abrangente das operações de tratamento de dados pessoais e dados sensíveis.';
  const ROPA_PLANO = 'Implementar registro estruturado de operações de tratamento de dados abrangente (ROPA).';
  const ROPA_MEDIDA_SISTEMA =
    'Desenvolver e implementar sistema de gestão para inventário de dados com mapeamento de fluxos de dados, contemplando:\n' +
    '- Processos de negócio envolvidos\n- Categorias de dados tratados\n- Finalidades específicas do tratamento\n' +
    '- Bases legais aplicáveis\n- Fontes e formas de coleta\n- Ciclo de vida dos dados\n' +
    '- Destinatários internos e externos\n- Período de retenção\n- Medidas de segurança aplicadas\n' +
    '- Transferências internacionais\n- Avaliação de riscos';
  const B_PLANO_LONGO =
    'Implementar as ferramentas técnicas e administrativas que proporcionem meios para o exercício pleno dos direitos pelos titulares.\n\n' +
    'Importante notar que todos os processos, procedimentos, políticas e registros de tratamento de dados pessoais devem ser documentados para que possam oportunamente demonstrar às autoridades competentes que a Companhia cumpre as regras da LGPD.';
  const C1_CONTROLE = 'Programa estruturado de governança de dados';
  const C1_PLANO =
    'Adotar e documentar as providências tomadas pela Companhia em relação à sua responsabilidade perante à lei, para estar apta para provar para a ANPD, seus clientes, titulares e autoridades judiciais que está em conformidade com a lei.';

  const LGPD_TEMPLATE = [
    it('A1. REGISTRO DE OPERAÇÕES DE TRATAMENTO DE DADOS (ROPA)', ROPA_CONTROLE, ROPA_PLANO, ROPA_MEDIDA_SISTEMA, 'Alta', 'Concluído'),
    it('A1. REGISTRO DE OPERAÇÕES DE TRATAMENTO DE DADOS (ROPA)', ROPA_CONTROLE, ROPA_PLANO, 'Mapear sistemas e fornecedores externos que processam dados (incluindo cloud).', 'Alta', 'Parcialmente Atendido'),
    it('A1. REGISTRO DE OPERAÇÕES DE TRATAMENTO DE DADOS (ROPA)', ROPA_CONTROLE, ROPA_PLANO, 'Identificar dados tratados em ambientes legados e em papel.', 'Média', 'Parcialmente Atendido'),
    it('A1. REGISTRO DE OPERAÇÕES DE TRATAMENTO DE DADOS (ROPA)', ROPA_CONTROLE, 'Formalizar procedimento a respeito da atualização do ROPA.', 'Formalizar procedimento a respeito da atualização do ROPA.', 'Média', 'Pendente'),
    it('A.2. AVALIAÇÃO DAS BASES LEGAIS', 'Tratamento de dados com enquadramento nas bases legais adequadas da LGPD.', 'Revisar e documentar bases legais para cada tratamento, priorizando setores críticos.', 'Realizar avaliação jurídica das operações de tratamento de dados.', 'Alta', 'Concluído'),
    it('B. DIREITOS DOS TITULARES', 'Canal estruturado para exercício de direitos dos titulares.', B_PLANO_LONGO, 'Implementar canal dedicado para atendimento às solicitações de titulares.', 'Alta', 'Concluído'),
    it('B. DIREITOS DOS TITULARES', 'Canal estruturado para exercício de direitos dos titulares.', B_PLANO_LONGO, 'Estabelecer fluxo específico para cada tipo de requisição.', 'Média', 'Concluído'),
    it('B. DIREITOS DOS TITULARES', 'Avisos de privacidade adequados.', 'Implementar os avisos de privacidade apropriados.', 'Implementação de aviso de privacidade interno.', 'Alta', 'Concluído'),
    it('B. DIREITOS DOS TITULARES', 'Avisos de privacidade adequados.', 'Estruturar normativo de resposta aos titulares de dados.', 'Elaboração de norma de resposta aos titulares de dados.', 'Média', 'Concluído'),
    it('C1. GOVERNANÇA E ACCOUNTABILITY', C1_CONTROLE, C1_PLANO, 'Formalizar estrutura de governança com comitê multidisciplinar.', 'Alta', 'Pendente'),
    it('C1. GOVERNANÇA E ACCOUNTABILITY', C1_CONTROLE, C1_PLANO, 'Estabelecer programa de treinamento contínuo.', 'Alta', 'Concluído'),
    it('C1. GOVERNANÇA E ACCOUNTABILITY', C1_CONTROLE, C1_PLANO, 'Segmentar treinamentos em módulos específicos por área (obrigatório para RH, Marketing, TI, Vendas).', 'Média', 'Pendente'),
    it('C1. GOVERNANÇA E ACCOUNTABILITY', C1_CONTROLE, C1_PLANO, 'Criar sistema de KPIs para medir eficácia do programa de privacidade.', 'Média', 'Concluído'),
    it('C1. GOVERNANÇA E ACCOUNTABILITY', C1_CONTROLE, C1_PLANO, 'Estabelecer procedimento de revisão periódica do programa de conformidade (considerando atualizações regulatórias da ANPD).', 'Média', 'Concluído'),
    it('C1. GOVERNANÇA E ACCOUNTABILITY', C1_CONTROLE, C1_PLANO, 'Trabalhar para aumentar a conscientização em toda a empresa em relação às mudanças decorrentes da LGPD.', 'Média', 'Parcialmente Atendido'),
    it('C1. GOVERNANÇA E ACCOUNTABILITY', C1_CONTROLE, C1_PLANO, 'Monitorar constantemente a conformidade das políticas de proteção de dados com a LGPD e documentar este monitoramento.', 'Média', 'Parcialmente Atendido'),
    it('C1. GOVERNANÇA E ACCOUNTABILITY', C1_CONTROLE, C1_PLANO, 'Revisar regularmente a eficácia das atividades de tratamento de dados e os controles de segurança.', 'Média', 'Parcialmente Atendido'),
    it('C1. GOVERNANÇA E ACCOUNTABILITY', C1_CONTROLE, C1_PLANO, 'Implementar medidas técnicas e organizacionais apropriadas para demonstrar que foram consideradas e integradas medidas de proteção de dados nas atividades de tratamento.', 'Média', 'Pendente'),
    it('C1. GOVERNANÇA E ACCOUNTABILITY', C1_CONTROLE, C1_PLANO, 'Mapear os colaboradores que têm acesso a dados pessoais e identificar heavy users.', 'Média', 'Pendente'),
    it('C1. GOVERNANÇA E ACCOUNTABILITY', C1_CONTROLE, C1_PLANO, 'Incluir as responsabilidades dos colaboradores no que se refere à privacidade e proteção de dados pessoais nas descrições dos cargos e funções, bem como nos contratos de trabalho.', 'Baixa', 'Concluído'),
    it('C1. GOVERNANÇA E ACCOUNTABILITY', C1_CONTROLE, C1_PLANO, 'Criar Política de Privacidade Interna, que pautará os princípios que devem ser observados pela Companhia ao tratar dados pessoais, dentre outros.', 'Alta', 'Concluído'),
    it('C.2. GERENCIAMENTO DE TERCEIROS', 'Contratos atualizados com cláusulas específicas de proteção de dados.', 'Implementar cláusulas específicas de proteção de dados.', 'Revisar e atualizar contratos com operadores e controladores.', 'Alta', 'Parcialmente Atendido'),
    it('C.2. GERENCIAMENTO DE TERCEIROS', 'Due diligence para proteção de dados em terceiros.', 'Implementar processo de avaliação de terceiros.', 'Criar questionário e processo de avaliação de fornecedores quanto à conformidade com a LGPD.', 'Alta', 'Concluído'),
    it('C.2. GERENCIAMENTO DE TERCEIROS', 'Due diligence para proteção de dados em terceiros.', 'Implementar processo de avaliação de terceiros.', 'Implementar processo de monitoramento contínuo de terceiros críticos.', 'Média', 'Parcialmente Atendido'),
    it('C.2. GERENCIAMENTO DE TERCEIROS', 'Due diligence para proteção de dados em terceiros.', 'Implementar processo de avaliação de terceiros.', 'Implementar cláusulas específicas para transferência internacional.', 'Média', 'Concluído'),
    it('C.2. GERENCIAMENTO DE TERCEIROS', 'Formalização de procedimento de gestão de terceiros.', 'Implementar procedimento operacional formal para gestão de terceiros no que toca a privacidade e proteção de dados pessoais.', 'Criar, implementar e monitorar procedimento formal de gestão de terceiros no âmbito de proteção de dados pessoais para fornecedores/prestadores de serviços.', 'Média', 'Parcialmente Atendido'),
    it('C3. PROTEÇÃO DE DADOS E PRIVACIDADE POR DESIGN', 'Procedimentos para avaliação de impacto à privacidade em novos projetos.', 'Implementar metodologia de Privacy by Design.', 'Treinar os colaboradores da Companhia para que incorporem este aprendizado na concepção dos novos produtos e serviços.', 'Média', 'Parcialmente Atendido'),
    it('C3. PROTEÇÃO DE DADOS E PRIVACIDADE POR DESIGN', 'Procedimentos para avaliação de impacto à privacidade em novos projetos.', 'Implementar metodologia de Privacy by Design.', 'Integrar análise de privacidade ao processo de desenvolvimento de produtos, ferramentas e serviços.', 'Média', 'Pendente'),
    it('C3. PROTEÇÃO DE DADOS E PRIVACIDADE POR DESIGN', 'Procedimentos para avaliação de impacto à privacidade em novos projetos.', 'Implementar metodologia de Privacy by Design.', 'Treinar equipes críticas em princípios de Privacy by Design.', 'Média', 'Pendente'),
    it('C3. PROTEÇÃO DE DADOS E PRIVACIDADE POR DESIGN', 'Procedimentos para avaliação de impacto à privacidade em novos projetos.', 'Implementar metodologia de Privacy by Design.', 'Criar checklist de Privacy by Design para novos projetos com impacto crítico no tratamento de dados pessoais.', 'Média', 'Pendente'),
    it('C3. PROTEÇÃO DE DADOS E PRIVACIDADE POR DESIGN', 'Procedimentos para avaliação de impacto à privacidade em novos projetos.', 'Implementar metodologia de Privacy by Design.', 'Implementar procedimento de minimização de dados como padrão.', 'Baixa', 'Pendente'),
    it('C4. RELATÓRIO DE IMPACTO DE PROTEÇÃO DE DADOS (RIPD)', 'Metodologia para elaboração de RIPD.', 'Desenvolver metodologia para RIPD alinhada às especificações da ANPD.', 'Elaborar template de RIPD.', 'Média', 'Parcialmente Atendido'),
    it('C4. RELATÓRIO DE IMPACTO DE PROTEÇÃO DE DADOS (RIPD)', 'Metodologia para elaboração de RIPD.', 'Desenvolver metodologia para RIPD alinhada às especificações da ANPD.', 'Mapear operações de tratamento de alto risco que exigem RIPD (ex.: tratamento em larga escala, dados de crianças, dados sensíveis).', 'Média', 'Parcialmente Atendido'),
    it('C4. RELATÓRIO DE IMPACTO DE PROTEÇÃO DE DADOS (RIPD)', 'Metodologia para elaboração de RIPD.', 'Desenvolver metodologia para RIPD alinhada às especificações da ANPD.', 'Conduzir RIPD para operações críticas.', 'Média', 'Parcialmente Atendido'),
    it('C5. DPO - ENCARREGADO', 'Nomeação formal do Encarregado de Dados Pessoais.', 'Nomear formalmente o Encarregado, dando publicidade sobre esta informação.', 'Definir e formalizar o Encarregado, considerando a Resolução CD/ANPD nº 18/2024.', 'Alta', 'Concluído'),
    it('C5. DPO - ENCARREGADO', 'Nomeação formal do Encarregado de Dados Pessoais.', 'Nomear formalmente o Encarregado, dando publicidade sobre esta informação.', 'Dar publicidade e indicá-lo nos websites da Companhia como canal de comunicação sobre proteção de dados pessoais.', 'Alta', 'Concluído'),
    it('D. SEGURANÇA', 'Implementação de plano de resposta a incidentes.', 'Desenvolver plano de resposta a incidentes, sobretudo considerando as exigências da Resolução CD/ANPD nº 15/2024.', 'Desenvolver plano de resposta a incidentes em conformidade com a Resolução CD/ANPD nº 15/2024.', 'Alta', 'Concluído'),
    it('D. SEGURANÇA', 'Implementação de plano de resposta a incidentes.', 'Desenvolver plano de resposta a incidentes, sobretudo considerando as exigências da Resolução CD/ANPD nº 15/2024.', 'Redigir minuta de notificação de incidentes à ANPD conforme boas práticas.', 'Alta', 'Concluído'),
    it('D. SEGURANÇA', 'Implementação de plano de resposta a incidentes.', 'Desenvolver plano de resposta a incidentes, sobretudo considerando as exigências da Resolução CD/ANPD nº 15/2024.', 'Redigir minuta de comunicação de incidentes aos titulares.', 'Alta', 'Concluído'),
    it('D. SEGURANÇA', 'Política de segurança da informação implementada.', 'Desenvolver política de segurança da informação.', 'Elaborar e implementar uma política de segurança da informação.', 'Alta', 'Concluído'),
    it('D. SEGURANÇA', 'Política de segurança da informação implementada.', 'Desenvolver política de segurança da informação.', 'Conduzir testes periódicos de segurança (penetration tests).', 'Média', 'Concluído'),
    it('D. SEGURANÇA', 'Política de segurança da informação implementada.', 'Desenvolver política de segurança da informação.', 'Estabelecer e aplicar controles de acesso privilegiado.', 'Média', 'Concluído'),
    it('E. TRANSFERÊNCIA INTERNACIONAL', 'Transferências internacionais com garantias adequadas.', 'Regularizar transferências internacionais.', 'Quando pertinente, implementar cláusulas-padrão para transferências a terceiros internacionais alinhadas às exigências da ANPD.', 'Média', 'Concluído'),
    it('E. SETORES ESPECÍFICOS DO NEGÓCIO', 'Tratamentos específicos.', 'Adequar processos específicos do setor.', 'Adequar canais de SAC e tratamento de reclamações de clientes e consumidores.', 'Alta', 'Concluído'),
    it('E. SETORES ESPECÍFICOS DO NEGÓCIO', 'Tratamentos específicos.', 'Adequar processos específicos do setor.', 'Elaborar políticas de retenção específicas por departamento.', 'Alta', 'Concluído'),
  ];

  window.SEED = {
    AREAS: AREAS,
    STATUS: STATUS,
    COMPLEXIDADE: COMPLEXIDADE,
    SOLICITACOES: SOLICITACOES,
    PRIORIDADES: PRIORIDADES,
    PROJ_STATUS: PROJ_STATUS,
    LGPD_TEMPLATE: LGPD_TEMPLATE,
    PROFISSIONAIS: [],
    CLIENTES: [],
  };
})();