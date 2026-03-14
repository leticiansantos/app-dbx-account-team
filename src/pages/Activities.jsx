import { useState, useMemo, useRef, useEffect } from "react";
import { activities as initialActivities } from "../data/activities";
import { accounts } from "../data/data";
import { accountGroups } from "../data/accountGroups";

const TODAY = new Date("2026-03-14");
const IN_7_DAYS = new Date("2026-03-21");

const priorityOrder = { Alta: 0, Média: 1, Baixa: 2 };
const statusOrder = { Aberta: 0, "Em progresso": 1, Concluída: 2 };

const priorityDot = {
  Alta: { color: "bg-red-500", label: "Alta" },
  Média: { color: "bg-amber-400", label: "Média" },
  Baixa: { color: "bg-gray-300", label: "Baixa" },
};

const statusStyles = {
  Aberta: "bg-gray-100 text-gray-600",
  "Em progresso": "bg-blue-50 text-blue-700",
  Concluída: "bg-green-50 text-green-700",
};

function isOverdue(date) {
  return date && new Date(date) < TODAY;
}

function isDueSoon(date) {
  return date && new Date(date) >= TODAY && new Date(date) <= IN_7_DAYS;
}

function fmt(dateStr) {
  if (!dateStr) return "—";
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

function SortIcon({ col, sortCol, sortDir }) {
  const active = sortCol === col;
  return (
    <span className="inline-flex flex-col ml-1 gap-[1px]">
      <svg className={`w-2 h-2 ${active && sortDir === "asc" ? "text-gray-700" : "text-gray-300"}`} viewBox="0 0 8 5" fill="currentColor">
        <path d="M4 0L8 5H0z" />
      </svg>
      <svg className={`w-2 h-2 ${active && sortDir === "desc" ? "text-gray-700" : "text-gray-300"}`} viewBox="0 0 8 5" fill="currentColor">
        <path d="M4 5L0 0h8z" />
      </svg>
    </span>
  );
}

function useOutsideClick(ref, callback) {
  useEffect(() => {
    function handler(e) {
      if (ref.current && !ref.current.contains(e.target)) callback();
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [ref, callback]);
}

function InlineOwner({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useOutsideClick(ref, () => setOpen(false));

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[10px] font-bold cursor-pointer
          ${value === "Leticia" ? "bg-purple-100 text-purple-700" : "bg-sky-100 text-sky-700"}`}
        title={value}
      >
        {value === "Leticia" ? "L" : "G"}
      </button>
      {open && (
        <div className="absolute left-0 top-8 z-30 bg-white rounded-lg shadow-lg border border-gray-100 py-1 min-w-[120px]">
          {["Leticia", "Grego"].map((opt) => (
            <button
              key={opt}
              onClick={() => { onChange(opt); setOpen(false); }}
              className={`w-full text-left text-xs px-3 py-1.5 hover:bg-gray-50 flex items-center gap-2
                ${value === opt ? "font-medium text-gray-900" : "text-gray-600"}`}
            >
              <span className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[9px] font-bold
                ${opt === "Leticia" ? "bg-purple-100 text-purple-700" : "bg-sky-100 text-sky-700"}`}>
                {opt === "Leticia" ? "L" : "G"}
              </span>
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function InlineStatus({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useOutsideClick(ref, () => setOpen(false));

  return (
    <div className="relative inline-block" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer ${statusStyles[value]}`}
      >
        {value}
      </button>
      {open && (
        <div className="absolute right-0 top-7 z-30 bg-white rounded-lg shadow-lg border border-gray-100 py-1 min-w-[130px]">
          {["Aberta", "Em progresso", "Concluída"].map((opt) => (
            <button
              key={opt}
              onClick={() => { onChange(opt); setOpen(false); }}
              className={`w-full text-left text-xs px-3 py-1.5 hover:bg-gray-50
                ${value === opt ? "font-medium text-gray-900" : "text-gray-600"}`}
            >
              <span className={`inline-flex px-1.5 py-0.5 rounded text-[11px] font-medium ${statusStyles[opt]}`}>
                {opt}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function InlineDate({ value, onChange, done }) {
  const [editing, setEditing] = useState(false);
  const ref = useRef(null);
  useOutsideClick(ref, () => setEditing(false));

  const overdue = !done && isOverdue(value);
  const soon = !done && !overdue && isDueSoon(value);

  if (editing) {
    return (
      <div ref={ref}>
        <input
          type="date"
          defaultValue={value || ""}
          autoFocus
          className="text-xs border border-gray-200 rounded px-1 py-0.5 text-gray-700 focus:outline-none focus:ring-1 focus:ring-gray-300"
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => setEditing(false)}
        />
      </div>
    );
  }

  return (
    <button
      onClick={() => setEditing(true)}
      className={`text-xs whitespace-nowrap hover:underline cursor-pointer text-left
        ${overdue ? "text-red-600 font-medium" : soon ? "text-amber-600 font-medium" : "text-gray-600"}`}
    >
      {overdue ? "⚠ " : soon ? "⏰ " : ""}{fmt(value)}
    </button>
  );
}

function InlineGroup({ value, accountName, onChange }) {
  const [open, setOpen] = useState(false);
  const [newGroup, setNewGroup] = useState("");
  const ref = useRef(null);
  useOutsideClick(ref, () => { setOpen(false); setNewGroup(""); });

  const suggestions = (accountGroups[accountName] || []).filter((g) => g !== value);

  function select(g) { onChange(g); setOpen(false); setNewGroup(""); }
  function addNew() {
    const v = newGroup.trim();
    if (v) { onChange(v); setOpen(false); setNewGroup(""); }
  }

  return (
    <div className="relative" ref={ref}>
      {value ? (
        <button
          onClick={() => setOpen((v) => !v)}
          className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-500 hover:bg-gray-200 cursor-pointer"
        >
          {value}
        </button>
      ) : (
        <button
          onClick={() => setOpen((v) => !v)}
          className="text-[10px] text-gray-300 hover:text-gray-500 cursor-pointer"
          title="Adicionar grupo"
        >
          + grupo
        </button>
      )}

      {open && (
        <div className="absolute left-0 top-7 z-30 bg-white rounded-lg shadow-lg border border-gray-100 py-1.5 min-w-[160px]">
          {value && (
            <button
              onClick={() => select("")}
              className="w-full text-left text-xs px-3 py-1.5 text-gray-400 hover:bg-gray-50 italic"
            >
              — remover grupo —
            </button>
          )}
          {suggestions.map((g) => (
            <button
              key={g}
              onClick={() => select(g)}
              className="w-full text-left text-xs px-3 py-1.5 text-gray-600 hover:bg-gray-50"
            >
              {g}
            </button>
          ))}
          <div className="border-t border-gray-100 mt-1 pt-1 px-2 flex gap-1">
            <input
              autoFocus
              value={newGroup}
              onChange={(e) => setNewGroup(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addNew()}
              placeholder="Novo grupo..."
              className="text-xs flex-1 border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-gray-300 text-gray-700"
            />
            <button
              onClick={addNew}
              className="text-xs px-2 py-1 bg-gray-900 text-white rounded hover:bg-gray-700"
            >
              +
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const EMPTY_FORM = { accountName: "", description: "", owner: "Leticia", dueDate: "", priority: "Alta", group: "" };

export default function Activities() {
  const [acts, setActs] = useState(initialActivities);
  const [ownerFilter, setOwnerFilter] = useState("Todos");
  const [statusFilter, setStatusFilter] = useState("Todas");
  const [priorityFilter, setPriorityFilter] = useState("Todas");
  const [showDone, setShowDone] = useState(false);
  const [sort, setSort] = useState({ col: null, dir: "asc" });
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");

  const accountNames = useMemo(() => [...new Set(acts.map((a) => a.accountName))].sort(), [acts]);
  const formGroups = accountGroups[form.accountName] || [];

  function handleSort(col) {
    setSort((prev) =>
      prev.col === col ? { col, dir: prev.dir === "asc" ? "desc" : "asc" } : { col, dir: "asc" }
    );
  }

  function updateAct(id, field, value) {
    setActs((prev) => prev.map((a) => (a.id === id ? { ...a, [field]: value } : a)));
  }

  function handleAddTask(e) {
    e.preventDefault();
    if (!form.accountName.trim() || !form.description.trim()) {
      setFormError("Conta e Atividade são obrigatórios.");
      return;
    }
    const newId = `act-${Date.now()}`;
    setActs((prev) => [
      ...prev,
      { id: newId, accountId: "", ...form, status: "Aberta" },
    ]);
    setForm(EMPTY_FORM);
    setFormError("");
  }

  const filtered = useMemo(() => {
    let result = acts;
    if (ownerFilter !== "Todos") result = result.filter((a) => a.owner === ownerFilter);
    if (statusFilter !== "Todas") result = result.filter((a) => a.status === statusFilter);
    if (priorityFilter !== "Todas") result = result.filter((a) => a.priority === priorityFilter);
    if (!showDone) result = result.filter((a) => a.status !== "Concluída");

    return [...result].sort((a, b) => {
      if (sort.col) {
        let vA, vB;
        if (sort.col === "account") { vA = a.accountName; vB = b.accountName; }
        else if (sort.col === "description") { vA = a.description; vB = b.description; }
        else if (sort.col === "owner") { vA = a.owner; vB = b.owner; }
        else if (sort.col === "dueDate") { vA = a.dueDate || ""; vB = b.dueDate || ""; }
        else if (sort.col === "priority") { vA = priorityOrder[a.priority] ?? 99; vB = priorityOrder[b.priority] ?? 99; return sort.dir === "asc" ? vA - vB : vB - vA; }
        else if (sort.col === "status") { vA = statusOrder[a.status] ?? 99; vB = statusOrder[b.status] ?? 99; return sort.dir === "asc" ? vA - vB : vB - vA; }
        const cmp = (vA || "").localeCompare(vB || "");
        return sort.dir === "asc" ? cmp : -cmp;
      }
      // default sort
      const sA = statusOrder[a.status] ?? 99;
      const sB = statusOrder[b.status] ?? 99;
      if (sA !== sB) return sA - sB;
      const pA = priorityOrder[a.priority] ?? 99;
      const pB = priorityOrder[b.priority] ?? 99;
      if (pA !== pB) return pA - pB;
      return (a.dueDate || "").localeCompare(b.dueDate || "");
    });
  }, [acts, ownerFilter, statusFilter, priorityFilter, showDone, sort]);

  function ThSort({ col, children, className = "" }) {
    return (
      <th
        className={`text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider cursor-pointer select-none hover:text-gray-700 ${className}`}
        onClick={() => handleSort(col)}
      >
        <span className="inline-flex items-center gap-1">
          {children}<SortIcon col={col} sortCol={sort.col} sortDir={sort.dir} />
        </span>
      </th>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold text-gray-900">Atividades Pendentes</h1>
            <p className="text-xs text-gray-500">Leticia Santos · Alexandre Stratikopoulos (Grego)</p>
          </div>
          <span className="text-xs text-gray-400">{new Date().toLocaleDateString("pt-BR")}</span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-6">

        {/* New Task Form */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 mb-5">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Nova Atividade</p>
          <form onSubmit={handleAddTask} className="flex flex-wrap gap-2 items-end">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-gray-400 uppercase tracking-wider">Conta</label>
              <select
                value={form.accountName}
                onChange={(e) => setForm((f) => ({ ...f, accountName: e.target.value, group: "" }))}
                className="text-xs border border-gray-200 rounded-lg px-3 py-2 w-48 focus:outline-none focus:ring-1 focus:ring-gray-300 text-gray-700 bg-white"
              >
                <option value="">— selecione —</option>
                {accountNames.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>

            <div className="flex flex-col gap-1 flex-1 min-w-48">
              <label className="text-[10px] text-gray-400 uppercase tracking-wider">Atividade</label>
              <input
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Descrição da atividade"
                className="text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-gray-300 text-gray-700"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-gray-400 uppercase tracking-wider">Responsável</label>
              <select
                value={form.owner}
                onChange={(e) => setForm((f) => ({ ...f, owner: e.target.value }))}
                className="text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-gray-300 text-gray-700 bg-white"
              >
                <option>Leticia</option>
                <option>Grego</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-gray-400 uppercase tracking-wider">Data Limite</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                className="text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-gray-300 text-gray-700"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-gray-400 uppercase tracking-wider">Prioridade</label>
              <select
                value={form.priority}
                onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                className="text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-gray-300 text-gray-700 bg-white"
              >
                <option>Alta</option>
                <option>Média</option>
                <option>Baixa</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-gray-400 uppercase tracking-wider">Grupo <span className="normal-case text-gray-300">(opcional)</span></label>
              <input
                list="group-suggestions"
                value={form.group}
                onChange={(e) => setForm((f) => ({ ...f, group: e.target.value }))}
                placeholder="Grupo stakeholder..."
                className="text-xs border border-gray-200 rounded-lg px-3 py-2 w-40 focus:outline-none focus:ring-1 focus:ring-gray-300 text-gray-700"
              />
              <datalist id="group-suggestions">
                {formGroups.map((g) => <option key={g} value={g} />)}
              </datalist>
            </div>

            <button
              type="submit"
              className="text-xs px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium"
            >
              + Adicionar
            </button>
          </form>
          {formError && <p className="text-xs text-red-500 mt-2">{formError}</p>}
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 mb-5 flex-wrap">
          {/* Owner */}
          <div className="flex gap-1 bg-white border border-gray-200 rounded-lg p-1">
            {["Todos", "Leticia", "Grego"].map((o) => (
              <button
                key={o}
                onClick={() => setOwnerFilter(o)}
                className={`text-xs px-3 py-1 rounded-md transition-colors font-medium
                  ${ownerFilter === o ? "bg-gray-900 text-white" : "text-gray-500 hover:text-gray-800"}`}
              >
                {o}
              </button>
            ))}
          </div>

          {/* Priority */}
          <div className="flex gap-1 bg-white border border-gray-200 rounded-lg p-1">
            {["Todas", "Alta", "Média", "Baixa"].map((p) => (
              <button
                key={p}
                onClick={() => setPriorityFilter(p)}
                className={`text-xs px-3 py-1 rounded-md transition-colors font-medium
                  ${priorityFilter === p ? "bg-gray-900 text-white" : "text-gray-500 hover:text-gray-800"}`}
              >
                {p}
              </button>
            ))}
          </div>

          {/* Status */}
          <div className="flex gap-1 bg-white border border-gray-200 rounded-lg p-1">
            {["Todas", "Aberta", "Em progresso"].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`text-xs px-3 py-1 rounded-md transition-colors font-medium
                  ${statusFilter === s ? "bg-gray-900 text-white" : "text-gray-500 hover:text-gray-800"}`}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Toggle concluídas */}
          <button
            onClick={() => setShowDone((v) => !v)}
            className={`ml-auto text-xs px-3 py-2 rounded-lg border transition-colors font-medium
              ${showDone ? "bg-green-50 border-green-200 text-green-700" : "bg-white border-gray-200 text-gray-500 hover:text-gray-800"}`}
          >
            {showDone ? "Ocultar concluídas" : "Ver concluídas"}
          </button>

          <span className="text-xs text-gray-400">
            {filtered.length} atividade{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full text-sm border-collapse">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <ThSort col="account" className="w-40">Conta</ThSort>
                <ThSort col="description">Atividade</ThSort>
                <ThSort col="owner" className="w-10 text-center"></ThSort>
                <ThSort col="dueDate" className="w-28">Limite</ThSort>
                <ThSort col="priority" className="w-10 text-center"></ThSort>
                <ThSort col="status" className="w-32 text-center">Status</ThSort>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((act) => {
                const done = act.status === "Concluída";

                return (
                  <tr key={act.id} className={`transition-colors hover:bg-gray-50/60 ${done ? "opacity-50" : ""}`}>
                    <td className="px-4 py-3 text-xs max-w-[10rem]">
                      <span className="font-medium text-gray-600 truncate block" title={act.accountName}>{act.accountName}</span>
                      <div className="mt-0.5">
                        <InlineGroup
                          value={act.group}
                          accountName={act.accountName}
                          onChange={(v) => updateAct(act.id, "group", v)}
                        />
                      </div>
                    </td>
                    <td className={`px-4 py-3 text-xs text-gray-700 ${done ? "line-through text-gray-400" : ""}`}>
                      {act.description}
                    </td>
                    <td className="px-2 py-3 text-center">
                      <InlineOwner value={act.owner} onChange={(v) => updateAct(act.id, "owner", v)} />
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <InlineDate
                        value={act.dueDate}
                        done={done}
                        onChange={(v) => updateAct(act.id, "dueDate", v)}
                      />
                    </td>
                    <td className="px-2 py-3 text-center">
                      <span
                        className={`inline-block w-2.5 h-2.5 rounded-full ${priorityDot[act.priority]?.color}`}
                        title={priorityDot[act.priority]?.label}
                      />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <InlineStatus value={act.status} onChange={(v) => updateAct(act.id, "status", v)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              <p>Nenhuma atividade encontrada com os filtros selecionados</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
