export const accountProfiles = {
  "0013f0000063ousAAA": {
    sections: {
      contexto: `# Contexto\n\n**ArcelorMittal Brasil (Longos)** é a maior produtora de aços longos da América Latina, com operações em Monlevade (MG), Juiz de Fora (MG) e João Monlevade. O time de TI Corporativo conduz as iniciativas de modernização da plataforma de dados.\n\n## Situação Atual\n\nA empresa está migrando o SAP BW para Databricks, consolidando dados de produção, logística e qualidade. O projeto de agente de IA para contratos está em fase de scoping.\n\n## Momento estratégico\n\n- Mandato interno para consolidação de plataforma de dados até 2027\n- CTO novo com perfil cloud-first desde Jan/2026\n- Budget aprovado para expansão em Q2/2026`,

      arquitetura: `# Arquitetura\n\n## Stack Atual\n\n- **Fonte**: SAP BW, SAP S/4, sistemas de chão de fábrica (MES)\n- **Ingestão**: Fivetran + conectores SAP customizados\n- **Processamento**: Databricks + Delta Live Tables\n- **Governança**: Unity Catalog (em implantação)\n- **Consumo**: AI/BI Dashboards + Power BI (legado)\n\n## Medalion Architecture\n\n\`Bronze\` → \`Silver\` → \`Gold\` orquestrado via Databricks Workflows\n\n## Decisões Arquiteturais\n\n- Unity Catalog como camada única de governança (todos os ambientes)\n- Feature Store para modelos de qualidade de aço\n- Genie Space para self-service analytics do time de negócio`,

      accountPlan: `# Account Plan\n\n## Objetivos Q1/Q2 2026\n\n1. Go-live da migração SAP BW → Abril 2026\n2. MVP do Agente de Contratos → Junho 2026\n3. Expandir Unity Catalog para todas as BUs\n\n## Riscos\n\n- **Dependência SAP**: time legado resistente à mudança\n- **Governança**: definição de data owners ainda em progresso\n- **Budget Q3**: aprovação de expansão pendente\n\n## ARR\n\n~$180K ARR atual. Potencial de expansão para **$350K em 2026**.`,
    },

    people: [
      { id: "p1", name: "Marcelo Dutra", role: "CTO", area: "TI Corporativo", email: "m.dutra@arcelormittal.com", phone: "+55 31 98765-4321", relationship: "Sponsor", notes: "Principal sponsor do projeto Databricks. Focado em ROI e governança de dados." },
      { id: "p2", name: "Ana Ribeiro", role: "Coordenadora de Dados", area: "Engenharia de Dados", email: "a.ribeiro@arcelormittal.com", phone: "+55 31 91111-2222", relationship: "Champion", notes: "Maior defensora da plataforma. Conhecimento técnico sólido. Ponto de contato diário." },
      { id: "p3", name: "Fábio Alves", role: "Arquiteto de Soluções", area: "TI Corporativo", email: "f.alves@arcelormittal.com", phone: "", relationship: "Technical", notes: "Responsável pela definição de arquitetura. Prefere soluções on-prem — trazer para o lado do UC." },
      { id: "p4", name: "Juliana Costa", role: "Gerente de Projetos", area: "Engenharia de Dados", email: "j.costa@arcelormittal.com", phone: "+55 31 91234-5678", relationship: "Influencer", notes: "Coordena o cronograma da migração SAP BW. Alinhada com os milestones de go-live." },
    ],

    customSections: [
      { id: "cs-sap", title: "Migração SAP BW", content: `# Migração SAP BW\n\n## Status atual\n\n**Fase**: Silver layer em validação. Bronze 100% concluído.\n\n## Cronograma\n\n- ~~Jan 2026: Arquitetura aprovada~~\n- ~~Fev 2026: Carga Bronze completa~~\n- Mar 2026: Validação Silver layer\n- Abr 2026: Go-live em produção\n\n## Blocker\n\n- Acesso ao SAP BW em produção pendente com equipe de segurança (abrir ticket com Fábio)` },
    ],

    groups: {
      "Engenharia de Dados": {
        contexto: `# Grupo: Engenharia de Dados\n\nTime responsável pela plataforma de dados da Longos. Composto por 8 engenheiros, 2 analistas e 1 arquiteto.\n\n## Foco atual\n\n- Migração SAP BW (lead: Ana Ribeiro)\n- Implementação Unity Catalog\n- Desenvolvimento de pipelines DLT para dados de produção`,
        people: [
          { id: "pg1", name: "Ana Ribeiro", role: "Coordenadora de Dados", area: "Engenharia de Dados", email: "a.ribeiro@arcelormittal.com", phone: "+55 31 91111-2222", relationship: "Champion", notes: "Lead técnico do grupo." },
          { id: "pg2", name: "Juliana Costa", role: "Gerente de Projetos", area: "Engenharia de Dados", email: "j.costa@arcelormittal.com", phone: "", relationship: "Influencer", notes: "PM do projeto de migração." },
        ],
      },
      "TI Corporativo": {
        contexto: `# Grupo: TI Corporativo\n\nTime de infraestrutura e governança corporativa. Responsável pela aprovação de projetos e gestão de budget.\n\n## Foco\n\n- Governança e compliance de dados\n- Aprovação de budget Databricks\n- Integração com sistemas legados (SAP, MES)`,
        people: [
          { id: "pg3", name: "Marcelo Dutra", role: "CTO", area: "TI Corporativo", email: "m.dutra@arcelormittal.com", phone: "+55 31 98765-4321", relationship: "Sponsor", notes: "Sponsor executivo." },
          { id: "pg4", name: "Fábio Alves", role: "Arquiteto de Soluções", area: "TI Corporativo", email: "f.alves@arcelormittal.com", phone: "", relationship: "Technical", notes: "Ponto focal técnico." },
        ],
      },
    },
  },

  "0013f0000064WSJAA2": {
    sections: {
      contexto: `# Contexto\n\n**Nexa Recursos Minerais** é uma mineradora global com operações no Brasil (Três Marias, Vazante, Paracatu) e Peru. Listada na NYSE e B3, com ~$1.5B de receita anual.\n\n## Situação Atual\n\nA Nexa possui 5 UCOs ativos, com foco em migração de plataforma (Synapse → Databricks), HR Analytics via Genie e análise de minério com ML.\n\n## Momentum\n\n- Modelo de Lithology em produção desde Q4/2025\n- CFO envolvido diretamente no projeto de RH\n- Expansão para operações do Peru em discussão`,

      arquitetura: `# Arquitetura\n\n## HR Analytics\n\n- **Fonte**: SAP SuccessFactors, planilhas Excel\n- **Processamento**: Databricks + Delta Tables\n- **Interface**: Genie Room (self-service para RH)\n\n## Geologia (Lithology & Contamination)\n\n- **Fonte**: QGIS, sensores de campo, dados de laboratório\n- **ML**: Random Forest + XGBoost para classificação de minério\n- **Deploy**: Databricks Model Serving\n- **Monitoramento**: Lakehouse Monitoring ativo\n\n## Migrações Synapse\n\n- 4 domínios em migração: Jurídico, Financeiro, Mining, Smelter\n- Target: Databricks SQL + Unity Catalog como DW central`,

      accountPlan: `# Account Plan\n\n## Metas 2026\n\n1. Consolidar Genie Room em toda a área de RH\n2. Expandir modelo Lithology para operações do Peru\n3. Fechar migração Synapse (todos os 4 domínios)\n4. Iniciar projeto de manutenção preditiva (novo UCO)\n\n## Riscos\n\n- **Peru**: compliance de dados transfronteiriço complexo\n- **Synapse**: dados históricos com qualidade irregular\n\n## ARR\n\n~$95K ARR atual. Meta de **$200K até Q4/2026**.`,
    },

    people: [
      { id: "n1", name: "Roberto Mendes", role: "Head de Dados", area: "TI", email: "r.mendes@nexa.com.br", phone: "+55 11 98888-1234", relationship: "Champion", notes: "Principal contato técnico. Muito proativo e bem-relacionado internamente." },
      { id: "n2", name: "Carla Fonseca", role: "CHRO", area: "HR", email: "c.fonseca@nexa.com.br", phone: "+55 11 97777-0000", relationship: "Sponsor", notes: "Sponsor do projeto HR Analytics. Apresenta resultados do Genie para o Board." },
      { id: "n3", name: "Paulo Drummond", role: "Geólogo Sênior", area: "Geologia", email: "p.drummond@nexa.com.br", phone: "", relationship: "Champion", notes: "Usuário power do modelo de Lithology. Ótimo feedback, defende o projeto internamente." },
      { id: "n4", name: "André Oliveira", role: "CFO", area: "Financeiro", email: "a.oliveira@nexa.com.br", phone: "", relationship: "Influencer", notes: "Envolvido na decisão de expansão. Quer ver ROI do Synapse migration." },
    ],

    customSections: [],

    groups: {
      HR: {
        contexto: `# Grupo: HR\n\nTime de recursos humanos com ~200 usuários de dados. Utilizam o Genie Room para análises de headcount, turnover e performance.\n\n## Projetos ativos\n\n- **Genie Room HR Analytics**: self-service para toda a área\n- Expansão para gestão de benefícios (planejado Q3)`,
        people: [
          { id: "ng1", name: "Carla Fonseca", role: "CHRO", area: "HR", email: "c.fonseca@nexa.com.br", phone: "", relationship: "Sponsor", notes: "Sponsor executivo do Genie Room." },
        ],
      },
      Geologia: {
        contexto: `# Grupo: Geologia\n\nTime de geólogos e analistas de dados de mineração. Responsáveis pela exploração mineral e otimização de processos de lavra.\n\n## Projetos ativos\n\n- **Lithology & Contamination**: modelo ML em produção\n- Expansão para classificação de teor de minério (novo escopo)`,
        people: [
          { id: "ng2", name: "Paulo Drummond", role: "Geólogo Sênior", area: "Geologia", email: "p.drummond@nexa.com.br", phone: "", relationship: "Champion", notes: "Maior usuário do modelo de Lithology." },
        ],
      },
    },
  },

  "0018Y0000348ZwBQAU": {
    sections: {
      contexto: `# Contexto\n\n**Volkswagen do Brasil** é a maior operação da VW fora da Alemanha, com plantas em Anchieta (SP), Taubaté (SP) e São Carlos (SP). ~18.000 funcionários.\n\n## Situação Atual\n\nA VW Global definiu Databricks como plataforma padrão de dados. Estamos bem posicionados para expandir localmente com 3 UCOs ativos.\n\n## Alavancas Estratégicas\n\n- Mandato global Databricks (aprovado pelo CTO Global)\n- Renovação de contrato em Junho 2026\n- Fábrica de Vinhedo como caso de sucesso replicável`,

      arquitetura: `# Arquitetura\n\n## Plataforma\n\n- **Tenant**: Azure Global (VW Corporate)\n- **Região**: Brazil South\n- **Governança**: Unity Catalog integrado com Azure Active Directory\n\n## Fábrica Vinhedo (PAC)\n\n- Dados de produção em tempo real via Kafka\n- Databricks Structured Streaming\n- Dashboards operacionais AI/BI para supervisores de chão de fábrica\n\n## Connected Car\n\n- Ingestão de telemetria de veículos (Tera-scale)\n- Delta Lake com particionamento por modelo/ano\n- ML para predição de falhas mecânicas\n\n## Manutenção Preventiva\n\n- Dados de CARNET (sistema de garantias VW)\n- Modelos XGBoost para prever falhas em campo`,

      accountPlan: `# Account Plan\n\n## Q2 2026\n\n- Fechar expansão de contrato (+$80K ARR)\n- Go-live PAC Vinhedo (Abril)\n- Workshop Unity Catalog com time de TI\n- Apresentar caso de sucesso Connected Car para VW LATAM\n\n## Renovação (Junho 2026)\n\n- Atual: **$120K ARR**\n- Target renovação: **$200K ARR**\n- Incluir: novos workspaces Manufatura + suporte Premium\n\n## Riscos\n\n- Decisão de compra influenciada pela VW Global (Wolfsburg)\n- Concorrência Snowflake para workload de Connected Car`,
    },

    people: [
      { id: "v1", name: "Klaus Weber", role: "Head of IT Brazil", area: "TI", email: "k.weber@vw.com.br", phone: "+55 11 9 0001-2345", relationship: "Sponsor", notes: "Reporta ao CTO Global. Aprova budget local. Falar sempre com dados de ROI." },
      { id: "v2", name: "Renata Souza", role: "Data Engineer Lead", area: "Fábrica Vinhedo", email: "r.souza@vw.com.br", phone: "", relationship: "Champion", notes: "Lead técnico PAC Vinhedo. Muito engajada, adora a plataforma." },
      { id: "v3", name: "Carlos Britto", role: "Arquiteto de Dados", area: "TI", email: "c.britto@vw.com.br", phone: "", relationship: "Technical", notes: "Define padrões de arquitetura para Brasil. Alinhado com VW Global standards." },
    ],

    customSections: [
      { id: "cs-renewal", title: "Renovação de Contrato", content: `# Renovação de Contrato\n\n## Status\n\nContrato atual vence em **Junho 2026**. Negociação de expansão em andamento.\n\n## Proposta\n\n- **Atual**: $120K ARR\n- **Proposta**: $200K ARR (+67%)\n- Inclui: 3 novos workspaces + suporte Premium + treinamento\n\n## Próximos Passos\n\n- [ ] Reunião de alinhamento com Klaus Weber (Semana 12)\n- [ ] Enviar proposta formal (Março 2026)\n- [ ] Aprovação jurídica VW (Abril 2026)\n- [ ] Assinatura (Maio 2026)` },
    ],

    groups: {
      "Fábrica Vinhedo": {
        contexto: `# Grupo: Fábrica Vinhedo\n\nTime de manufatura digital da planta de Vinhedo. Foco em digitalização do chão de fábrica e análise de qualidade de produção.\n\n## Projetos\n\n- **PAC** (Plano de Aceleração de Capacitação): analytics em tempo real\n- **Manutenção Preditiva**: expansão do modelo CARNET para Vinhedo\n- IoT + Streaming (planejado Q3 2026)`,
        people: [
          { id: "vg1", name: "Renata Souza", role: "Data Engineer Lead", area: "Fábrica Vinhedo", email: "r.souza@vw.com.br", phone: "", relationship: "Champion", notes: "Lead técnico do PAC. Contato diário no projeto." },
          { id: "vg2", name: "Henrique Lima", role: "Supervisor de Produção", area: "Fábrica Vinhedo", email: "h.lima@vw.com.br", phone: "", relationship: "Influencer", notes: "Usuário dos dashboards de produção. Fornece requisitos de negócio." },
        ],
      },
    },
  },

  "0013f0000063vMPAAY": {
    sections: {
      contexto: `# Contexto\n\n**Votorantim Cimentos** é uma das maiores cementeiras do mundo, com operações em 11 países. No Brasil opera sob as marcas Votoran, Itambé e Poty.\n\n## Situação Atual\n\nDois UCOs ativos: migração do Qlik Commercial para Databricks e o projeto Agent Bricks IndSight (AI para operações industriais).\n\n## Contexto Estratégico\n\n- CDO contratado em 2025, acelerou agenda de dados\n- Time de inovação com mandato para AI Industrial\n- Contratos Qlik vencendo em Q3/2026 — urgência real`,

      arquitetura: `# Arquitetura\n\n## Stack Legado\n\n- Qlik Sense (BI legado, em migração)\n- SQL Server + Azure Blob como DW\n- SAP para dados transacionais\n\n## Arquitetura Alvo\n\n- **Databricks** como plataforma central de dados e AI\n- **Unity Catalog** para governança cross-BU\n- **AI/BI** substituindo Qlik (dashboards operacionais)\n- **Agent Bricks IndSight**: agente de AI para operações de forno e moagem\n\n## IndSight — Arquitetura do Agente\n\n- Fonte: sensores industriais (OPC-UA), SCADA, SAP PM\n- Processamento: Databricks + Streaming\n- Agente: Mosaic AI + Function Calling\n- Interface: chat embarcado no painel de controle`,

      accountPlan: `# Account Plan\n\n## Metas Q2/Q3 2026\n\n1. Go-live da migração Qlik → AI/BI (Junho)\n2. MVP do IndSight em 1 planta piloto (Julho)\n3. Expandir IndSight para 3 plantas adicionais (Q4)\n\n## Riscos\n\n- **Qlik migration**: dados históricos com qualidade irregular\n- **IndSight**: resistência de operadores de forno à adoção de AI\n- **Budget**: aprovação do Board para expansão do IndSight\n\n## ARR\n\n~$55K ARR atual. Meta de **$180K com expansão IndSight**.`,
    },

    people: [
      { id: "vc1", name: "Rafael Monteiro", role: "CDO", area: "Inovação", email: "r.monteiro@votorantim.com.br", phone: "+55 11 99000-1111", relationship: "Sponsor", notes: "Principal sponsor. Contratado para acelerar AI Industrial. Muito alinhado com nossa proposta." },
      { id: "vc2", name: "Priya Nair", role: "Head de Inovação Digital", area: "Inovação", email: "p.nair@votorantim.com.br", phone: "", relationship: "Champion", notes: "Conduz o projeto IndSight. Viajou para o Databricks Summit 2025." },
      { id: "vc3", name: "Sandro Lima", role: "Analista de TI Comercial", area: "TI Comercial", email: "s.lima@votorantim.com.br", phone: "", relationship: "Technical", notes: "Responsável técnico pela migração Qlik. Conhece bem os dados legados." },
    ],

    customSections: [
      { id: "cs-indsight", title: "IndSight — AI Industrial", content: `# IndSight — AI Industrial\n\n## Conceito\n\nAgente de AI que monitora operações de **forno** e **moagem** em tempo real, sugere ajustes de parâmetros e alerta anomalias.\n\n## Status\n\n- Prova de Conceito concluída (Jan 2026)\n- Planta piloto: **Planta Salto de Pirapora**\n- MVP target: Julho 2026\n\n## KPIs monitorados\n\n- Consumo energético do forno (kWh/ton)\n- Teor de clinquer (qualidade)\n- Tempo de parada não programada\n\n## Próximos passos\n\n- [ ] Workshop de arquitetura com time de Inovação (Abril)\n- [ ] Acesso aos dados SCADA da planta piloto\n- [ ] Definir SLA de resposta do agente` },
    ],

    groups: {
      Inovação: {
        contexto: `# Grupo: Inovação\n\nTime de inovação digital com missão de implementar AI Industrial na Votorantim Cimentos. Reporta ao CDO.\n\n## Projetos\n\n- **IndSight**: agente de AI para operações industriais\n- **Data Culture**: capacitação de 500+ usuários em analytics`,
        people: [
          { id: "vcg1", name: "Rafael Monteiro", role: "CDO", area: "Inovação", email: "r.monteiro@votorantim.com.br", phone: "", relationship: "Sponsor", notes: "Sponsor executivo." },
          { id: "vcg2", name: "Priya Nair", role: "Head de Inovação Digital", area: "Inovação", email: "p.nair@votorantim.com.br", phone: "", relationship: "Champion", notes: "Lead do IndSight." },
        ],
      },
      "TI Comercial": {
        contexto: `# Grupo: TI Comercial\n\nTime responsável pelos sistemas de BI e analytics comercial. Conduz a migração do Qlik para AI/BI.\n\n## Projetos\n\n- **Qlik Migration**: 47 dashboards a migrar\n- Integração Salesforce + Databricks`,
        people: [
          { id: "vcg3", name: "Sandro Lima", role: "Analista de TI Comercial", area: "TI Comercial", email: "s.lima@votorantim.com.br", phone: "", relationship: "Technical", notes: "Lead técnico da migração Qlik." },
        ],
      },
    },
  },
};
