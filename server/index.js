const express = require('express');
const cors = require('cors');
const { fetchNotesFromDocs, updateTabContent } = require('./services/googleDocs');

const app = express();
const PORT = 3001;

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// GET /api/notes — fetch all notes from Google Docs
app.get('/api/notes', async (_req, res) => {
  try {
    const notes = await fetchNotesFromDocs();
    res.json({ notes, syncedAt: new Date().toISOString() });
  } catch (err) {
    console.error('Error fetching notes:', err.message);
    res.json({ notes: [], error: err.message });
  }
});

// PUT /api/notes/:noteId — update a specific tab's content
// noteId format: {docId}__{tabId} (double underscore separator)
app.put('/api/notes/:noteId', async (req, res) => {
  const { noteId } = req.params;
  const { content } = req.body;

  if (typeof content !== 'string') {
    return res.status(400).json({ ok: false, error: 'Missing or invalid "content" field in request body' });
  }

  // Split on double underscore — docId may contain single underscores
  const separatorIndex = noteId.indexOf('__');
  if (separatorIndex === -1) {
    return res.status(400).json({ ok: false, error: 'Invalid noteId format. Expected "{docId}__{tabId}"' });
  }

  const docId = noteId.slice(0, separatorIndex);
  const tabId = noteId.slice(separatorIndex + 2);

  try {
    await updateTabContent(docId, tabId, content);
    res.json({ ok: true });
  } catch (err) {
    console.error(`Error updating note "${noteId}":`, err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
