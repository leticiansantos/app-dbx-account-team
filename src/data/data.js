export const accounts = [
  {
    id: "0018Y00002njb3XQAQ",
    name: "ArcelorMittal Brasil (Planos)",
    consumption30d: { dollars: 32077.78, dbus: 119646 },
    ucos: [
      { id: "aAvVp000001K9L7KAK", name: "[Arcelor Planos] Pecem Industrial - DWH", stage: "U2", health: null, targetLive: "2026-12-01", products: ["DWH"] },
      { id: "aAvVp000001HLp3KAG", name: "[Arcelor Planos] Supply chain agent", stage: "U3", health: null, targetLive: "2026-08-01", products: ["AI"] },
    ],
  },
  {
    id: "0013f0000064WSJAA2",
    name: "Nexa Recursos Minerais S.A.",
    consumption30d: { dollars: 31235.47, dbus: 151994 },
    ucos: [
      { id: "aAvVp000001QWzlKAG", name: "[Nexa] Synapse Migration (Mining & Smelter)", stage: "U3", health: null, targetLive: "2026-10-01", products: ["DWH"] },
      { id: "aAvVp000001QWrhKAG", name: "[Nexa] Synapse Migration (Jurídico e Financeiro)", stage: "U4", health: null, targetLive: "2026-07-01", products: ["Unity Catalog", "DWH", "Lakeflow Pipeline"] },
      { id: "aAvVp000001EFrRKAW", name: "[Nexa] Gold Synapse SQL Pool to DBSQL (RH, ESG, Logistics, ServiceNow)", stage: "U4", health: null, targetLive: "2026-04-01", products: ["DWH", "AI/BI"] },
      { id: "aAvVp000001RhgDKAS", name: "[Nexa] Genie Room (HR Analytics)", stage: "U4", health: null, targetLive: "2026-08-01", products: ["Unity Catalog", "DWH"] },
      { id: "aAvVp000001EeMnKAK", name: "[Nexa] Lithology & Contamination (Mineral Exploration)", stage: "U5", health: null, targetLive: "2026-04-01", products: ["AI", "AI/BI"] },
    ],
  },
  {
    id: "0018Y0000348ZwBQAU",
    name: "Volkswagen do Brasil",
    consumption30d: { dollars: 22994.55, dbus: 45242 },
    ucos: [
      { id: "aAvVp000001D99lKAC", name: "[VW BR] Manutenção Preventiva Carnet", stage: "U4", health: "Green", targetLive: "2026-04-01", products: ["DWH", "Lakeflow Pipeline"] },
      { id: "aAvVp000001GBdFKAW", name: "[VW BR] PAC Vinhedo", stage: "U4", health: null, targetLive: "2026-04-01", products: ["Lakeflow Pipeline"] },
      { id: "aAvVp0000013bthKAA", name: "[VW BR] Connected Car - phase 1 - Tera", stage: "U5", health: "Green", targetLive: "2026-03-01", products: ["Unity Catalog", "AI", "DWH", "Lakeflow Jobs", "Lakeflow Pipeline"] },
    ],
  },
  {
    id: "0013f0000063ousAAA",
    name: "ArcelorMittal Brasil (Longos)",
    consumption30d: { dollars: 18666.94, dbus: 86846 },
    ucos: [
      { id: "aAvVp000001JldlKAC", name: "[Arcelor Longos] COE BI", stage: "U2", health: null, targetLive: "2026-12-01", products: ["Collaboration"] },
      { id: "aAvVp000001EIanKAG", name: "[Arcelor Longos] Agente de contratos", stage: "U3", health: "Yellow", reason: "", targetLive: "2026-06-01", products: ["AI"] },
      { id: "aAvVp000001EIcPKAW", name: "[Arcelor Longos] SAP BW Migration", stage: "U3", health: "Yellow", reason: "", targetLive: "2027-01-01", products: ["Unity Catalog", "DWH", "Lakeflow Jobs"] },
    ],
  },
  {
    id: "0013f000004RJKNAA4",
    name: "CCR Engelog",
    consumption30d: { dollars: 13600.14, dbus: 33576 },
    ucos: [
      { id: "aAvVp000001VMjdKAG", name: "[Motiva] Hub Spoke (Trilhos, CSC, Pessoas, Jurídico & Engenharia)", stage: "U2", health: null, targetLive: "2027-12-01", products: ["Unity Catalog", "DWH", "Lakeflow Pipeline"] },
      { id: "aAvVp000001TcanKAC", name: "[Motiva] Fabric Takeout (Rodovias)", stage: "U3", health: "Yellow", reason: "", targetLive: "2026-11-01", products: ["DWH"] },
      { id: "aAvVp000001SGE9KAO", name: "[Motiva] Hub de Inovação (Market Intelligence)", stage: "U3", health: null, targetLive: "2027-01-01", products: ["AI", "DWH", "Lakeflow Pipeline", "Lakebase"] },
    ],
  },
  {
    id: "0013f0000063vMPAAY",
    name: "Votorantim Cimentos",
    consumption30d: { dollars: 8499.86, dbus: 25573 },
    ucos: [
      { id: "aAvVp000001OzkvKAC", name: "[VCimentos] ESG Data Lakehouse Foundation", stage: "U2", health: null, targetLive: "2026-10-01", products: ["Unity Catalog", "Lakeflow Jobs"] },
      { id: "aAvVp000001NKezKAG", name: "[VCimentos] Migração Supabase → Lakehouse", stage: "U2", health: null, targetLive: "2026-07-01", products: ["AI", "Lakebase"] },
      { id: "aAvVp000001EFbJKAW", name: "[VCimentos] Qlik Migration - Industrial", stage: "U4", health: null, targetLive: "2026-06-01", products: ["DWH", "Lakeflow Pipeline"] },
      { id: "aAvVp000001EFoDKAW", name: "[VCimentos] Agent Bricks IndSight", stage: "U4", health: null, targetLive: "2026-04-01", products: ["Unity Catalog", "AI", "AI/BI"] },
      { id: "aAvVp0000016du9KAA", name: "[VCimentos] SAP BW Migration to Delta Lakehouse", stage: "U4", health: "Yellow", reason: "", targetLive: "2027-01-01", products: ["DWH"] },
      { id: "aAvVp0000019VDhKAM", name: "[VCimentos] Qlik Migration - Commercial", stage: "U5", health: "Yellow", reason: "", targetLive: "2026-04-01", products: ["AI", "DWH", "AI/BI"] },
    ],
  },
  {
    id: "0016100001UCmwFAAT",
    name: "Votorantim VSA",
    consumption30d: { dollars: 4381.07, dbus: 11702 },
    ucos: [
      { id: "aAvVp000001O5M9KAK", name: "Telecom & Workplace Intelligence Hub", stage: "U2", health: null, targetLive: "2026-11-01", products: ["DWH"] },
      { id: "aAvVp000001J0OjKAK", name: "[VSA] Genie Industrial - PINS", stage: "U5", health: null, targetLive: "2026-03-01", products: ["AI/BI"] },
    ],
  },
  {
    id: "001Vp0000033adKIAQ",
    name: "Motz Transportes LTDA",
    consumption30d: { dollars: 2906.43, dbus: 7667 },
    ucos: [
      { id: "aAvVp000001DJx7KAG", name: "[Motz] Arquitetura MLOps", stage: "U5", health: "Yellow", reason: "", targetLive: "2026-03-01", products: ["AI", "DWH"] },
    ],
  },
  {
    id: "0018Y00002mz3UCQAY",
    name: "CBA - Companhia Brasileira de Alumínio",
    consumption30d: { dollars: 2077.16, dbus: 7055 },
    ucos: [
      { id: "aAvVp000001IzqrKAC", name: "[CBA] Synapse Migration - Comercial LoB", stage: "U3", health: "Green", targetLive: "2026-07-01", products: ["DWH", "Lakeflow Pipeline"] },
      { id: "aAvVp000001KX45KAG", name: "[CBA] Synapse Migration - Industrial LoB", stage: "U3", health: "Green", targetLive: "2026-09-01", products: ["DWH", "Lakeflow Pipeline"] },
      { id: "aAvVp000001TZkzKAG", name: "[CBA] Synapse Migration - Maintenance & RH LoB", stage: "U3", health: "Green", targetLive: "2027-01-01", products: ["DWH"] },
      { id: "aAvVp000001IzyvKAC", name: "[CBA] Synapse Migration - Logistic LoB", stage: "U4", health: null, targetLive: "2026-05-01", products: ["DWH", "Lakeflow Pipeline"] },
    ],
  },
  {
    id: "0013f0000064JNeAAM",
    name: "Citrosuco",
    consumption30d: { dollars: 1587.36, dbus: 3634 },
    ucos: [],
  },
  {
    id: "001Vp00000YAZCDIA5",
    name: "Lots Group Brasil",
    consumption30d: null,
    ucos: [
      { id: "aAvVp000001LVTFKA4", name: "[Lots BR] Lakehouse Adoption", stage: "U3", health: null, targetLive: "2026-06-01", products: ["Unity Catalog", "AI", "DWH", "Interactive Notebooks", "Lakeflow Jobs"] },
      { id: "aAvVp000001MslxKAC", name: "[Lots BR] Cubo Financeiro", stage: "U3", health: "Yellow", reason: "", targetLive: "2026-09-01", products: ["DWH", "Lakeflow Jobs", "Lakeflow Pipeline"] },
      { id: "aAvVp000001MssPKAS", name: "[Lots BR] MDS Database Migration", stage: "U3", health: "Yellow", reason: "", targetLive: "2026-10-01", products: ["DWH", "AI/BI"] },
    ],
  },
  {
    id: "0016100001fR6XPAA0",
    name: "Auren Energia",
    consumption30d: null,
    ucos: [
      { id: "aAvVp0000012gNZKAY", name: "[Auren] Lakehouse Adoption", stage: "U3", health: "Yellow", reason: "", targetLive: "2026-12-01", products: ["Unity Catalog", "AI", "DWH", "Interactive Notebooks", "Lakeflow Jobs", "Lakeflow Pipeline"] },
    ],
  },
  {
    id: "001Vp00000W9P81IAF",
    name: "Scania Brasil",
    consumption30d: null,
    ucos: [
      { id: "aAvVp000001OIT3KAO", name: "[Scania Brasil] Lakehouse Adoption", stage: "U4", health: "Yellow", reason: "", targetLive: "2026-07-01", products: ["Unity Catalog", "DWH", "Interactive Notebooks", "Lakeflow Jobs"] },
    ],
  },
  {
    id: "001Vp00000W9I6bIAF",
    name: "TRATON Financial Services Brasil",
    consumption30d: { dollars: 0, dbus: 0 },
    ucos: [],
  },
  {
    id: "001Vp00000coJBHIA2",
    name: "Motiva",
    consumption30d: null,
    ucos: [],
  },
  {
    id: "001Vp00000W932oIAB",
    name: "Motiva Infraestrutura de Mobilidade S.A.",
    consumption30d: null,
    ucos: [],
  },
  {
    id: "0014N00001irGtKQAU",
    name: "Nexa Digital",
    consumption30d: null,
    ucos: [],
  },
  {
    id: "001Vp00000HQVUdIAP",
    name: "Volkswagen Caminhões e Ônibus Brasil",
    consumption30d: null,
    ucos: [],
  },
  {
    id: "0018Y000032TEo1QAG",
    name: "Volkswagen Financial Services Brasil",
    consumption30d: null,
    ucos: [],
  },
  {
    id: "001Vp00000Wz3GZIAZ",
    name: "Volkswagen Group Services South America LTDA",
    consumption30d: null,
    ucos: [],
  },
  {
    id: "001Vp00000W9DF2IAN",
    name: "Reservas Votorantim LTDA",
    consumption30d: null,
    ucos: [],
  },
  {
    id: "001Vp00000W92WWIAZ",
    name: "23S Capital LTDA",
    consumption30d: null,
    ucos: [],
  },
  {
    id: "001Vp00000W91aRIAR",
    name: "ACERBRAG S.A.",
    consumption30d: null,
    ucos: [],
  },
  {
    id: "001Vp00000W8vtLIAR",
    name: "Altre Empreendimentos e Investimentos Imobiliários S.A.",
    consumption30d: null,
    ucos: [],
  },
];
