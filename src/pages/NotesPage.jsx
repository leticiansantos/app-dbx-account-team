import { useState, useMemo, useRef, useEffect } from "react";
import { calendarEvents } from "../data/calendarEvents";

// ─── helpers ────────────────────────────────────────────────────────────────

function formatRelative(isoStr) {
  const d = new Date(isoStr);
  const now = new Date("2026-03-14T12:00:00");
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return "agora";
  if (diff < 3600) return `${Math.floor(diff / 60)}min atrás`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h atrás`;
  const days = Math.floor(diff / 86400);
  if (days === 1) return "ontem";
  if (days < 7) return `${days} dias atrás`;
  return d.toLocaleDateString("pt-BR", { day: "numeric", month: "short" });
}

function formatFull(isoStr) {
  const d = new Date(isoStr);
  return d.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function newId() {
  return `note-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function imgId() {
  return `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// ─── inline markdown renderer ────────────────────────────────────────────────

function renderInline(text) {
  const parts = [];
  const regex = /(\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`|~~(.+?)~~|\[([^\]]+)\]\(([^)]+)\))/g;
  let last = 0, m, key = 0;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[2]) parts.push(<strong key={key++}>{m[2]}</strong>);
    else if (m[3]) parts.push(<em key={key++}>{m[3]}</em>);
    else if (m[4]) parts.push(<code key={key++} className="bg-gray-100 text-red-600 text-xs px-1 py-0.5 rounded font-mono">{m[4]}</code>);
    else if (m[5]) parts.push(<del key={key++}>{m[5]}</del>);
    else if (m[6]) parts.push(<a key={key++} href={m[7]} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">{m[6]}</a>);
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function MarkdownView({ content }) {
  if (!content?.trim()) return <p className="text-gray-400 text-sm italic">Nota vazia. Clique em Editar para começar.</p>;
  const lines = content.split("\n");
  const elements = [];
  let listItems = [];
  let inCodeBlock = false;
  let codeLines = [];
  let key = 0;

  function flushList() {
    if (listItems.length) {
      elements.push(<ul key={key++} className="list-none pl-0 mb-2 space-y-1">{listItems}</ul>);
      listItems = [];
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.startsWith("```")) {
      if (!inCodeBlock) { flushList(); inCodeBlock = true; codeLines = []; continue; }
      else {
        elements.push(
          <pre key={key++} className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs font-mono text-gray-700 overflow-x-auto mb-3 whitespace-pre-wrap">
            {codeLines.join("\n")}
          </pre>
        );
        inCodeBlock = false; codeLines = []; continue;
      }
    }
    if (inCodeBlock) { codeLines.push(line); continue; }

    // table
    if (line.startsWith("|")) {
      if (lines[i + 1]?.match(/^\|[-| :]+\|$/)) {
        flushList();
        const headers = line.split("|").filter(Boolean).map(h => h.trim());
        const rows = [];
        i += 2;
        while (i < lines.length && lines[i].startsWith("|")) {
          rows.push(lines[i].split("|").filter(Boolean).map(c => c.trim()));
          i++;
        }
        i--;
        elements.push(
          <div key={key++} className="overflow-x-auto mb-3">
            <table className="text-sm w-full border-collapse">
              <thead><tr>{headers.map((h, j) => <th key={j} className="text-left border-b border-gray-200 py-1.5 px-2 text-xs font-semibold text-gray-600 bg-gray-50">{renderInline(h)}</th>)}</tr></thead>
              <tbody>{rows.map((r, ri) => <tr key={ri} className="border-b border-gray-100 hover:bg-gray-50">{r.map((c, ci) => <td key={ci} className="py-1.5 px-2 text-xs text-gray-700">{renderInline(c)}</td>)}</tr>)}</tbody>
            </table>
          </div>
        );
        continue;
      }
    }

    if (/^### /.test(line)) { flushList(); elements.push(<h3 key={key++} className="text-sm font-semibold text-gray-700 mt-4 mb-1">{renderInline(line.slice(4))}</h3>); }
    else if (/^## /.test(line)) { flushList(); elements.push(<h2 key={key++} className="text-base font-semibold text-gray-800 mt-5 mb-1.5 border-b border-gray-100 pb-1">{renderInline(line.slice(3))}</h2>); }
    else if (/^# /.test(line)) { flushList(); elements.push(<h1 key={key++} className="text-xl font-bold text-gray-900 mt-2 mb-3">{renderInline(line.slice(2))}</h1>); }
    else if (/^---$/.test(line)) { flushList(); elements.push(<hr key={key++} className="border-gray-200 my-3" />); }
    else if (/^- \[x\] /.test(line)) {
      listItems.push(<li key={key++} className="flex items-start gap-2 text-sm text-gray-400"><span className="mt-0.5 text-green-500 shrink-0 text-base leading-none">✓</span><span className="line-through">{renderInline(line.slice(6))}</span></li>);
    }
    else if (/^- \[ \] /.test(line)) {
      listItems.push(<li key={key++} className="flex items-start gap-2 text-sm text-gray-700"><span className="mt-1 w-3.5 h-3.5 border-2 border-gray-300 rounded shrink-0 inline-block" /><span>{renderInline(line.slice(6))}</span></li>);
    }
    else if (/^- /.test(line)) {
      listItems.push(<li key={key++} className="flex items-start gap-2 text-sm text-gray-700"><span className="mt-2 w-1.5 h-1.5 bg-gray-400 rounded-full shrink-0" /><span>{renderInline(line.slice(2))}</span></li>);
    }
    else if (/^\d+\. /.test(line)) {
      const num = line.match(/^(\d+)\. /)[1];
      listItems.push(<li key={key++} className="flex items-start gap-2 text-sm text-gray-700"><span className="shrink-0 text-gray-400 w-4 text-right font-mono">{num}.</span><span>{renderInline(line.replace(/^\d+\. /, ""))}</span></li>);
    }
    else if (/^> /.test(line)) { flushList(); elements.push(<blockquote key={key++} className="border-l-3 border-l-2 border-amber-400 bg-amber-50 pl-3 pr-2 py-1.5 text-sm text-amber-800 italic my-2 rounded-r">{renderInline(line.slice(2))}</blockquote>); }
    else if (line.trim() === "") { flushList(); elements.push(<div key={key++} className="h-2" />); }
    else { flushList(); elements.push(<p key={key++} className="text-sm text-gray-700 leading-relaxed">{renderInline(line)}</p>); }
  }
  flushList();
  return <div className="space-y-0.5">{elements}</div>;
}

// ─── components ──────────────────────────────────────────────────────────────

function NoteListItem({ note, selected, onClick, eventMap }) {
  const ev = note.eventId ? eventMap[note.eventId] : null;
  const preview = note.content.replace(/^#+\s+/gm, "").replace(/[*_`~\[\]]/g, "").split("\n").find(l => l.trim()) || "";

  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors group ${selected ? "bg-red-50 border border-red-200" : "hover:bg-gray-50 border border-transparent"}`}
    >
      <p className={`text-sm font-medium leading-snug line-clamp-2 ${selected ? "text-red-800" : "text-gray-800"}`}>{note.title || "Sem título"}</p>
      {preview && <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{preview}</p>}
      <div className="flex items-center gap-2 mt-1 flex-wrap">
        <span className="text-[10px] text-gray-400">{formatRelative(note.updatedAt)}</span>
        {ev && (
          <span className="text-[10px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded-full flex items-center gap-0.5 truncate max-w-[140px]">
            <svg className="w-2.5 h-2.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span className="truncate">{ev.title}</span>
          </span>
        )}
        {note.images.length > 0 && (
          <span className="text-[10px] text-gray-400 flex items-center gap-0.5">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            {note.images.length}
          </span>
        )}
        {note.source === "google-docs" && (
          <span className="text-[10px] text-green-600 bg-green-50 px-1.5 py-0.5 rounded-full">Docs</span>
        )}
      </div>
    </button>
  );
}

function AccountGroup({ accountName, notes, selectedId, onSelect, eventMap, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="mb-1">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-2 py-1.5 text-left group hover:bg-gray-50 rounded-lg"
      >
        <span className="flex items-center gap-2 min-w-0">
          <svg className={`w-3 h-3 text-gray-400 shrink-0 transition-transform ${open ? "rotate-90" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
          </svg>
          <span className="text-xs font-semibold text-gray-600 truncate">{accountName}</span>
        </span>
        <span className="text-[10px] text-gray-400 shrink-0 ml-1">{notes.length}</span>
      </button>

      {open && (
        <div className="ml-2 space-y-0.5">
          {notes.map(note => (
            <NoteListItem
              key={note.id}
              note={note}
              selected={selectedId === note.id}
              onClick={() => onSelect(note.id)}
              eventMap={eventMap}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ImageGrid({ images, onDelete }) {
  const [lightbox, setLightbox] = useState(null);

  if (images.length === 0) return null;

  return (
    <>
      <div className="flex flex-wrap gap-2 mt-3">
        {images.map(img => (
          <div key={img.id} className="relative group w-28 h-20 rounded-lg overflow-hidden border border-gray-200 shrink-0 cursor-pointer" onClick={() => setLightbox(img)}>
            <img src={img.dataUrl} alt={img.name} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
            <button
              onClick={e => { e.stopPropagation(); onDelete(img.id); }}
              className="absolute top-1 right-1 w-5 h-5 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ))}
      </div>

      {lightbox && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setLightbox(null)}>
          <div className="relative max-w-4xl max-h-full" onClick={e => e.stopPropagation()}>
            <img src={lightbox.dataUrl} alt={lightbox.name} className="max-w-full max-h-[85vh] rounded-lg shadow-2xl object-contain" />
            <p className="text-white/70 text-xs text-center mt-2">{lightbox.name}</p>
            <button
              onClick={() => setLightbox(null)}
              className="absolute -top-3 -right-3 w-7 h-7 bg-white rounded-full flex items-center justify-center shadow-md text-gray-700 hover:text-gray-900"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function NoteEditor({ note, onUpdate, onDelete, eventMap }) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [editingContent, setEditingContent] = useState(false);
  const [draft, setDraft] = useState(note.content);
  const [titleDraft, setTitleDraft] = useState(note.title);
  const [linkingEvent, setLinkingEvent] = useState(false);
  const [linkingAccount, setLinkingAccount] = useState(false);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const eventDropRef = useRef(null);
  const accountDropRef = useRef(null);

  // sync when note changes
  useEffect(() => {
    setDraft(note.content);
    setTitleDraft(note.title);
    setEditingContent(false);
    setEditingTitle(false);
    setLinkingEvent(false);
    setLinkingAccount(false);
  }, [note.id]);

  // auto-grow textarea
  useEffect(() => {
    if (editingContent && textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.max(320, textareaRef.current.scrollHeight)}px`;
    }
  }, [draft, editingContent]);

  // close dropdowns on outside click
  useEffect(() => {
    if (!linkingEvent && !linkingAccount) return;
    function handle(e) {
      if (linkingEvent && !eventDropRef.current?.contains(e.target)) setLinkingEvent(false);
      if (linkingAccount && !accountDropRef.current?.contains(e.target)) setLinkingAccount(false);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [linkingEvent, linkingAccount]);

  function saveContent() {
    onUpdate(note.id, { content: draft, updatedAt: new Date().toISOString() });
    setEditingContent(false);
  }

  function saveTitle() {
    onUpdate(note.id, { title: titleDraft, updatedAt: new Date().toISOString() });
    setEditingTitle(false);
  }

  function handleImageUpload(e) {
    const files = Array.from(e.target.files);
    files.forEach(file => {
      if (!file.type.startsWith("image/")) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        onUpdate(note.id, {
          images: [...note.images, { id: imgId(), name: file.name, dataUrl: ev.target.result, addedAt: new Date().toISOString() }],
          updatedAt: new Date().toISOString(),
        });
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  }

  function deleteImage(imgId) {
    onUpdate(note.id, { images: note.images.filter(i => i.id !== imgId), updatedAt: new Date().toISOString() });
  }

  function linkEvent(evId) {
    const ev = evId ? calendarEvents.find(e => e.id === evId) : null;
    onUpdate(note.id, {
      eventId: evId || null,
      // auto-fill account from event if note has no account yet
      ...(ev && !note.accountId ? { accountId: ev.accountId, accountName: ev.accountName } : {}),
      updatedAt: new Date().toISOString(),
    });
    setLinkingEvent(false);
  }

  function linkAccount(accountId, accountName) {
    onUpdate(note.id, { accountId: accountId || null, accountName: accountName || null, updatedAt: new Date().toISOString() });
    setLinkingAccount(false);
  }

  const linkedEvent = note.eventId ? eventMap[note.eventId] : null;
  const sortedEvents = [...calendarEvents].sort((a, b) => a.date.localeCompare(b.date));

  // derive unique accounts from calendar events
  const accountOptions = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const ev of calendarEvents) {
      if (!seen.has(ev.accountId)) { seen.add(ev.accountId); list.push({ accountId: ev.accountId, accountName: ev.accountName }); }
    }
    return list.sort((a, b) => a.accountName.localeCompare(b.accountName));
  }, []);

  return (
    <div className="flex flex-col h-full">
      {/* top toolbar */}
      <div className="shrink-0 px-6 py-3 border-b border-gray-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-gray-400 min-w-0">
          <span>Editado {formatFull(note.updatedAt)}</span>
          {note.source === "google-docs" && note.docsLink && (
            <a
              href={note.docsLink}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-green-600 hover:text-green-700 hover:underline shrink-0"
            >
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm-1 1.5L18.5 9H13V3.5zM6 20V4h5v7h7v9H6z"/>
              </svg>
              Google Docs
            </a>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {/* link account button */}
          <div className="relative" ref={accountDropRef}>
            <button
              onClick={() => setLinkingAccount(v => !v)}
              className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border transition-colors ${note.accountId ? "border-gray-200 bg-gray-50 text-gray-700" : "border-gray-200 text-gray-500 hover:bg-gray-50"}`}
            >
              <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              {note.accountId ? <span className="truncate max-w-[120px]">{note.accountName}</span> : "Vincular conta"}
              {note.accountId && (
                <span onClick={e => { e.stopPropagation(); linkAccount(null, null); }} className="ml-0.5 text-gray-400 hover:text-gray-700">×</span>
              )}
            </button>

            {linkingAccount && (
              <div className="absolute right-0 top-full mt-1 w-64 bg-white border border-gray-200 rounded-xl shadow-lg z-30 py-1 max-h-60 overflow-y-auto">
                <div className="px-3 py-1.5 text-xs text-gray-400 font-medium">Selecionar conta</div>
                {accountOptions.map(({ accountId, accountName }) => (
                  <button
                    key={accountId}
                    onClick={() => linkAccount(accountId, accountName)}
                    className={`w-full text-left px-3 py-2 text-xs hover:bg-gray-50 ${note.accountId === accountId ? "bg-gray-50 text-gray-900 font-medium" : "text-gray-700"}`}
                  >
                    {accountName}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* link event button */}
          <div className="relative" ref={eventDropRef}>
            <button
              onClick={() => setLinkingEvent(v => !v)}
              className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border transition-colors ${linkedEvent ? "border-blue-200 bg-blue-50 text-blue-700" : "border-gray-200 text-gray-500 hover:bg-gray-50"}`}
            >
              <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {linkedEvent ? <span className="truncate max-w-[120px]">{linkedEvent.title}</span> : "Vincular evento"}
              {linkedEvent && (
                <span
                  onClick={e => { e.stopPropagation(); linkEvent(null); }}
                  className="ml-0.5 text-blue-400 hover:text-blue-700"
                >×</span>
              )}
            </button>

            {linkingEvent && (
              <div className="absolute right-0 top-full mt-1 w-72 bg-white border border-gray-200 rounded-xl shadow-lg z-30 py-1 max-h-60 overflow-y-auto">
                <div className="px-3 py-1.5 text-xs text-gray-400 font-medium">Selecionar evento</div>
                {sortedEvents.map(ev => (
                  <button
                    key={ev.id}
                    onClick={() => linkEvent(ev.id)}
                    className={`w-full text-left px-3 py-2 text-xs hover:bg-gray-50 flex gap-2 items-start ${note.eventId === ev.id ? "bg-blue-50 text-blue-700" : "text-gray-700"}`}
                  >
                    <span className="text-gray-400 shrink-0">{ev.date.slice(5)}</span>
                    <span className="line-clamp-1">{ev.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* add image */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Imagem
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleImageUpload} />

          {/* delete */}
          <button
            onClick={() => { if (confirm("Excluir esta nota?")) onDelete(note.id); }}
            className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-400 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Excluir
          </button>
        </div>
      </div>

      {/* scrollable content */}
      <div className="flex-1 overflow-y-auto min-h-0 px-8 py-6">
        {/* title */}
        {editingTitle ? (
          <input
            autoFocus
            value={titleDraft}
            onChange={e => setTitleDraft(e.target.value)}
            onBlur={saveTitle}
            onKeyDown={e => { if (e.key === "Enter") saveTitle(); if (e.key === "Escape") { setTitleDraft(note.title); setEditingTitle(false); } }}
            className="w-full text-2xl font-bold text-gray-900 bg-transparent border-0 border-b-2 border-red-300 focus:outline-none pb-1 mb-5"
          />
        ) : (
          <h1
            onClick={() => setEditingTitle(true)}
            className="text-2xl font-bold text-gray-900 mb-5 cursor-text hover:bg-gray-50 rounded px-1 -ml-1 py-0.5 transition-colors"
          >
            {note.title || <span className="text-gray-300">Sem título</span>}
          </h1>
        )}

        {/* linked event banner */}
        {linkedEvent && (
          <div className="mb-5 flex items-center gap-3 p-3 bg-blue-50 border border-blue-100 rounded-xl text-sm text-blue-700">
            <svg className="w-4 h-4 text-blue-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <div className="min-w-0">
              <span className="font-medium">{linkedEvent.title}</span>
              <span className="text-blue-400 mx-1.5">·</span>
              <span className="text-blue-500 text-xs">
                {new Date(linkedEvent.date + "T00:00:00").toLocaleDateString("pt-BR", { day: "numeric", month: "short" })} · {linkedEvent.startTime} – {linkedEvent.endTime}
              </span>
              <span className="text-blue-400 mx-1.5">·</span>
              <span className="text-xs text-blue-500">{linkedEvent.accountName}</span>
            </div>
          </div>
        )}

        {/* content edit / view */}
        {editingContent ? (
          <div>
            <textarea
              ref={textareaRef}
              value={draft}
              onChange={e => setDraft(e.target.value)}
              className="w-full text-sm font-mono text-gray-700 border border-gray-200 rounded-xl p-4 resize-none focus:outline-none focus:ring-1 focus:ring-red-300 focus:border-red-300 leading-relaxed min-h-80"
              placeholder="Escreva em Markdown..."
              style={{ height: "auto" }}
            />
            <div className="flex items-center justify-between mt-2">
              <p className="text-xs text-gray-400">Markdown suportado: **negrito**, *itálico*, `código`, # títulos, - listas, - [ ] checkboxes</p>
              <div className="flex gap-2">
                <button onClick={() => { setDraft(note.content); setEditingContent(false); }} className="text-xs px-3 py-1.5 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100">Cancelar</button>
                <button onClick={saveContent} className="text-xs px-4 py-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium">Salvar</button>
              </div>
            </div>
          </div>
        ) : (
          <div
            onClick={() => { setDraft(note.content); setEditingContent(true); }}
            className="cursor-text min-h-32 p-3 -mx-3 rounded-xl hover:bg-gray-50 transition-colors group"
          >
            <MarkdownView content={note.content} />
            <p className="text-xs text-gray-300 mt-3 opacity-0 group-hover:opacity-100 transition-opacity">Clique para editar</p>
          </div>
        )}

        {/* images */}
        {note.images.length > 0 && (
          <div className="mt-6 pt-4 border-t border-gray-100">
            <p className="text-xs font-semibold text-gray-500 mb-2 flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Imagens ({note.images.length})
            </p>
            <ImageGrid images={note.images} onDelete={deleteImage} />
          </div>
        )}

        {/* image drop zone (when no images yet and editing) */}
        {note.images.length === 0 && (
          <div
            className="mt-6 pt-4 border-t border-gray-100 border-2 border-dashed border-gray-200 rounded-xl p-6 text-center cursor-pointer hover:border-gray-300 hover:bg-gray-50 transition-colors"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={e => { e.preventDefault(); e.currentTarget.classList.add("border-red-300", "bg-red-50"); }}
            onDragLeave={e => { e.currentTarget.classList.remove("border-red-300", "bg-red-50"); }}
            onDrop={e => {
              e.preventDefault();
              e.currentTarget.classList.remove("border-red-300", "bg-red-50");
              const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith("image/"));
              files.forEach(file => {
                const reader = new FileReader();
                reader.onload = (ev) => {
                  onUpdate(note.id, {
                    images: [...note.images, { id: imgId(), name: file.name, dataUrl: ev.target.result, addedAt: new Date().toISOString() }],
                    updatedAt: new Date().toISOString(),
                  });
                };
                reader.readAsDataURL(file);
              });
            }}
          >
            <svg className="w-8 h-8 text-gray-300 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="text-sm text-gray-400">Clique ou arraste imagens aqui</p>
            <p className="text-xs text-gray-300 mt-0.5">PNG, JPG, GIF, WebP</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── main page ───────────────────────────────────────────────────────────────

// ─── sync status indicator ───────────────────────────────────────────────────

function SyncStatus({ status, lastSync, onSync }) {
  const labels = { idle: null, syncing: "Sincronizando…", synced: "Sincronizado", error: "Erro ao sincronizar" };
  const colors = { idle: "", syncing: "text-blue-500", synced: "text-green-600", error: "text-red-500" };

  return (
    <div className="flex items-center gap-2">
      {status === "syncing" && (
        <svg className="w-3.5 h-3.5 animate-spin text-blue-500" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      )}
      {labels[status] && <span className={`text-xs ${colors[status]}`}>{labels[status]}</span>}
      {lastSync && status !== "syncing" && (
        <span className="text-xs text-gray-400">Google Docs · {new Date(lastSync).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span>
      )}
      <button
        onClick={onSync}
        disabled={status === "syncing"}
        title="Sincronizar com Google Docs"
        className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 disabled:opacity-40 transition-colors"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
      </button>
    </div>
  );
}

// ─── main page ────────────────────────────────────────────────────────────────

export default function NotesPage() {
  const [notes, setNotes] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [search, setSearch] = useState("");
  const [syncStatus, setSyncStatus] = useState("idle"); // idle | syncing | synced | error
  const [lastSync, setLastSync] = useState(null);

  const eventMap = useMemo(() => {
    const m = {};
    calendarEvents.forEach(e => { m[e.id] = e; });
    return m;
  }, []);

  // ── Google Docs sync ──────────────────────────────────────────────────────
  async function syncNotes() {
    setSyncStatus("syncing");
    try {
      const res = await fetch("/api/notes");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { notes: synced } = await res.json();
      if (synced && synced.length > 0) {
        setNotes(prev => {
          // Merge: replace/add synced notes, keep local-only ones
          const syncedIds = new Set(synced.map(n => n.id));
          const localOnly = prev.filter(n => !syncedIds.has(n.id) && n.source !== "google-docs");
          return [...synced, ...localOnly];
        });
        setSelectedId(s => s || synced[0]?.id || null);
        setLastSync(new Date().toISOString());
        setSyncStatus("synced");
      } else {
        setSyncStatus("idle");
      }
    } catch {
      setSyncStatus("error");
      setTimeout(() => setSyncStatus("idle"), 3000);
    }
  }

  useEffect(() => { syncNotes(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // flat filtered list (used for search)
  const filtered = useMemo(() => {
    let list = notes;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(n => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q) || n.accountName?.toLowerCase().includes(q));
    }
    return [...list].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }, [notes, search]);

  // grouped by account (used when not searching)
  const grouped = useMemo(() => {
    const map = {};
    const sorted = [...notes].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    for (const note of sorted) {
      const key = note.accountName || "__geral__";
      if (!map[key]) map[key] = { accountName: note.accountName, accountId: note.accountId, notes: [] };
      map[key].notes.push(note);
    }
    // sort groups: named accounts alphabetically, then __geral__ last
    return Object.values(map).sort((a, b) => {
      if (!a.accountName) return 1;
      if (!b.accountName) return -1;
      return a.accountName.localeCompare(b.accountName);
    });
  }, [notes]);

  const selectedNote = notes.find(n => n.id === selectedId) || null;

  function createNote() {
    const now = new Date().toISOString();
    const note = {
      id: newId(),
      title: "",
      createdAt: now,
      updatedAt: now,
      eventId: null,
      accountId: null,
      accountName: null,
      content: "",
      images: [],
      tags: [],
      source: "local",
    };
    setNotes(prev => [note, ...prev]);
    setSelectedId(note.id);
    setSearch("");
  }

  function updateNote(id, changes) {
    setNotes(prev => prev.map(n => n.id === id ? { ...n, ...changes } : n));
    // Write-back to Google Docs for synced notes when content changes
    if ("content" in changes) {
      const note = notes.find(n => n.id === id);
      if (note?.source === "google-docs") {
        setSyncStatus("syncing");
        fetch(`/api/notes/${encodeURIComponent(id)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: changes.content }),
        })
          .then(r => { if (!r.ok) throw new Error(); setSyncStatus("synced"); setLastSync(new Date().toISOString()); })
          .catch(() => setSyncStatus("error"));
      }
    }
  }

  function deleteNote(id) {
    setNotes(prev => prev.filter(n => n.id !== id));
    setSelectedId(prev => {
      if (prev !== id) return prev;
      const remaining = notes.filter(n => n.id !== id);
      return remaining[0]?.id || null;
    });
  }

  return (
    <div className="flex flex-col h-screen">
      {/* header */}
      <div className="shrink-0 bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold text-gray-900">Notas</h1>
          <span className="text-sm text-gray-400">{notes.length} nota{notes.length !== 1 ? "s" : ""}</span>
          <SyncStatus status={syncStatus} lastSync={lastSync} onSync={syncNotes} />
        </div>
        <button
          onClick={createNote}
          className="flex items-center gap-1.5 text-sm bg-red-600 text-white px-3 py-1.5 rounded-lg hover:bg-red-700 font-medium transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Nova nota
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* sidebar */}
        <aside className="w-72 shrink-0 border-r border-gray-200 bg-white flex flex-col overflow-hidden">
          {/* search */}
          <div className="shrink-0 px-3 py-3 border-b border-gray-100">
            <div className="relative">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Buscar notas..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-red-300 focus:border-red-300 bg-gray-50"
              />
            </div>
          </div>

          {/* list — flat when searching, grouped by account otherwise */}
          <div className="flex-1 overflow-y-auto px-2 py-2">
            {search.trim() ? (
              filtered.length === 0 ? (
                <div className="text-center py-10 text-gray-400">
                  <p className="text-sm">Nenhuma nota encontrada</p>
                </div>
              ) : (
                <div className="space-y-0.5">
                  {filtered.map(note => (
                    <NoteListItem
                      key={note.id}
                      note={note}
                      selected={selectedId === note.id}
                      onClick={() => setSelectedId(note.id)}
                      eventMap={eventMap}
                    />
                  ))}
                </div>
              )
            ) : (
              <div className="space-y-1">
                {grouped.map(group => (
                  <AccountGroup
                    key={group.accountName || "__geral__"}
                    accountName={group.accountName || "Geral"}
                    notes={group.notes}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                    eventMap={eventMap}
                    defaultOpen={true}
                  />
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* main */}
        <main className="flex-1 overflow-hidden bg-white">
          {selectedNote ? (
            <NoteEditor
              key={selectedNote.id}
              note={selectedNote}
              onUpdate={updateNote}
              onDelete={deleteNote}
              eventMap={eventMap}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center px-8 text-gray-400">
              <svg className="w-12 h-12 mb-3 text-gray-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="text-sm font-medium text-gray-500">Nenhuma nota selecionada</p>
              <p className="text-xs mt-1">Selecione uma nota ou crie uma nova</p>
              <button onClick={createNote} className="mt-4 text-sm text-red-600 hover:underline">+ Nova nota</button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
