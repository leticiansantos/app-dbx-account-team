import { useState, useMemo } from "react";
import { calendarEvents } from "../data/calendarEvents";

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

function EventDetail({ event, onUpdateNotes }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(event.notes || "");

  function handleSave() {
    onUpdateNotes(event.id, draft);
    setEditing(false);
  }

  function handleCancel() {
    setDraft(event.notes || "");
    setEditing(false);
  }

  // reset draft when event changes
  useState(() => { setDraft(event.notes || ""); setEditing(false); });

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
      </div>

      {/* notes */}
      <div className="flex-1 overflow-y-auto px-6 py-4 min-h-0">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Notas da Reunião
          </h3>
          {!editing ? (
            <button
              onClick={() => { setDraft(event.notes || ""); setEditing(true); }}
              className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100 flex items-center gap-1"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
              Editar
            </button>
          ) : (
            <div className="flex gap-1.5">
              <button onClick={handleCancel} className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded hover:bg-gray-100">Cancelar</button>
              <button onClick={handleSave} className="text-xs bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700">Salvar</button>
            </div>
          )}
        </div>

        {editing ? (
          <textarea
            value={draft}
            onChange={e => setDraft(e.target.value)}
            className="w-full h-80 text-sm font-mono text-gray-700 border border-gray-200 rounded-lg p-3 resize-none focus:outline-none focus:ring-1 focus:ring-red-300 focus:border-red-300 leading-relaxed"
            placeholder="Adicione notas da reunião em Markdown..."
          />
        ) : (
          <div className="prose prose-sm max-w-none">
            <MarkdownView content={event.notes} />
          </div>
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

export default function CalendarPage() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [weekStart, setWeekStart] = useState(() => startOfWeek(today));
  const [personFilter, setPersonFilter] = useState("Todos");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [events, setEvents] = useState(calendarEvents);

  const weekEnd = addDays(weekStart, 6);
  const weekDays = Array.from({ length: 7 }, (_, i) => toYMD(addDays(weekStart, i)));

  const filteredEvents = useMemo(() => {
    return events.filter(ev => {
      if (personFilter !== "Todos" && !ev.persons.includes(personFilter)) return false;
      return weekDays.includes(ev.date);
    });
  }, [events, personFilter, weekDays]);

  // group by date
  const byDate = useMemo(() => {
    const map = {};
    for (const day of weekDays) {
      const dayEvents = filteredEvents.filter(e => e.date === day).sort((a, b) => a.startTime.localeCompare(b.startTime));
      if (dayEvents.length) map[day] = dayEvents;
    }
    return map;
  }, [filteredEvents, weekDays]);

  const totalFiltered = filteredEvents.length;

  function handleUpdateNotes(id, notes) {
    setEvents(prev => prev.map(e => e.id === id ? { ...e, notes } : e));
    setSelectedEvent(prev => prev?.id === id ? { ...prev, notes } : prev);
  }

  function goTodayWeek() {
    setWeekStart(startOfWeek(today));
  }

  const isCurrentWeek = toYMD(weekStart) === toYMD(startOfWeek(today));

  return (
    <div className="flex flex-col h-screen">
      {/* top bar */}
      <div className="shrink-0 bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold text-gray-900">Calendário</h1>
          <span className="text-sm text-gray-400">{totalFiltered} evento{totalFiltered !== 1 ? "s" : ""} esta semana</span>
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
        {/* left panel — event list */}
        <aside className="w-80 shrink-0 border-r border-gray-200 bg-white flex flex-col overflow-hidden">
          {/* week nav */}
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between shrink-0">
            <button
              onClick={() => setWeekStart(d => addDays(d, -7))}
              className="w-7 h-7 flex items-center justify-center rounded hover:bg-gray-100 text-gray-500"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div className="text-center">
              <p className="text-sm font-semibold text-gray-800">{formatWeekRange(weekStart)}</p>
              {!isCurrentWeek && (
                <button onClick={goTodayWeek} className="text-xs text-red-600 hover:underline">Voltar para hoje</button>
              )}
            </div>
            <button
              onClick={() => setWeekStart(d => addDays(d, 7))}
              className="w-7 h-7 flex items-center justify-center rounded hover:bg-gray-100 text-gray-500"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          {/* events */}
          <div className="flex-1 overflow-y-auto px-2 py-2">
            {Object.keys(byDate).length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <svg className="w-8 h-8 mx-auto mb-2 text-gray-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p className="text-sm">Nenhum evento esta semana</p>
              </div>
            ) : (
              weekDays.filter(d => byDate[d]).map(day => {
                const isToday = day === toYMD(today);
                return (
                  <div key={day} className="mb-3">
                    <div className={`flex items-center gap-2 px-1 mb-1`}>
                      <span className={`text-xs font-semibold capitalize ${isToday ? "text-red-600" : "text-gray-500"}`}>
                        {formatShort(day)}
                      </span>
                      {isToday && <span className="text-[10px] bg-red-600 text-white px-1.5 py-0.5 rounded-full">hoje</span>}
                    </div>
                    <div className="space-y-0.5">
                      {byDate[day].map(ev => (
                        <EventItem
                          key={ev.id}
                          event={ev}
                          selected={selectedEvent}
                          onClick={() => setSelectedEvent(ev)}
                        />
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* right panel — detail */}
        <main className="flex-1 overflow-hidden bg-white">
          {selectedEvent ? (
            <EventDetail
              key={selectedEvent.id}
              event={events.find(e => e.id === selectedEvent.id) || selectedEvent}
              onUpdateNotes={handleUpdateNotes}
            />
          ) : (
            <EmptyDetail />
          )}
        </main>
      </div>
    </div>
  );
}
