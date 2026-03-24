require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const { fetchNotesFromDocs, updateTabContent, getNoteContent } = require('./services/googleDocs');
const { fetchEvents } = require('./services/googleCalendar');
const { summarizeNote, summarizeAccountNotes } = require('./services/noteSummarizer');
const { getAccountsInsights } = require('./services/accountInsights');
const { query: dbQuery, initDb } = require('./services/db');
const { DOC_ID_TO_ACCOUNTS } = require('./config/docMapping');

const app = express();
const PORT = 3001;

try { initDb(); } catch (e) { console.warn('Lakebase init skipped:', e.message); }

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

// GET /api/events — fetch events from Leticia's and Grego's calendars since Feb 1st
app.get('/api/events', async (_req, res) => {
  try {
    const events = await fetchEvents();
    res.json({ events, syncedAt: new Date().toISOString() });
  } catch (err) {
    console.error('Error fetching events:', err.message);
    res.status(500).json({ events: [], error: err.message });
  }
});

// GET /api/notes/:noteId/summary — fetch note content and generate AI summary
// Query params: title, date, attendees (comma-separated)
app.get('/api/notes/:noteId/summary', async (req, res) => {
  const { noteId } = req.params;
  const { title = '', date = '', attendees = '' } = req.query;
  const attendeeList = attendees ? attendees.split(',').map(a => a.trim()).filter(Boolean) : [];
  try {
    const content = await getNoteContent(noteId);
    const summary = await summarizeNote(noteId, content, { title, date, attendees: attendeeList });
    res.json({ summary, noteId });
  } catch (err) {
    console.error(`Error generating summary for "${noteId}":`, err.message);
    res.status(500).json({ summary: null, error: err.message });
  }
});

// GET /api/notes/:noteId/account-summary — general account summary (all meetings)
app.get('/api/notes/:noteId/account-summary', async (req, res) => {
  const { noteId } = req.params;
  try {
    const content = await getNoteContent(noteId);
    const summary = await summarizeAccountNotes(noteId, content);
    res.json({ summary, noteId });
  } catch (err) {
    console.error(`Error generating account summary for "${noteId}":`, err.message);
    res.status(500).json({ summary: null, error: err.message });
  }
});

// GET /api/accounts/insights — AI-extracted action items and context per account
app.get('/api/accounts/insights', async (_req, res) => {
  try {
    const insights = await getAccountsInsights();
    res.json({ insights });
  } catch (err) {
    console.error('Error fetching account insights:', err.message);
    res.status(500).json({ insights: [], error: err.message });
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

// ── Databricks Job helpers ────────────────────────────────────────────────────
const DATABRICKS_HOST = process.env.DATABRICKS_HOST?.replace(/\/$/, '');
const DATABRICKS_TOKEN = process.env.DATABRICKS_TOKEN;
const PROCESS_NOTES_JOB_ID    = process.env.PROCESS_NOTES_JOB_ID;
const PROCESS_MEETINGS_JOB_ID = process.env.PROCESS_MEETINGS_JOB_ID;

async function databricksApi(method, path, body) {
  const res = await fetch(`${DATABRICKS_HOST}${path}`, {
    method,
    headers: {
      'Authorization': `Bearer ${DATABRICKS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`Databricks API ${res.status}: ${await res.text()}`);
  return res.json();
}

// POST /api/jobs/process-notes — trigger the Databricks job
app.post('/api/jobs/process-notes', async (_req, res) => {
  try {
    if (!PROCESS_NOTES_JOB_ID) throw new Error('PROCESS_NOTES_JOB_ID not configured');
    const data = await databricksApi('POST', '/api/2.1/jobs/run-now', {
      job_id: Number(PROCESS_NOTES_JOB_ID),
    });
    res.json({ ok: true, run_id: data.run_id });
  } catch (err) {
    console.error('Error triggering job:', err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// GET /api/jobs/process-notes — latest run status + link
app.get('/api/jobs/process-notes', async (_req, res) => {
  try {
    if (!PROCESS_NOTES_JOB_ID) throw new Error('PROCESS_NOTES_JOB_ID not configured');
    const data = await databricksApi(
      'GET',
      `/api/2.1/jobs/runs/list?job_id=${PROCESS_NOTES_JOB_ID}&limit=1`
    );
    const run = data.runs?.[0];
    if (!run) return res.json({ run: null });
    res.json({
      run: {
        run_id: run.run_id,
        state: run.state?.life_cycle_state,
        result: run.state?.result_state,
        start_time: run.start_time,
        end_time: run.end_time,
        url: run.run_page_url,
      },
    });
  } catch (err) {
    console.error('Error fetching job status:', err.message);
    res.status(500).json({ run: null, error: err.message });
  }
});

// GET /api/data/accounts — accounts + UCOs from Lakebase
app.get('/api/data/accounts', async (_req, res) => {
  try {
    const [accRes, ucoRes] = await Promise.all([
      dbQuery('SELECT * FROM accounts ORDER BY name'),
      dbQuery('SELECT * FROM ucos ORDER BY account_id, name'),
    ]);
    const ucoMap = {};
    for (const u of ucoRes.rows) {
      if (!ucoMap[u.account_id]) ucoMap[u.account_id] = [];
      ucoMap[u.account_id].push({
        id: u.id, name: u.name, stage: u.stage, health: u.health,
        reason: u.reason || undefined,
        targetLive: u.target_live ? new Date(u.target_live).toISOString().split('T')[0] : null,
        products: u.products || [],
      });
    }
    const accounts = accRes.rows.map(a => ({
      id: a.id, name: a.name,
      consumption30d: {
        dollars: parseFloat(a.consumption_30d_dollars) || 0,
        dbus: parseInt(a.consumption_30d_dbus) || 0,
      },
      ucos: ucoMap[a.id] || [],
    }));
    res.json({ accounts });
  } catch (err) {
    console.error('Error fetching accounts from DB:', err.message);
    res.status(500).json({ accounts: [], error: err.message });
  }
});

// GET /api/data/notes — all meeting notes enriched with accountNames from docMapping
app.get('/api/data/notes', async (_req, res) => {
  try {
    const { rows } = await dbQuery(
      `SELECT id, doc_id, tab_id, tab_name, summary, action_items, processed_at, updated_at
       FROM meeting_notes ORDER BY updated_at DESC NULLS LAST`
    );

    const notes = rows.map(r => ({
      id: r.id,
      tabName: r.tab_name,
      summary: r.summary,
      actionItems: r.action_items || [],
      processedAt: r.processed_at,
      updatedAt: r.updated_at,
      accountNames: DOC_ID_TO_ACCOUNTS[r.doc_id] || [],
    }));

    res.json({ notes });
  } catch (err) {
    console.error('Error fetching notes from DB:', err.message);
    res.status(500).json({ notes: [], error: err.message });
  }
});

// ── Tasks ─────────────────────────────────────────────────────────────────────

// GET /api/tasks?accountName=... — tasks for an account (open + done today)
app.get('/api/tasks', async (req, res) => {
  const { accountName } = req.query;
  if (!accountName) return res.status(400).json({ tasks: [], error: 'accountName required' });
  try {
    const { rows } = await dbQuery(
      `SELECT id, account_name, title, done, source_note_id, created_at, completed_at
       FROM tasks
       WHERE account_name = $1
         AND (done = FALSE OR completed_at >= CURRENT_DATE)
       ORDER BY done ASC, created_at ASC`,
      [accountName]
    );
    res.json({ tasks: rows.map(r => ({
      id: r.id, accountName: r.account_name, title: r.title,
      done: r.done, sourceNoteId: r.source_note_id,
      createdAt: r.created_at, completedAt: r.completed_at,
    }))});
  } catch (err) {
    console.error('Error fetching tasks:', err.message);
    res.status(500).json({ tasks: [], error: err.message });
  }
});

// POST /api/tasks — create a task
app.post('/api/tasks', async (req, res) => {
  const { accountName, title, sourceNoteId } = req.body;
  if (!accountName || !title) return res.status(400).json({ ok: false, error: 'accountName and title required' });
  try {
    const { rows } = await dbQuery(
      `INSERT INTO tasks (account_name, title, source_note_id)
       VALUES ($1, $2, $3) RETURNING id`,
      [accountName, title, sourceNoteId || null]
    );
    res.json({ ok: true, id: rows[0].id });
  } catch (err) {
    console.error('Error creating task:', err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// PATCH /api/tasks/:id — update done or title
app.patch('/api/tasks/:id', async (req, res) => {
  const { id } = req.params;
  const { done, title } = req.body;
  try {
    if (typeof done === 'boolean') {
      await dbQuery(
        `UPDATE tasks SET done=$1, completed_at=$2 WHERE id=$3`,
        [done, done ? new Date() : null, id]
      );
    } else if (title !== undefined) {
      await dbQuery(`UPDATE tasks SET title=$1 WHERE id=$2`, [title, id]);
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Error updating task:', err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// DELETE /api/tasks/:id
app.delete('/api/tasks/:id', async (req, res) => {
  try {
    await dbQuery('DELETE FROM tasks WHERE id=$1', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('Error deleting task:', err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// GET /api/profiles/:accountId — load profile from Lakebase
app.get('/api/profiles/:accountId', async (req, res) => {
  try {
    const { rows } = await dbQuery(
      'SELECT * FROM account_profiles WHERE account_id = $1',
      [req.params.accountId]
    );
    if (!rows.length) return res.json({ profile: null });
    const r = rows[0];
    res.json({ profile: {
      sections: r.sections || {},
      people: r.people || [],
      customSections: r.custom_sections || [],
      groups: r.groups || {},
    }});
  } catch (err) {
    console.error('Error fetching profile:', err.message);
    res.status(500).json({ profile: null, error: err.message });
  }
});

// PUT /api/profiles/:accountId — save profile to Lakebase
app.put('/api/profiles/:accountId', async (req, res) => {
  try {
    const { accountId } = req.params;
    const { sections = {}, people = [], customSections = [], groups = {} } = req.body;
    await dbQuery(`
      INSERT INTO account_profiles (account_id, sections, people, custom_sections, groups, updated_at)
      VALUES ($1, $2::jsonb, $3::jsonb, $4::jsonb, $5::jsonb, NOW())
      ON CONFLICT (account_id) DO UPDATE
        SET sections=$2::jsonb, people=$3::jsonb, custom_sections=$4::jsonb, groups=$5::jsonb, updated_at=NOW()
    `, [
      accountId,
      JSON.stringify(sections),
      JSON.stringify(people),
      JSON.stringify(customSections),
      JSON.stringify(groups),
    ]);
    res.json({ ok: true });
  } catch (err) {
    console.error('Error saving profile:', err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// ── Auto Meeting Summaries ────────────────────────────────────────────────────

// POST /api/jobs/process-meetings — trigger the Databricks meeting processing job
app.post('/api/jobs/process-meetings', async (_req, res) => {
  try {
    if (!PROCESS_MEETINGS_JOB_ID) throw new Error('PROCESS_MEETINGS_JOB_ID not configured');
    const data = await databricksApi('POST', '/api/2.1/jobs/run-now', {
      job_id: Number(PROCESS_MEETINGS_JOB_ID),
    });
    res.json({ ok: true, run_id: data.run_id });
  } catch (err) {
    console.error('Error triggering meetings job:', err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// GET /api/jobs/process-meetings — latest run status
app.get('/api/jobs/process-meetings', async (_req, res) => {
  try {
    if (!PROCESS_MEETINGS_JOB_ID) throw new Error('PROCESS_MEETINGS_JOB_ID not configured');
    const data = await databricksApi(
      'GET',
      `/api/2.1/jobs/runs/list?job_id=${PROCESS_MEETINGS_JOB_ID}&limit=1`
    );
    const run = data.runs?.[0];
    if (!run) return res.json({ run: null });
    res.json({
      run: {
        run_id: run.run_id,
        state: run.state?.life_cycle_state,
        result: run.state?.result_state,
        start_time: run.start_time,
        end_time: run.end_time,
        url: run.run_page_url,
      },
    });
  } catch (err) {
    console.error('Error fetching meetings job status:', err.message);
    res.status(500).json({ run: null, error: err.message });
  }
});

// GET /api/data/meetings — all auto-processed meeting summaries
app.get('/api/data/meetings', async (_req, res) => {
  try {
    // Add email_sent column if it doesn't exist
    await dbQuery(`ALTER TABLE auto_meeting_summaries ADD COLUMN IF NOT EXISTS email_sent BOOLEAN DEFAULT FALSE`);
    const { rows } = await dbQuery(
      `SELECT id, file_name, file_type, meeting_date, email_subject, summary, next_steps, processed_at, error, email_sent
       FROM auto_meeting_summaries
       ORDER BY meeting_date DESC NULLS LAST, processed_at DESC`
    );
    const meetings = rows.map(r => ({
      id: r.id,
      fileName: r.file_name,
      fileType: r.file_type,
      meetingDate: r.meeting_date ? new Date(r.meeting_date).toISOString().split('T')[0] : null,
      emailSubject: r.email_subject,
      emailBody: r.summary,
      nextSteps: r.next_steps || [],
      processedAt: r.processed_at,
      error: r.error || null,
      emailSent: r.email_sent || false,
    }));
    res.json({ meetings });
  } catch (err) {
    console.error('Error fetching meetings:', err.message);
    res.status(500).json({ meetings: [], error: err.message });
  }
});

// PATCH /api/data/meetings/:id/email-sent — mark email as sent/unsent
app.patch('/api/data/meetings/:id/email-sent', async (req, res) => {
  const { id } = req.params;
  const { emailSent } = req.body;
  try {
    await dbQuery(
      `UPDATE auto_meeting_summaries SET email_sent = $1 WHERE id = $2`,
      [emailSent, id]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error('Error updating email_sent:', err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
