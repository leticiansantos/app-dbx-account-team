// In-memory cache: cacheKey → { summary, generatedAt }
const summaryCache = new Map();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

/**
 * Calls a Databricks Model Serving endpoint (OpenAI-compatible).
 */
async function callDatabricks(prompt, maxTokens) {
  const host = process.env.DATABRICKS_HOST;
  const token = process.env.DATABRICKS_TOKEN;
  const model = process.env.DATABRICKS_MODEL || 'databricks-meta-llama-3-3-70b-instruct';

  if (!host || !token) throw new Error('DATABRICKS_HOST and DATABRICKS_TOKEN must be set in server/.env');

  const url = `${host.replace(/\/$/, '')}/serving-endpoints/${model}/invocations`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messages: [{ role: 'user', content: prompt }],
      max_tokens: maxTokens,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Databricks API error ${res.status}: ${text}`);
  }

  const data = await res.json();
  return data.choices[0].message.content.trim();
}

/**
 * Generates a brief summary for a specific meeting.
 * Sends the full notes content and event context to the AI to find the relevant section.
 * Caches by (noteId + eventDate + title).
 */
async function summarizeNote(noteId, notesContent, eventContext = {}) {
  const { title = '', date = '', attendees = [] } = eventContext;
  const cacheKey = `${noteId}::${date}::${title}`;

  const cached = summaryCache.get(cacheKey);
  if (cached && Date.now() - cached.generatedAt < CACHE_TTL_MS) {
    return cached.summary;
  }

  if (!notesContent || notesContent.trim().length < 100) return null;

  const truncated = notesContent.slice(0, 8000);
  const contextLine = [
    title && `Título da reunião: "${title}"`,
    date && `Data: ${date}`,
    attendees.length > 0 && `Participantes: ${attendees.join(', ')}`,
  ].filter(Boolean).join(' | ');

  const prompt = `Você é um assistente de vendas da Databricks. Abaixo estão as notas de reuniões com um cliente, organizadas por seções.

Contexto do evento que você deve resumir:
${contextLine}

Notas completas do documento:
${truncated}

Encontre a seção correspondente a este evento (use a data e os participantes como referência) e gere um resumo conciso em português com 3-4 frases. Foque em: principais tópicos discutidos, decisões tomadas, e próximos passos. Seja direto e objetivo. Não mencione que são "notas" ou que você está resumindo.`;

  const summary = await callDatabricks(prompt, 280);
  summaryCache.set(cacheKey, { summary, generatedAt: Date.now() });
  return summary;
}

/**
 * Generates an overall account summary from the full notes content.
 * Caches by noteId + "::general".
 */
async function summarizeAccountNotes(noteId, notesContent) {
  const cacheKey = `${noteId}::general`;
  const cached = summaryCache.get(cacheKey);
  if (cached && Date.now() - cached.generatedAt < CACHE_TTL_MS) {
    return cached.summary;
  }

  if (!notesContent || notesContent.trim().length < 100) return null;

  const truncated = notesContent.slice(0, 8000);
  const prompt = `Você é um assistente de vendas da Databricks. Abaixo estão as notas de múltiplas reuniões com um cliente.

${truncated}

Gere um resumo executivo em português com 4-5 frases sobre este cliente. Foque em: situação atual do projeto/parceria, principais temas recorrentes, desafios identificados, e próximos passos mais recentes. Seja direto e objetivo.`;

  const summary = await callDatabricks(prompt, 400);
  summaryCache.set(cacheKey, { summary, generatedAt: Date.now() });
  return summary;
}

module.exports = { summarizeNote, summarizeAccountNotes };
