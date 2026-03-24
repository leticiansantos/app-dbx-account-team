import { useState, useEffect, useCallback, useMemo } from "react";

const STAGE_BADGE = {
  U1: "bg-gray-100 text-gray-600 border-gray-200",
  U2: "bg-blue-100 text-blue-700 border-blue-200",
  U3: "bg-purple-100 text-purple-700 border-purple-200",
  U4: "bg-orange-100 text-orange-700 border-orange-200",
  U5: "bg-green-100 text-green-700 border-green-200",
};

function HealthDot({ health }) {
  const colors = { Green: "bg-green-500", Yellow: "bg-yellow-400", Red: "bg-red-500" };
  return <span className={`w-2 h-2 rounded-full shrink-0 ${colors[health] || "bg-gray-200"}`} />;
}

// Accounts grouped under a single "parent" for the notes view.
// UCOs from all accounts in the group are shown together.
const ACCOUNT_GROUPS = {
  "Motiva": ["CCR Engelog"],
};

const JOB_URL_BASE = "https://fevm-leticia-santos-classic-stable.cloud.databricks.com";
const POLL_INTERVAL_MS = 8000;

function JobStatusBadge({ run }) {
  if (!run) return null;
  const { state, result } = run;
  if (state === "RUNNING" || state === "PENDING") {
    return (
      <span className="flex items-center gap-1.5 text-xs text-blue-600 bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-full">
        <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
        {state === "PENDING" ? "Aguardando cluster..." : "Processando notas..."}
        {run.url && <a href={run.url} target="_blank" rel="noreferrer" className="ml-1 underline hover:text-blue-800">ver job ↗</a>}
      </span>
    );
  }
  if (state === "TERMINATED") {
    if (result === "SUCCESS") {
      return (
        <span className="flex items-center gap-1.5 text-xs text-green-700 bg-green-50 border border-green-100 px-2.5 py-1 rounded-full">
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          Concluído
          {run.url && <a href={run.url} target="_blank" rel="noreferrer" className="ml-1 underline hover:text-green-900">ver job ↗</a>}
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1.5 text-xs text-red-600 bg-red-50 border border-red-100 px-2.5 py-1 rounded-full">
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
        Falhou ({result || "UNKNOWN"})
        {run.url && <a href={run.url} target="_blank" rel="noreferrer" className="ml-1 underline hover:text-red-800">ver job ↗</a>}
      </span>
    );
  }
  return null;
}

function NoteCard({ note, onAddTask }) {
  const date = note.updatedAt
    ? new Date(note.updatedAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })
    : null;

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <h3 className="text-sm font-semibold text-gray-900">{note.tabName}</h3>
        {date && <span className="text-[10px] text-gray-400 shrink-0">{date}</span>}
      </div>

      {note.summary ? (
        <p className="text-xs text-gray-600 leading-relaxed">{note.summary}</p>
      ) : (
        <p className="text-xs text-gray-300 italic">Sem resumo disponível</p>
      )}

      {note.actionItems?.length > 0 && (
        <div className="mt-4">
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Próximos Passos</p>
          <ul className="space-y-1.5">
            {note.actionItems.map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-gray-600 group">
                <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0 mt-1.5" />
                <span className="flex-1">{item}</span>
                <button
                  onClick={() => onAddTask(item, note.id)}
                  title="Criar task"
                  className="opacity-0 group-hover:opacity-100 shrink-0 text-[10px] text-gray-400 hover:text-red-600 border border-gray-200 hover:border-red-300 px-1.5 py-0.5 rounded transition-all"
                >
                  + task
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function Territory() {
  const [accounts, setAccounts] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [sidebarSearch, setSidebarSearch] = useState("");

  const [tasks, setTasks] = useState([]);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editingTitle, setEditingTitle] = useState("");

  const [jobRun, setJobRun] = useState(null);
  const [triggering, setTriggering] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/data/accounts").then(r => r.json()),
      fetch("/api/data/notes").then(r => r.json()),
    ]).then(([accData, notesData]) => {
      setAccounts(accData.accounts || []);
      setNotes(notesData.notes || []);
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Fetch tasks when account changes
  useEffect(() => {
    if (!selectedAccount) { setTasks([]); return; }
    fetch(`/api/tasks?accountName=${encodeURIComponent(selectedAccount.name)}`)
      .then(r => r.json())
      .then(d => setTasks(d.tasks || []))
      .catch(console.error);
  }, [selectedAccount]);

  async function addTask(title, sourceNoteId = null) {
    if (!title.trim() || !selectedAccount) return;
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountName: selectedAccount.name, title: title.trim(), sourceNoteId }),
    });
    const data = await res.json();
    if (data.ok) {
      setTasks(prev => [...prev, {
        id: data.id, accountName: selectedAccount.name,
        title: title.trim(), done: false, sourceNoteId, createdAt: new Date().toISOString(), completedAt: null,
      }]);
    }
  }

  async function toggleTask(task) {
    const done = !task.done;
    await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done }),
    });
    const today = new Date(); today.setHours(0, 0, 0, 0);
    setTasks(prev => prev
      .map(t => t.id === task.id ? { ...t, done, completedAt: done ? new Date().toISOString() : null } : t)
      .filter(t => !t.done || (t.completedAt && new Date(t.completedAt) >= today))
    );
  }

  async function deleteTask(id) {
    await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    setTasks(prev => prev.filter(t => t.id !== id));
  }

  async function saveTaskTitle(id) {
    if (!editingTitle.trim()) return;
    await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: editingTitle.trim() }),
    });
    setTasks(prev => prev.map(t => t.id === id ? { ...t, title: editingTitle.trim() } : t));
    setEditingTaskId(null);
  }

  const fetchJobStatus = useCallback(() => {
    fetch("/api/jobs/process-notes")
      .then(r => r.json())
      .then(({ run }) => setJobRun(run || null))
      .catch(console.error);
  }, []);

  useEffect(() => { fetchJobStatus(); }, [fetchJobStatus]);

  useEffect(() => {
    const isActive = jobRun?.state === "RUNNING" || jobRun?.state === "PENDING";
    if (!isActive) return;
    const timer = setInterval(fetchJobStatus, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [jobRun?.state, fetchJobStatus]);

  async function triggerJob() {
    setTriggering(true);
    try {
      const res = await fetch("/api/jobs/process-notes", { method: "POST" });
      const data = await res.json();
      if (data.ok) setTimeout(fetchJobStatus, 1000);
    } catch (err) {
      console.error("Failed to trigger job:", err);
    } finally {
      setTriggering(false);
    }
  }

  const isJobActive = jobRun?.state === "RUNNING" || jobRun?.state === "PENDING";

  // Only accounts that have at least one note (exact match via accountNames array)
  const accountsWithNotes = useMemo(() =>
    accounts.filter(a => notes.some(n => n.accountNames.includes(a.name))),
    [accounts, notes]
  );

  const filteredAccounts = useMemo(() =>
    accountsWithNotes.filter(a =>
      a.name.toLowerCase().includes(sidebarSearch.toLowerCase())
    ), [accountsWithNotes, sidebarSearch]);

  // All UCOs for the selected account + grouped accounts
  const groupedUcos = useMemo(() => {
    if (!selectedAccount) return [];
    const relatedNames = [selectedAccount.name, ...(ACCOUNT_GROUPS[selectedAccount.name] || [])];
    return accounts
      .filter(a => relatedNames.includes(a.name))
      .flatMap(a => (a.ucos || []).map(u => ({ ...u, accountName: a.name })));
  }, [selectedAccount, accounts]);

  // Parse a leading date from tab names like "Feb 11, 2026 | ..."
  function parseTitleDate(tabName) {
    const m = tabName.match(/^([A-Za-z]{3}\.?\s+\d{1,2},?\s+\d{4})/);
    if (!m) return null;
    const d = new Date(m[1].replace(',', ''));
    return isNaN(d.getTime()) ? null : d;
  }

  // Get notes for selected account, sorted: dated desc, then undated alphabetically
  const selectedNotes = useMemo(() => {
    if (!selectedAccount) return [];
    const filtered = notes.filter(n => n.accountNames.includes(selectedAccount.name));
    const dated = filtered.filter(n => parseTitleDate(n.tabName));
    const undated = filtered.filter(n => !parseTitleDate(n.tabName));
    dated.sort((a, b) => parseTitleDate(b.tabName) - parseTitleDate(a.tabName));
    undated.sort((a, b) => a.tabName.localeCompare(b.tabName));
    return [...dated, ...undated];
  }, [selectedAccount, notes]);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold text-gray-900">Manual Meeting Notes</h1>
            <p className="text-xs text-gray-500">Leticia Santos · Alexandre Stratikopoulos (Grego)</p>
          </div>
          <div className="flex items-center gap-3">
            {/* Job trigger */}
            <JobStatusBadge run={jobRun} />
            <button
              onClick={triggerJob}
              disabled={triggering || isJobActive}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium transition-colors
                ${isJobActive || triggering
                  ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                  : "bg-red-600 text-white hover:bg-red-700"
                }`}
            >
              {triggering ? (
                <>
                  <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Iniciando...
                </>
              ) : (
                <>
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Processar notas
                </>
              )}
            </button>
            {loading && (
              <svg className="w-4 h-4 animate-spin text-gray-400" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
            )}
          </div>
        </div>
        {/* Drive folder banner */}
        <a
          href="https://drive.google.com/drive/folders/1qKEvZp_84ZmBIjUQeeVt-7y5brn0z3Uw"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-3 bg-blue-50 border-t border-blue-100 px-6 py-2 hover:bg-blue-100 transition-colors group"
        >
          <svg className="w-4 h-4 text-blue-500 shrink-0" fill="currentColor" viewBox="0 0 24 24">
            <path d="M6.5 20q-2.275 0-3.888-1.575T1 14.575q0-1.95 1.175-3.475T5.25 9.15q.375-2.25 2.125-3.7T11.5 4q2.725 0 4.613 1.887T18 10.5v.5q1.975-.025 3.238 1.225T22.5 15.5q0 1.875-1.313 3.187T18 20H6.5Z"/>
          </svg>
          <span className="text-xs font-medium text-blue-700 group-hover:text-blue-900">Adicione suas notas aqui</span>
          <svg className="w-3 h-3 text-blue-400 ml-1 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </a>
      </header>

      {/* Body: sidebar + content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Account sidebar */}
        <aside className="w-64 bg-white border-r border-gray-100 flex flex-col shrink-0 sticky top-[57px] h-[calc(100vh-57px)]">
          <div className="p-3 border-b border-gray-100">
            <div className="relative">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                value={sidebarSearch}
                onChange={e => setSidebarSearch(e.target.value)}
                placeholder="Buscar cliente..."
                className="w-full pl-7 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-1 focus:ring-gray-300 text-gray-700"
              />
            </div>
          </div>
          <nav className="flex-1 overflow-y-auto py-1">
            {loading ? (
              <p className="text-xs text-gray-400 text-center py-8">Carregando...</p>
            ) : filteredAccounts.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-8">Nenhum cliente</p>
            ) : (
              filteredAccounts.map(account => {
                const noteCount = notes.filter(n => n.accountNames.includes(account.name)).length;
                const isActive = selectedAccount?.id === account.id;
                return (
                  <button
                    key={account.id}
                    onClick={() => setSelectedAccount(account)}
                    className={`w-full text-left px-4 py-2.5 flex items-center gap-3 transition-colors
                      ${isActive
                        ? "bg-red-50 border-r-2 border-red-500"
                        : "hover:bg-gray-50 border-r-2 border-transparent"
                      }`}
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-[10px] font-bold
                      ${isActive ? "bg-red-100 text-red-600" : "bg-gray-100 text-gray-500"}`}>
                      {account.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-medium truncate ${isActive ? "text-red-700" : "text-gray-700"}`}>
                        {account.name}
                      </p>
                      <p className="text-[10px] text-gray-400">
                        {noteCount} nota{noteCount !== 1 ? "s" : ""}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </nav>
        </aside>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto p-6">
          {!selectedAccount ? (
            <div className="flex flex-col items-center justify-center h-full text-center text-gray-400">
              <svg className="w-10 h-10 mb-3 text-gray-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="text-sm">Selecione uma conta para ver as notas</p>
            </div>
          ) : (
            <>
              <div className="mb-5">
                <h2 className="text-lg font-bold text-gray-900">{selectedAccount.name}</h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  {groupedUcos.length} UCO{groupedUcos.length !== 1 ? "s" : ""}
                  {selectedAccount.consumption30d?.dollars > 0 && (
                    <> · ${(selectedAccount.consumption30d.dollars / 1000).toFixed(0)}K / 30d</>
                  )}
                </p>
              </div>

              {/* Tasks tile */}
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 mb-5">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Tasks</p>
                  <span className="text-[10px] text-gray-300">{tasks.filter(t => !t.done).length} abertas</span>
                </div>

                {tasks.length === 0 && (
                  <p className="text-xs text-gray-300 italic mb-3">Nenhuma task</p>
                )}

                <ul className="space-y-1 mb-3">
                  {tasks.map(task => (
                    <li key={task.id} className={`flex items-center gap-2 group ${task.done ? "opacity-50" : ""}`}>
                      <input
                        type="checkbox"
                        checked={task.done}
                        onChange={() => toggleTask(task)}
                        className="w-3.5 h-3.5 rounded accent-red-600 shrink-0 cursor-pointer"
                      />
                      {editingTaskId === task.id ? (
                        <input
                          autoFocus
                          value={editingTitle}
                          onChange={e => setEditingTitle(e.target.value)}
                          onBlur={() => saveTaskTitle(task.id)}
                          onKeyDown={e => { if (e.key === "Enter") saveTaskTitle(task.id); if (e.key === "Escape") setEditingTaskId(null); }}
                          className="flex-1 text-xs border-b border-red-300 focus:outline-none px-0.5 bg-transparent"
                        />
                      ) : (
                        <span
                          onClick={() => { setEditingTaskId(task.id); setEditingTitle(task.title); }}
                          className={`flex-1 text-xs cursor-pointer hover:text-red-600 ${task.done ? "line-through text-gray-400" : "text-gray-700"}`}
                        >
                          {task.title}
                        </span>
                      )}
                      <button
                        onClick={() => deleteTask(task.id)}
                        className="opacity-0 group-hover:opacity-100 shrink-0 text-gray-300 hover:text-red-500 transition-all"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </li>
                  ))}
                </ul>

                {/* New task input */}
                <form
                  onSubmit={e => { e.preventDefault(); addTask(newTaskTitle); setNewTaskTitle(""); }}
                  className="flex items-center gap-2"
                >
                  <input
                    value={newTaskTitle}
                    onChange={e => setNewTaskTitle(e.target.value)}
                    placeholder="Nova task..."
                    className="flex-1 text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-red-300 bg-gray-50"
                  />
                  <button
                    type="submit"
                    disabled={!newTaskTitle.trim()}
                    className="text-xs px-2.5 py-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
                  >
                    + Adicionar
                  </button>
                </form>
              </div>

              {groupedUcos.length > 0 && (
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 mb-5">
                  <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-3">UCOs Ativos</p>
                  <div className="divide-y divide-gray-50">
                    {groupedUcos.map(u => (
                      <div key={u.id} className="flex items-center gap-2 py-1.5">
                        <HealthDot health={u.health} />
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border shrink-0 ${STAGE_BADGE[u.stage] || "bg-gray-100 text-gray-600 border-gray-200"}`}>
                          {u.stage}
                        </span>
                        <a
                          href={`https://databricks.lightning.force.com/lightning/r/UseCase__c/${u.id}/view`}
                          target="_blank" rel="noreferrer"
                          className="text-xs text-gray-700 hover:text-blue-600 hover:underline truncate"
                        >
                          {u.name}
                        </a>
                        {u.accountName !== selectedAccount.name && (
                          <span className="text-[10px] text-gray-400 shrink-0 ml-auto">{u.accountName}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedNotes.length === 0 ? (
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
                  <p className="text-sm text-gray-400">Nenhuma nota encontrada para esta conta</p>
                  <p className="text-xs text-gray-300 mt-1">Processe as notas de reunião para gerar resumos</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {selectedNotes.map(note => (
                    <NoteCard key={note.id} note={note} onAddTask={(title, srcId) => addTask(title, srcId)} />
                  ))}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
