const { google } = require('googleapis');
const { DOCS } = require('../config/docMapping');

const QUOTA_PROJECT = 'gcp-sandbox-field-eng';

/**
 * Returns a GoogleAuth client using ADC with the required quota project.
 */
function getAuth() {
  return new google.auth.GoogleAuth({
    scopes: ['https://www.googleapis.com/auth/documents'],
    quotaProjectId: QUOTA_PROJECT,
  });
}

/**
 * Strips the "t." prefix from a tabId (e.g. "t.0" → "0", "t.yevr53cno9nl" → "yevr53cno9nl").
 * If the tabId does not start with "t.", it is returned unchanged.
 */
function stripTabPrefix(tabId) {
  if (tabId && tabId.startsWith('t.')) {
    return tabId.slice(2);
  }
  return tabId;
}

/**
 * Converts a Google Docs body.content array to a Markdown string.
 */
function docsContentToMarkdown(bodyContent) {
  if (!bodyContent || !Array.isArray(bodyContent)) return '';

  const lines = [];

  for (const element of bodyContent) {
    const para = element.paragraph;
    if (!para) continue;

    // Gather text from all paragraph elements
    let text = '';
    const elements = para.elements || [];
    for (const el of elements) {
      const textRun = el.textRun;
      if (!textRun) continue;
      const content = textRun.content || '';
      const isBold = textRun.textStyle && textRun.textStyle.bold;
      // Strip trailing newline from individual runs before bolding
      const stripped = content.replace(/\n$/, '');
      if (isBold && stripped.length > 0) {
        text += `**${stripped}**`;
      } else {
        text += stripped;
      }
      // Re-add newline if original had it (will be handled at line level)
    }

    const namedStyle = para.paragraphStyle && para.paragraphStyle.namedStyleType;

    // Heading styles
    if (namedStyle === 'HEADING_1') {
      lines.push(`# ${text}`);
      continue;
    }
    if (namedStyle === 'HEADING_2') {
      lines.push(`## ${text}`);
      continue;
    }
    if (namedStyle === 'HEADING_3') {
      lines.push(`### ${text}`);
      continue;
    }

    // List items
    if (para.bullet) {
      const nestingLevel = para.bullet.nestingLevel || 0;
      const indent = '  '.repeat(nestingLevel);
      lines.push(`${indent}- ${text}`);
      continue;
    }

    // Empty paragraph
    if (text.trim() === '') {
      lines.push('');
      continue;
    }

    // Normal paragraph
    lines.push(text);
  }

  return lines.join('\n');
}

/**
 * Reads all configured docs and returns an array of note objects.
 */
async function fetchNotesFromDocs() {
  const auth = getAuth();
  const docsClient = google.docs({ version: 'v1', auth });

  const notes = [];

  for (const docConfig of DOCS) {
    let doc;
    try {
      const response = await docsClient.documents.get({
        documentId: docConfig.docId,
        includeTabsContent: true,
      });
      doc = response.data;
    } catch (err) {
      console.error(`Failed to load doc "${docConfig.docTitle}" (${docConfig.docId}):`, err.message);
      continue;
    }

    const allTabs = doc.tabs || [];

    for (const tabConfig of docConfig.tabs) {
      const rawTabId = stripTabPrefix(tabConfig.tabId);

      // Find the matching tab in the API response (tabId is in tabProperties)
      const matchedTab = allTabs.find((t) => {
        const apiTabId = (t.tabProperties && t.tabProperties.tabId) || '';
        return apiTabId === rawTabId || apiTabId === tabConfig.tabId;
      });

      let markdownContent = '';
      if (matchedTab && matchedTab.documentTab && matchedTab.documentTab.body) {
        markdownContent = docsContentToMarkdown(matchedTab.documentTab.body.content);
      } else {
        console.warn(`Tab "${tabConfig.tabId}" not found in doc "${docConfig.docTitle}"`);
      }

      const updatedAt = doc.revisionId
        ? new Date().toISOString() // revisionId is opaque; use current time as proxy
        : new Date().toISOString();

      notes.push({
        id: `${docConfig.docId}__${tabConfig.tabId}`,
        title: `${tabConfig.tabName} — ${tabConfig.accountName}`,
        content: markdownContent,
        docId: docConfig.docId,
        tabId: tabConfig.tabId,
        tabName: tabConfig.tabName,
        accountName: tabConfig.accountName,
        accountId: tabConfig.accountId,
        docTitle: docConfig.docTitle,
        docsLink: `https://docs.google.com/document/d/${docConfig.docId}/edit`,
        updatedAt,
        source: 'google-docs',
        images: [],
        eventId: null,
      });
    }
  }

  return notes;
}

/**
 * Replaces the entire content of a specific tab in a Google Doc with new markdown content.
 */
async function updateTabContent(docId, tabId, markdownContent) {
  const auth = getAuth();
  const docsClient = google.docs({ version: 'v1', auth });

  // Fetch the full document
  const response = await docsClient.documents.get({
    documentId: docId,
    includeTabsContent: true,
  });
  const doc = response.data;

  const rawTabId = stripTabPrefix(tabId);

  // Find the matching tab (tabId is in tabProperties)
  const allTabs = doc.tabs || [];
  const matchedTab = allTabs.find((t) => {
    const apiTabId = (t.tabProperties && t.tabProperties.tabId) || '';
    return apiTabId === rawTabId || apiTabId === tabId;
  });

  if (!matchedTab) {
    throw new Error(`Tab "${tabId}" not found in document "${docId}"`);
  }

  const body = matchedTab.documentTab && matchedTab.documentTab.body;
  if (!body || !body.content) {
    throw new Error(`Tab "${tabId}" has no body content in document "${docId}"`);
  }

  const content = body.content;

  // Determine the range to delete (skip structural element at index 0)
  const startIndex = content[1]?.startIndex ?? 1;
  const endIndex = content[content.length - 1].endIndex - 1; // preserve final newline

  const requests = [];

  // Delete existing content if there is any
  if (endIndex > startIndex) {
    requests.push({
      deleteContentRange: {
        range: {
          startIndex,
          endIndex,
          tabId: rawTabId,
        },
      },
    });
  }

  // Insert new markdown content
  requests.push({
    insertText: {
      location: {
        index: startIndex,
        tabId: rawTabId,
      },
      text: markdownContent,
    },
  });

  await docsClient.documents.batchUpdate({
    documentId: docId,
    requestBody: { requests },
  });
}

/**
 * Returns the markdown content of a single note tab.
 * noteId format: {docId}__{tabId}
 */
async function getNoteContent(noteId) {
  const sep = noteId.indexOf('__');
  if (sep === -1) throw new Error('Invalid noteId format');
  const docId = noteId.slice(0, sep);
  const tabId = noteId.slice(sep + 2);

  const auth = getAuth();
  const docsClient = google.docs({ version: 'v1', auth });

  const response = await docsClient.documents.get({
    documentId: docId,
    includeTabsContent: true,
  });

  const allTabs = response.data.tabs || [];
  const rawTabId = stripTabPrefix(tabId);
  const matchedTab = allTabs.find((t) => {
    const apiTabId = (t.tabProperties && t.tabProperties.tabId) || '';
    return apiTabId === rawTabId || apiTabId === tabId;
  });

  if (!matchedTab) return '';
  const body = matchedTab.documentTab && matchedTab.documentTab.body;
  return body ? docsContentToMarkdown(body.content) : '';
}

module.exports = { getAuth, fetchNotesFromDocs, updateTabContent, getNoteContent };
