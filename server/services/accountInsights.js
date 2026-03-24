const { getNoteContent } = require('./googleDocs');
const { DOCS } = require('../config/docMapping');

const insightsCache = new Map();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

async function callDatabricks(prompt, maxTokens) {
  const host = process.env.DATABRICKS_HOST;
  const token = process.env.DATABRICKS_TOKEN;
  const model = process.env.DATABRICKS_MODEL || 'databricks-meta-llama-3-3-70b-instruct';

  if (!host || !token) throw new Error('DATABRICKS_HOST and DATABRICKS_TOKEN must be set');

  const url = `${host.replace(/\/$/, '')}/serving-endpoints/${model}/invocations`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: prompt }], max_tokens: 600 }),
  });

  if (!res.ok) throw new Error(`Databricks API error ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.choices[0].message.content.trim();
}

function parseInsightsResponse(text) {
  const contextMatch = text.match(/CONTEXTO:\s*([\s\S]*?)(?=ACTION_ITEMS:|$)/i);
  const actionMatch = text.match(/ACTION_ITEMS:\s*([\s\S]*?)$/i);

  const contextSummary = contextMatch ? contextMatch[1].trim() : text.trim();
  const actionItemsRaw = actionMatch ? actionMatch[1].trim() : '';
  const actionItems = actionItemsRaw
    .split('\n')
    .map(l => l.replace(/^[-*•\d.]+\s*/, '').trim())
    .filter(l => l.length > 5 && !/nenhum/i.test(l));

  return { contextSummary, actionItems };
}

async function extractInsightsForTab(noteId, content, accountName) {
  const cacheKey = `insights::${noteId}`;
  const cached = insightsCache.get(cacheKey);
  if (cached && Date.now() - cached.generatedAt < CACHE_TTL_MS) return cached.data;

  const truncated = content.slice(0, 10000);
  const prompt = `Você é um assistente de vendas da Databricks analisando notas de reuniões com o cliente "${accountName}".

Notas das reuniões (mais recentes aparecem primeiro):
${truncated}

Analise as notas e responda EXATAMENTE neste formato, sem texto adicional:

CONTEXTO:
[Resumo executivo de 3-4 frases sobre a situação atual do cliente: principais iniciativas em andamento, momentum do relacionamento, e desafios identificados. Foque no estado ATUAL, priorizando as reuniões mais recentes.]

ACTION_ITEMS:
[Liste cada action item em uma linha começando com "- ". Inclua apenas itens ABERTOS/pendentes que ainda não foram concluídos com base nas notas. Se não houver, escreva: - Nenhum action item aberto identificado]

Use português. Seja direto e objetivo.`;

  const raw = await callDatabricks(prompt, 600);
  const data = parseInsightsResponse(raw);

  insightsCache.set(cacheKey, { data, generatedAt: Date.now() });
  return data;
}

async function getAccountsInsights() {
  const results = [];

  for (const doc of DOCS) {
    for (const tab of doc.tabs) {
      const noteId = `${doc.docId}__${tab.tabId}`;
      try {
        const content = await getNoteContent(noteId);
        if (!content || content.trim().length < 100) continue;

        const insights = await extractInsightsForTab(noteId, content, tab.accountName);
        results.push({
          noteId,
          accountId: tab.accountId,
          accountName: tab.accountName,
          tabName: tab.tabName,
          docTitle: doc.docTitle,
          docsLink: `https://docs.google.com/document/d/${doc.docId}/edit`,
          ...insights,
        });
      } catch (err) {
        console.error(`Error extracting insights for ${tab.accountName} (${noteId}):`, err.message);
      }
    }
  }

  return results;
}

module.exports = { getAccountsInsights };
