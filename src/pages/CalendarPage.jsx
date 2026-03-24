import { useState, useMemo, useEffect, useRef } from "react";

// ─── helpers ────────────────────────────────────────────────────────────────

function parseDate(str) {
  const [y, m, d] = str.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatDate(str) {
  const d = parseDate(str);
  return d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
}

function formatShort(str) {
  const d = parseDate(str);
  return d.toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "short" });
}

function startOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday as first day
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function toYMD(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatWeekRange(weekStart) {
  const weekEnd = addDays(weekStart, 6);
  const opts = { day: "numeric", month: "short" };
  return `${weekStart.toLocaleDateString("pt-BR", opts)} – ${weekEnd.toLocaleDateString("pt-BR", opts)}`;
}

// ─── inline markdown renderer ───────────────────────────────────────────────

function renderInline(text) {
  const parts = [];
  const regex = /(\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`|~~(.+?)~~)/g;
  let last = 0, m, key = 0;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[2]) parts.push(<strong key={key++}>{m[2]}</strong>);
    else if (m[3]) parts.push(<em key={key++}>{m[3]}</em>);
    else if (m[4]) parts.push(<code key={key++} className="bg-gray-100 text-red-600 text-xs px-1 py-0.5 rounded font-mono">{m[4]}</code>);
    else if (m[5]) parts.push(<del key={key++}>{m[5]}</del>);
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function MarkdownView({ content }) {
  if (!content) return <p className="text-gray-400 text-sm italic">Sem notas.</p>;
  const lines = content.split("\n");
  const elements = [];
  let listItems = [];
  let key = 0;

  function flushList() {
    if (listItems.length) {
      elements.push(<ul key={key++} className="list-none pl-2 mb-2 space-y-1">{listItems}</ul>);
      listItems = [];
    }
  }

  for (const raw of lines) {
    const line = raw;
    if (/^### /.test(line)) { flushList(); elements.push(<h3 key={key++} className="text-sm font-semibold text-gray-700 mt-3 mb-1">{renderInline(line.slice(4))}</h3>); }
    else if (/^## /.test(line)) { flushList(); elements.push(<h2 key={key++} className="text-base font-semibold text-gray-800 mt-4 mb-1 border-b border-gray-100 pb-1">{renderInline(line.slice(3))}</h2>); }
    else if (/^# /.test(line)) { flushList(); elements.push(<h1 key={key++} className="text-lg font-bold text-gray-900 mt-2 mb-2">{renderInline(line.slice(2))}</h1>); }
    else if (/^- \[x\] /.test(line)) {
      listItems.push(<li key={key++} className="flex items-start gap-2 text-sm text-gray-400 line-through"><span className="mt-0.5 text-green-500 shrink-0">✓</span><span>{renderInline(line.slice(6))}</span></li>);
    }
    else if (/^- \[ \] /.test(line)) {
      listItems.push(<li key={key++} className="flex items-start gap-2 text-sm text-gray-700"><span className="mt-0.5 w-4 h-4 border border-gray-300 rounded shrink-0 inline-block" /><span>{renderInline(line.slice(6))}</span></li>);
    }
    else if (/^- /.test(line)) {
      listItems.push(<li key={key++} className="flex items-start gap-2 text-sm text-gray-700"><span className="mt-1.5 w-1.5 h-1.5 bg-gray-400 rounded-full shrink-0" /><span>{renderInline(line.slice(2))}</span></li>);
    }
    else if (/^\d+\. /.test(line)) {
      const num = line.match(/^(\d+)\. /)[1];
      listItems.push(<li key={key++} className="flex items-start gap-2 text-sm text-gray-700"><span className="shrink-0 text-gray-400 w-4 text-right">{num}.</span><span>{renderInline(line.replace(/^\d+\. /, ""))}</span></li>);
    }
    else if (/^> /.test(line)) { flushList(); elements.push(<blockquote key={key++} className="border-l-2 border-gray-300 pl-3 text-sm text-gray-500 italic my-1">{renderInline(line.slice(2))}</blockquote>); }
    else if (line.trim() === "") { flushList(); elements.push(<div key={key++} className="h-1" />); }
    else { flushList(); elements.push(<p key={key++} className="text-sm text-gray-700 leading-relaxed">{renderInline(line)}</p>); }
  }
  flushList();
  return <div>{elements}</div>;
}

// ─── person avatar ──────────────────────────────────────────────────────────

function Avatar({ person, size = "sm" }) {
  const isLeticia = person === "Leticia";
  const sz = size === "sm" ? "w-5 h-5 text-[10px]" : "w-7 h-7 text-xs";
  return (
    <span className={`${sz} rounded-full font-semibold flex items-center justify-center shrink-0 ${isLeticia ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"}`}>
      {person[0]}
    </span>
  );
}

// ─── event list item ─────────────────────────────────────────────────────────

function EventItem({ event, selected, onClick }) {
  const isSelected = selected?.id === event.id;
  const hasNotes = Boolean(event.notes);

  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${isSelected ? "bg-red-50 border border-red-200" : "hover:bg-gray-50 border border-transparent"}`}
    >
      <div className="flex items-start gap-2">
        <div className="mt-0.5 flex flex-col items-center shrink-0 w-10">
          <span className="text-xs font-bold text-gray-800 leading-none">{event.startTime}</span>
          <span className="text-[10px] text-gray-400">{event.endTime}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className={`text-sm font-medium leading-tight truncate ${isSelected ? "text-red-700" : "text-gray-800"}`}>{event.title}</p>
          <p className="text-xs text-gray-500 mt-0.5 truncate">{event.accountName}</p>
          <div className="flex items-center gap-1.5 mt-1">
            {event.persons.map(p => <Avatar key={p} person={p} size="sm" />)}
            {event.group && (
              <span className="text-[10px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">{event.group}</span>
            )}
            {hasNotes && (
              <span className="ml-auto text-[10px] text-gray-400 flex items-center gap-0.5">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                notas
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}

// ─── event detail panel ──────────────────────────────────────────────────────

function EventDetail({ event }) {
  const locationIcon = (
    <svg className="w-4 h-4 text-gray-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );

  return (
    <div className="flex flex-col h-full">
      {/* header */}
      <div className="px-6 py-5 border-b border-gray-100 shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-gray-900 leading-tight">{event.title}</h2>
            <p className="text-sm text-gray-500 mt-1 capitalize">{formatDate(event.date)}</p>
          </div>
          <span className="shrink-0 text-sm font-medium text-gray-700 bg-gray-100 px-3 py-1 rounded-lg whitespace-nowrap">
            {event.startTime} – {event.endTime}
          </span>
        </div>

        {/* meta row */}
        <div className="mt-4 flex flex-wrap gap-4">
          {/* account */}
          <a
            href={`https://databricks.lightning.force.com/lightning/r/Account/${event.accountId}/view`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 text-sm text-gray-700 hover:text-red-600 group"
          >
            <svg className="w-4 h-4 text-gray-400 group-hover:text-red-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            {event.accountName}
            {event.group && <span className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">{event.group}</span>}
          </a>

          {/* location */}
          {event.location && (
            <span className="flex items-center gap-1.5 text-sm text-gray-500">
              {locationIcon}
              {event.location}
            </span>
          )}

          {/* persons */}
          <span className="flex items-center gap-1.5">
            {event.persons.map(p => (
              <span key={p} className="flex items-center gap-1 text-sm text-gray-600">
                <Avatar person={p} size="sm" />{p}
              </span>
            ))}
          </span>
        </div>

        {/* attendees */}
        {event.attendees?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {event.attendees.map((a, i) => (
              <span key={i} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{a}</span>
            ))}
          </div>
        )}

        {/* docs link */}
        {event.docsLink && (
          <a
            href={event.docsLink}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-800 hover:underline"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Abrir Google Docs
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        )}

        {/* AI summary from linked Google Docs notes */}
        {event.linkedNoteId && (
          <NoteSummary
            linkedNoteId={event.linkedNoteId}
            eventTitle={event.title}
            eventDate={event.date}
            attendees={event.attendees}
          />
        )}
      </div>

    </div>
  );
}

// ─── empty state ─────────────────────────────────────────────────────────────

function EmptyDetail() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-8 text-gray-400">
      <svg className="w-12 h-12 mb-3 text-gray-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
      <p className="text-sm font-medium text-gray-500">Selecione um evento</p>
      <p className="text-xs mt-1">Clique em um evento para ver detalhes e notas</p>
    </div>
  );
}

// ─── main page ───────────────────────────────────────────────────────────────

// ─── summary panel ───────────────────────────────────────────────────────────

function NoteSummary({ linkedNoteId, eventTitle, eventDate, attendees }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!linkedNoteId) return;
    setLoading(true);
    setSummary(null);
    setError(null);
    const params = new URLSearchParams({
      title: eventTitle || '',
      date: eventDate || '',
      attendees: (attendees || []).join(','),
    });
    fetch(`/api/notes/${encodeURIComponent(linkedNoteId)}/summary?${params}`)
      .then(r => r.json())
      .then(({ summary: s, error: e }) => {
        if (e) setError(e);
        else setSummary(s);
      })
      .catch(() => setError("Erro ao gerar resumo"))
      .finally(() => setLoading(false));
  }, [linkedNoteId, eventDate, eventTitle]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!linkedNoteId) return null;

  return (
    <div className="mt-4 border border-gray-100 rounded-lg bg-gray-50 p-4">
      <div className="flex items-center gap-2 mb-2">
        <svg className="w-4 h-4 text-red-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
        <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Resumo das notas</span>
      </div>
      {loading ? (
        <div className="flex items-center gap-2 text-xs text-gray-400 py-1">
          <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
          </svg>
          Gerando resumo...
        </div>
      ) : error ? (
        <p className="text-xs text-red-400">{error}</p>
      ) : summary ? (
        <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{summary}</p>
      ) : (
        <p className="text-xs text-gray-400">Sem notas disponíveis para este cliente.</p>
      )}
    </div>
  );
}

// ─── mini calendar dropdown ───────────────────────────────────────────────────

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function MiniCalendar({ selectedDay, daysWithEvents, onSelect, onClose }) {
  const initial = selectedDay ? parseDate(selectedDay) : new Date();
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth()); // 0-based

  const daysSet = useMemo(() => new Set(daysWithEvents), [daysWithEvents]);
  const todayStr = toYMD(new Date());

  // Build calendar grid: 6 rows × 7 cols, padded with nulls
  const grid = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [viewYear, viewMonth]);

  function prevMonth() {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  }
  function nextMonth() {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  }

  const monthLabel = new Date(viewYear, viewMonth, 1)
    .toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

  return (
    <div className="absolute top-full mt-1 left-1/2 -translate-x-1/2 z-50 bg-white border border-gray-200 rounded-xl shadow-lg p-3 w-64">
      {/* month nav */}
      <div className="flex items-center justify-between mb-2">
        <button onClick={prevMonth} className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 text-gray-500">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <span className="text-xs font-semibold text-gray-700 capitalize">{monthLabel}</span>
        <button onClick={nextMonth} className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 text-gray-500">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* weekday headers */}
      <div className="grid grid-cols-7 mb-1">
        {WEEKDAYS.map(d => (
          <div key={d} className="text-center text-[10px] font-semibold text-gray-400 py-0.5">{d}</div>
        ))}
      </div>

      {/* day cells */}
      <div className="grid grid-cols-7 gap-y-0.5">
        {grid.map((day, i) => {
          if (!day) return <div key={i} />;
          const ymd = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const hasEvent = daysSet.has(ymd);
          const isSelected = ymd === selectedDay;
          const isToday = ymd === todayStr;
          return (
            <button
              key={i}
              onClick={() => { onSelect(ymd); onClose(); }}
              className={`relative flex flex-col items-center justify-center h-8 w-full rounded-lg text-xs font-medium transition-colors
                ${isSelected ? "bg-red-600 text-white" :
                  isToday ? "bg-red-50 text-red-600 font-bold" :
                  hasEvent ? "hover:bg-red-50 text-gray-800" :
                  "text-gray-300 hover:bg-gray-50"}`}
            >
              {day}
              {hasEvent && !isSelected && (
                <span className={`absolute bottom-0.5 w-1 h-1 rounded-full ${isToday ? "bg-red-400" : "bg-red-400"}`} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── account summary panel ────────────────────────────────────────────────────

function AccountSummary({ noteId, accountName }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!noteId) return;
    setLoading(true);
    setSummary(null);
    fetch(`/api/notes/${encodeURIComponent(noteId)}/account-summary`)
      .then(r => r.json())
      .then(({ summary: s }) => setSummary(s))
      .catch(() => setSummary(null))
      .finally(() => setLoading(false));
  }, [noteId]);

  return (
    <div className="flex flex-col h-full overflow-y-auto px-6 py-6">
      <div className="flex items-center gap-2 mb-4">
        <svg className="w-5 h-5 text-red-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
        <h2 className="text-lg font-bold text-gray-900">{accountName}</h2>
      </div>
      <div className="bg-gray-50 border border-gray-100 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <svg className="w-4 h-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Resumo geral do cliente</span>
        </div>
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
            Gerando resumo...
          </div>
        ) : summary ? (
          <p className="text-sm text-gray-700 leading-relaxed">{summary}</p>
        ) : (
          <p className="text-sm text-gray-400">Sem notas disponíveis para este cliente.</p>
        )}
      </div>
      <p className="text-xs text-gray-400 mt-4 text-center">Selecione uma reunião para ver o resumo específico</p>
    </div>
  );
}

// ─── main page ───────────────────────────────────────────────────────────────

export default function CalendarPage() {
  const todayStr = toYMD(new Date());
  const calendarRef = useRef(null);
  const accountFilterRef = useRef(null);

  const [personFilter, setPersonFilter] = useState("Todos");
  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCalendar, setShowCalendar] = useState(false);
  const [accountFilter, setAccountFilter] = useState(null); // { accountName, noteId }
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);

  useEffect(() => {
    fetch("/api/events")
      .then(r => r.json())
      .then(({ events: fetched }) => {
        const list = fetched || [];
        setEvents(list);
        const days = [...new Set(list.map(e => e.date))].sort();
        const today = days.find(d => d === todayStr) || days.find(d => d >= todayStr) || days[days.length - 1];
        if (today) setSelectedDay(today);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Close dropdowns on outside click
  useEffect(() => {
    function handle(e) {
      if (showCalendar && calendarRef.current && !calendarRef.current.contains(e.target)) setShowCalendar(false);
      if (showAccountDropdown && accountFilterRef.current && !accountFilterRef.current.contains(e.target)) setShowAccountDropdown(false);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [showCalendar, showAccountDropdown]);

  // Unique accounts that have a linkedNoteId, sorted by event count desc
  const accounts = useMemo(() => {
    const map = {};
    events.forEach(e => {
      if (e.accountName && e.linkedNoteId) {
        if (!map[e.accountName]) map[e.accountName] = { accountName: e.accountName, noteId: e.linkedNoteId, count: 0 };
        map[e.accountName].count++;
      }
    });
    return Object.values(map).sort((a, b) => b.count - a.count);
  }, [events]);

  const daysWithEvents = useMemo(() => {
    return [...new Set(
      events
        .filter(e => personFilter === "Todos" || e.persons.includes(personFilter))
        .map(e => e.date)
    )].sort();
  }, [events, personFilter]);

  // Events for day view
  const dayEvents = useMemo(() => {
    if (!selectedDay) return [];
    return events
      .filter(e => e.date === selectedDay && (personFilter === "Todos" || e.persons.includes(personFilter)))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [events, selectedDay, personFilter]);

  // Events for account view (newest first)
  const accountEvents = useMemo(() => {
    if (!accountFilter) return [];
    return events
      .filter(e =>
        e.accountName === accountFilter.accountName &&
        e.date <= todayStr &&
        (personFilter === "Todos" || e.persons.includes(personFilter))
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime));
  }, [events, accountFilter, personFilter, todayStr]);

  useEffect(() => { setSelectedEvent(null); }, [selectedDay, accountFilter]);

  function goToday() {
    const closest = daysWithEvents.find(d => d >= todayStr) || daysWithEvents[0];
    if (closest) setSelectedDay(closest);
  }

  function goPrev() {
    const idx = daysWithEvents.indexOf(selectedDay);
    if (idx > 0) setSelectedDay(daysWithEvents[idx - 1]);
  }

  function goNext() {
    const idx = daysWithEvents.indexOf(selectedDay);
    if (idx < daysWithEvents.length - 1) setSelectedDay(daysWithEvents[idx + 1]);
  }

  const idx = daysWithEvents.indexOf(selectedDay);
  const hasPrev = idx > 0;
  const hasNext = idx < daysWithEvents.length - 1;
  const currentEvent = selectedEvent ? events.find(e => e.id === selectedEvent.id) || selectedEvent : null;

  return (
    <div className="flex flex-col h-screen">
      {/* top bar */}
      <div className="shrink-0 bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between gap-4">
        <h1 className="text-lg font-bold text-gray-900 shrink-0">Calendário</h1>

        {/* day navigator — hidden when filtering by account */}
        <div className={`flex items-center gap-2 ${accountFilter ? "invisible pointer-events-none" : ""}`}>
          <button
            onClick={goPrev}
            disabled={!hasPrev || loading}
            className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          {/* date button → opens custom calendar dropdown */}
          <div className="relative" ref={calendarRef}>
            <button
              onClick={() => !loading && setShowCalendar(v => !v)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-colors group ${
                showCalendar ? "border-red-300 bg-red-50" : "border-gray-200 hover:border-red-300 hover:bg-red-50"
              }`}
            >
              <svg className={`w-4 h-4 shrink-0 ${showCalendar ? "text-red-400" : "text-gray-400 group-hover:text-red-400"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {loading ? (
                <span className="text-sm text-gray-400">Carregando...</span>
              ) : selectedDay ? (
                <span className="text-sm font-semibold text-gray-800 capitalize">{formatDate(selectedDay)}</span>
              ) : (
                <span className="text-sm text-gray-400">Selecione uma data</span>
              )}
            </button>

            {showCalendar && (
              <MiniCalendar
                selectedDay={selectedDay}
                daysWithEvents={daysWithEvents}
                onSelect={setSelectedDay}
                onClose={() => setShowCalendar(false)}
              />
            )}
          </div>

          <button
            onClick={goNext}
            disabled={!hasNext || loading}
            className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          {selectedDay !== todayStr && !loading && (
            <button onClick={goToday} className="text-xs text-red-600 hover:text-red-700 hover:underline px-1">
              Hoje
            </button>
          )}
        </div>

        {/* account filter */}
        <div className="relative" ref={accountFilterRef}>
          <button
            onClick={() => !loading && setShowAccountDropdown(v => !v)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors ${
              accountFilter
                ? "border-red-400 bg-red-600 text-white"
                : showAccountDropdown
                  ? "border-red-300 bg-red-50 text-gray-700"
                  : "border-gray-200 text-gray-600 hover:border-red-300 hover:bg-red-50"
            }`}
          >
            <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <span className="max-w-[140px] truncate">{accountFilter ? accountFilter.accountName : "Filtrar por cliente"}</span>
            {accountFilter
              ? <button onClick={e => { e.stopPropagation(); setAccountFilter(null); }} className="ml-1 opacity-70 hover:opacity-100">✕</button>
              : <svg className="w-3 h-3 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            }
          </button>
          {showAccountDropdown && (
            <div className="absolute top-full mt-1 right-0 z-50 bg-white border border-gray-200 rounded-xl shadow-lg py-1 w-64">
              {accounts.map(a => (
                <button
                  key={a.accountName}
                  onClick={() => { setAccountFilter(a); setShowAccountDropdown(false); }}
                  className={`w-full flex items-center justify-between px-4 py-2 text-left text-sm hover:bg-red-50 transition-colors ${
                    accountFilter?.accountName === a.accountName ? "text-red-700 font-semibold bg-red-50" : "text-gray-700"
                  }`}
                >
                  <span className="truncate">{a.accountName}</span>
                  <span className="text-xs text-gray-400 shrink-0 ml-2">{a.count} reuniões</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* person filter */}
        <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-0.5">
          {["Todos", "Leticia", "Grego"].map(p => (
            <button
              key={p}
              onClick={() => setPersonFilter(p)}
              className={`flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-md transition-colors font-medium ${
                personFilter === p ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {p !== "Todos" && <Avatar person={p} size="sm" />}
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* left: event list */}
        <div className="w-80 shrink-0 border-r border-gray-200 bg-white flex flex-col overflow-hidden">
          <div className="px-4 py-2.5 border-b border-gray-100 shrink-0">
            {accountFilter ? (
              <p className="text-xs text-gray-400">{accountEvents.length} reuniõe{accountEvents.length !== 1 ? "s" : ""} · mais recentes primeiro</p>
            ) : (
              <p className="text-xs text-gray-400">{loading ? "Carregando..." : `${dayEvents.length} reuniõe${dayEvents.length !== 1 ? "s" : ""}`}</p>
            )}
          </div>
          <div className="flex-1 overflow-y-auto px-2 py-2">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <svg className="w-5 h-5 animate-spin text-gray-300" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
              </div>
            ) : accountFilter ? (
              accountEvents.length === 0 ? (
                <p className="text-center text-xs text-gray-400 py-8">Nenhuma reunião encontrada</p>
              ) : (
                <div className="space-y-0.5">
                  {accountEvents.map((ev, i) => {
                    const prevDate = i > 0 ? accountEvents[i - 1].date : null;
                    const showDate = ev.date !== prevDate;
                    return (
                      <div key={ev.id}>
                        {showDate && (
                          <div className="px-3 pt-3 pb-1">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 capitalize">
                              {formatDate(ev.date)}
                            </span>
                          </div>
                        )}
                        <EventItem event={ev} selected={selectedEvent} onClick={() => setSelectedEvent(ev)} />
                      </div>
                    );
                  })}
                </div>
              )
            ) : dayEvents.length === 0 ? (
              <p className="text-center text-xs text-gray-400 py-8">Sem reuniões neste dia</p>
            ) : (
              <div className="space-y-0.5">
                {dayEvents.map(ev => (
                  <EventItem key={ev.id} event={ev} selected={selectedEvent} onClick={() => setSelectedEvent(ev)} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* right: event detail or account summary */}
        <main className="flex-1 overflow-hidden bg-white">
          {currentEvent ? (
            <EventDetail key={currentEvent.id} event={currentEvent} />
          ) : accountFilter ? (
            <AccountSummary noteId={accountFilter.noteId} accountName={accountFilter.accountName} />
          ) : (
            <EmptyDetail />
          )}
        </main>
      </div>
    </div>
  );
}
