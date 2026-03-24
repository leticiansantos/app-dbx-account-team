const { google } = require('googleapis');
const { DOCS } = require('../config/docMapping');

const QUOTA_PROJECT = 'gcp-sandbox-field-eng';

// Build a flat list of { domain, noteId, accountName, accountId } for fast lookup
const DOMAIN_MAP = [];
for (const doc of DOCS) {
  for (const tab of doc.tabs) {
    for (const domain of (tab.domains || [])) {
      DOMAIN_MAP.push({
        domain,
        noteId: `${doc.docId}__${tab.tabId}`,
        accountName: tab.accountName,
        accountId: tab.accountId,
      });
    }
  }
}

/**
 * Returns the best matching noteId for an event based on external attendee email domains.
 * Returns null if no match found.
 */
function matchNoteId(rawAttendees) {
  for (const attendee of rawAttendees) {
    if (!attendee.email || attendee.resource) continue;
    if (attendee.email.endsWith('@databricks.com')) continue;
    const domain = attendee.email.split('@')[1];
    if (!domain) continue;
    const match = DOMAIN_MAP.find(d => domain === d.domain || domain.endsWith('.' + d.domain));
    if (match) return match;
  }
  return null;
}
const LETICIA_CALENDAR = 'leticia.santos@databricks.com';
const GREGO_CALENDAR = 'alexandre.stratikopoulos@databricks.com';
const TIME_MIN = '2026-02-01T00:00:00Z';
const TIMEZONE = 'America/Sao_Paulo';

function getTimeMax() {
  const d = new Date();
  d.setDate(d.getDate() + 90); // today + 90 days
  return d.toISOString();
}

function getAuth() {
  return new google.auth.GoogleAuth({
    scopes: ['https://www.googleapis.com/auth/calendar.readonly'],
    quotaProjectId: QUOTA_PROJECT,
  });
}

function formatTime(dateTimeStr) {
  if (!dateTimeStr) return '';
  const d = new Date(dateTimeStr);
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: TIMEZONE });
}

function getDate(eventStart) {
  if (eventStart.date) return eventStart.date; // all-day
  return new Date(eventStart.dateTime).toLocaleDateString('sv-SE', { timeZone: TIMEZONE }); // YYYY-MM-DD
}

/**
 * Fetches all events from a given calendar since TIME_MIN.
 * Returns a Map of eventId → raw Google Calendar event.
 */
async function fetchCalendarEvents(calendarClient, calendarId) {
  const allEvents = new Map();
  let pageToken = undefined;

  do {
    const res = await calendarClient.events.list({
      calendarId,
      timeMin: TIME_MIN,
      timeMax: getTimeMax(),
      singleEvents: true,
      orderBy: 'startTime',
      maxResults: 2500,
      pageToken,
    });
    const items = res.data.items || [];
    for (const ev of items) {
      if (ev.status === 'cancelled') continue;
      allEvents.set(ev.id, ev);
    }
    pageToken = res.data.nextPageToken;
  } while (pageToken);

  return allEvents;
}

/**
 * Fetches and merges events from Leticia's and Grego's calendars.
 * Returns an array of event objects shaped for the frontend.
 */
async function fetchEvents() {
  const auth = getAuth();
  const calendarClient = google.calendar({ version: 'v3', auth });

  const [leticiaEvents, gregoEvents] = await Promise.all([
    fetchCalendarEvents(calendarClient, LETICIA_CALENDAR),
    fetchCalendarEvents(calendarClient, GREGO_CALENDAR),
  ]);

  // Merge: same event ID in both calendars → persons includes both
  const merged = new Map();

  for (const [id, ev] of leticiaEvents) {
    merged.set(id, { ev, persons: ['Leticia'] });
  }

  for (const [id, ev] of gregoEvents) {
    if (merged.has(id)) {
      merged.get(id).persons.push('Grego');
    } else {
      merged.set(id, { ev, persons: ['Grego'] });
    }
  }

  const events = [];

  for (const { ev, persons } of merged.values()) {
    const start = ev.start || {};
    const end = ev.end || {};

    // Skip events with no start time/date
    if (!start.dateTime && !start.date) continue;

    // Keep only customer meetings: must have at least one external (non-Databricks) attendee
    const allAttendees = ev.attendees || [];
    const externalAttendees = allAttendees.filter(
      a => !a.resource && a.email && !a.email.endsWith('@databricks.com')
    );
    if (externalAttendees.length === 0) continue;

    const isAllDay = Boolean(start.date);
    const startTime = isAllDay ? 'Dia todo' : formatTime(start.dateTime);
    const endTime = isAllDay ? '' : formatTime(end.dateTime);

    const attendees = allAttendees
      .filter(a => !a.self && !a.resource)
      .map(a => a.displayName || a.email);

    const matched = matchNoteId(allAttendees);

    events.push({
      id: ev.id,
      title: ev.summary || '(sem título)',
      date: getDate(start),
      startTime,
      endTime,
      persons,
      accountId: matched ? matched.accountId : null,
      accountName: matched ? matched.accountName : null,
      group: null,
      attendees,
      location: ev.location || null,
      docsLink: null,
      notes: '',
      linkedNoteId: matched ? matched.noteId : null,
    });
  }

  // Sort by date + startTime
  events.sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date);
    if (dateCompare !== 0) return dateCompare;
    return a.startTime.localeCompare(b.startTime);
  });

  return events;
}

module.exports = { fetchEvents };
