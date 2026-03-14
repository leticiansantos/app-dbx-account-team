import { useState, useRef, useEffect } from "react";
import { accounts } from "../data/data";
import { accountGroups } from "../data/accountGroups";
import { accountProfiles as initialProfiles } from "../data/accountProfiles";

// ─── Inline Markdown Renderer ────────────────────────────────────────────────

function renderInline(text) {
  const parts = text.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*|`[^`\n]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**"))
      return <strong key={i} className="font-semibold text-gray-900">{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.endsWith("*"))
      return <em key={i}>{part.slice(1, -1)}</em>;
    if (part.startsWith("`") && part.endsWith("`"))
      return <code key={i} className="bg-gray-100 px-1 rounded text-[11px] font-mono text-gray-700">{part.slice(1, -1)}</code>;
    return part;
  });
}

function MarkdownView({ content }) {
  if (!content?.trim())
    return <p className="text-xs text-gray-400 italic">Sem conteúdo. Clique em editar para adicionar.</p>;

  const lines = content.split("\n");
  const elements = [];
  let listItems = [];

  function flushList() {
    if (listItems.length) {
      elements.push(
        <ul key={`ul-${elements.length}`} className="list-disc list-inside my-2 space-y-0.5">
          {listItems}
        </ul>
      );
      listItems = [];
    }
  }

  lines.forEach((line, i) => {
    if (line.startsWith("# ")) {
      flushList();
      elements.push(<h1 key={i} className="text-base font-bold text-gray-900 mt-5 mb-2 first:mt-0">{renderInline(line.slice(2))}</h1>);
    } else if (line.startsWith("## ")) {
      flushList();
      elements.push(<h2 key={i} className="text-sm font-bold text-gray-800 mt-4 mb-1.5">{renderInline(line.slice(3))}</h2>);
    } else if (line.startsWith("### ")) {
      flushList();
      elements.push(<h3 key={i} className="text-xs font-semibold text-gray-600 uppercase tracking-wide mt-3 mb-1">{renderInline(line.slice(4))}</h3>);
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      listItems.push(<li key={i} className="text-xs text-gray-600 ml-2">{renderInline(line.slice(2))}</li>);
    } else if (line.startsWith("- [x] ") || line.startsWith("- [ ] ")) {
      const done = line.startsWith("- [x]");
      listItems.push(<li key={i} className="text-xs text-gray-600 ml-2 flex items-center gap-1.5">
        <span className={`w-3 h-3 rounded border flex items-center justify-center shrink-0 ${done ? "bg-green-500 border-green-500" : "border-gray-300"}`}>
          {done && <svg viewBox="0 0 10 8" fill="white" className="w-2 h-2"><path d="M1 4l3 3 5-6"/></svg>}
        </span>
        <span className={done ? "line-through text-gray-400" : ""}>{renderInline(line.slice(6))}</span>
      </li>);
    } else if (line.startsWith("> ")) {
      flushList();
      elements.push(<blockquote key={i} className="border-l-2 border-gray-300 pl-3 text-xs text-gray-500 italic my-1.5">{renderInline(line.slice(2))}</blockquote>);
    } else if (line.startsWith("~~") && line.endsWith("~~")) {
      flushList();
      elements.push(<p key={i} className="text-xs text-gray-400 line-through my-0.5">{renderInline(line.slice(2, -2))}</p>);
    } else if (line.trim() === "") {
      flushList();
      elements.push(<div key={i} className="h-2" />);
    } else {
      flushList();
      elements.push(<p key={i} className="text-xs text-gray-700 leading-relaxed my-0.5">{renderInline(line)}</p>);
    }
  });
  flushList();
  return <div>{elements}</div>;
}

// ─── Editable Markdown Section ───────────────────────────────────────────────

function MarkdownSection({ title, content, onSave, onDelete, isCustom }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(content || "");
  const taRef = useRef(null);

  useEffect(() => {
    if (editing && taRef.current) {
      taRef.current.style.height = "auto";
      taRef.current.style.height = taRef.current.scrollHeight + "px";
      taRef.current.focus();
    }
  }, [editing]);

  function handleSave() {
    onSave(draft);
    setEditing(false);
  }

  function handleCancel() {
    setDraft(content || "");
    setEditing(false);
  }

  return (
    <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{title}</h2>
        <div className="flex items-center gap-2">
          {!editing && (
            <button
              onClick={() => { setDraft(content || ""); setEditing(true); }}
              className="text-[11px] text-gray-400 hover:text-gray-700 flex items-center gap-1"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Editar
            </button>
          )}
          {isCustom && !editing && (
            <button
              onClick={onDelete}
              className="text-[11px] text-gray-300 hover:text-red-500"
              title="Remover seção"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {editing ? (
        <div>
          <textarea
            ref={taRef}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = e.target.scrollHeight + "px";
            }}
            rows={10}
            className="w-full text-xs text-gray-700 border border-gray-200 rounded-lg p-3 resize-none focus:outline-none focus:ring-1 focus:ring-gray-300 font-mono leading-relaxed"
          />
          <div className="flex gap-2 mt-2">
            <button
              onClick={handleSave}
              className="text-xs px-3 py-1.5 bg-gray-900 text-white rounded-lg hover:bg-gray-700 font-medium"
            >
              Salvar
            </button>
            <button
              onClick={handleCancel}
              className="text-xs px-3 py-1.5 text-gray-500 hover:text-gray-800 border border-gray-200 rounded-lg"
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <MarkdownView content={content} />
      )}
    </section>
  );
}

// ─── Pessoas Section ──────────────────────────────────────────────────────────

const relationshipColors = {
  Champion:   "bg-red-50 text-red-600 border border-red-100",
  Sponsor:    "bg-green-50 text-green-700 border border-green-100",
  Influencer: "bg-blue-50 text-blue-700 border border-blue-100",
  Technical:  "bg-gray-100 text-gray-600 border border-gray-200",
  Blocker:    "bg-amber-50 text-amber-700 border border-amber-100",
};

const RELATIONSHIPS = ["Champion", "Sponsor", "Influencer", "Technical", "Blocker"];

const EMPTY_PERSON = { name: "", role: "", area: "", email: "", phone: "", relationship: "Technical", notes: "" };

function ContactCard({ person, onEdit, onDelete }) {
  const initials = person.name.split(" ").map(n => n[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="bg-gray-50 rounded-xl p-3.5 border border-gray-100 group relative">
      <div className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 flex gap-1 transition-opacity">
        <button onClick={onEdit} className="text-gray-400 hover:text-gray-700">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        </button>
        <button onClick={onDelete} className="text-gray-400 hover:text-red-500">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-full bg-gray-200 text-gray-600 font-semibold text-xs flex items-center justify-center shrink-0">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-900 leading-tight">{person.name}</p>
          <p className="text-xs text-gray-500">{person.role}{person.area ? ` · ${person.area}` : ""}</p>
          {person.email && <a href={`mailto:${person.email}`} className="text-[11px] text-blue-600 hover:underline block mt-0.5 truncate">{person.email}</a>}
          {person.phone && <p className="text-[11px] text-gray-400 mt-0.5">{person.phone}</p>}
          {person.notes && <p className="text-[11px] text-gray-500 mt-1.5 leading-relaxed border-t border-gray-200 pt-1.5">{person.notes}</p>}
          {person.relationship && (
            <span className={`inline-block mt-1.5 px-2 py-0.5 rounded text-[10px] font-medium ${relationshipColors[person.relationship] || "bg-gray-100 text-gray-600"}`}>
              {person.relationship}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function ContactForm({ person, onChange, onSave, onCancel }) {
  return (
    <div className="bg-blue-50/40 rounded-xl p-3.5 border border-blue-100 space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[10px] text-gray-400 uppercase tracking-wider">Nome</label>
          <input value={person.name} onChange={e => onChange("name", e.target.value)}
            className="w-full text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-gray-300 mt-0.5" placeholder="Nome completo" />
        </div>
        <div>
          <label className="text-[10px] text-gray-400 uppercase tracking-wider">Cargo</label>
          <input value={person.role} onChange={e => onChange("role", e.target.value)}
            className="w-full text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-gray-300 mt-0.5" placeholder="CTO, Analista..." />
        </div>
        <div>
          <label className="text-[10px] text-gray-400 uppercase tracking-wider">Área</label>
          <input value={person.area} onChange={e => onChange("area", e.target.value)}
            className="w-full text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-gray-300 mt-0.5" placeholder="TI, RH, Operações..." />
        </div>
        <div>
          <label className="text-[10px] text-gray-400 uppercase tracking-wider">Relacionamento</label>
          <select value={person.relationship} onChange={e => onChange("relationship", e.target.value)}
            className="w-full text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-gray-300 mt-0.5 bg-white">
            {RELATIONSHIPS.map(r => <option key={r}>{r}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[10px] text-gray-400 uppercase tracking-wider">Email</label>
          <input value={person.email} onChange={e => onChange("email", e.target.value)}
            className="w-full text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-gray-300 mt-0.5" placeholder="email@empresa.com" />
        </div>
        <div>
          <label className="text-[10px] text-gray-400 uppercase tracking-wider">Telefone</label>
          <input value={person.phone} onChange={e => onChange("phone", e.target.value)}
            className="w-full text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-gray-300 mt-0.5" placeholder="+55 11 9..." />
        </div>
      </div>
      <div>
        <label className="text-[10px] text-gray-400 uppercase tracking-wider">Notas</label>
        <textarea value={person.notes} onChange={e => onChange("notes", e.target.value)} rows={2}
          className="w-full text-xs border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-gray-300 mt-0.5 resize-none" placeholder="Observações relevantes..." />
      </div>
      <div className="flex gap-2 pt-1">
        <button onClick={onSave} className="text-xs px-3 py-1.5 bg-gray-900 text-white rounded-lg hover:bg-gray-700 font-medium">Salvar</button>
        <button onClick={onCancel} className="text-xs px-3 py-1.5 text-gray-500 border border-gray-200 rounded-lg hover:text-gray-800">Cancelar</button>
      </div>
    </div>
  );
}

function PeopleSection({ people, onUpdate }) {
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [addingNew, setAddingNew] = useState(false);
  const [newPerson, setNewPerson] = useState({ ...EMPTY_PERSON });

  function saveEdit() {
    onUpdate(people.map(p => p.id === editingId ? editDraft : p));
    setEditingId(null);
    setEditDraft(null);
  }

  function deletePerson(id) {
    onUpdate(people.filter(p => p.id !== id));
  }

  function saveNew() {
    if (!newPerson.name.trim()) return;
    onUpdate([...people, { ...newPerson, id: `p-${Date.now()}` }]);
    setNewPerson({ ...EMPTY_PERSON });
    setAddingNew(false);
  }

  return (
    <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Pessoas</h2>
        {!addingNew && (
          <button onClick={() => setAddingNew(true)}
            className="text-[11px] text-gray-400 hover:text-gray-700 flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Adicionar pessoa
          </button>
        )}
      </div>

      {people.length === 0 && !addingNew && (
        <p className="text-xs text-gray-400 italic">Nenhuma pessoa cadastrada.</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {people.map(person =>
          editingId === person.id ? (
            <ContactForm
              key={person.id}
              person={editDraft}
              onChange={(field, val) => setEditDraft(p => ({ ...p, [field]: val }))}
              onSave={saveEdit}
              onCancel={() => { setEditingId(null); setEditDraft(null); }}
            />
          ) : (
            <ContactCard
              key={person.id}
              person={person}
              onEdit={() => { setEditingId(person.id); setEditDraft({ ...person }); }}
              onDelete={() => deletePerson(person.id)}
            />
          )
        )}
        {addingNew && (
          <ContactForm
            person={newPerson}
            onChange={(field, val) => setNewPerson(p => ({ ...p, [field]: val }))}
            onSave={saveNew}
            onCancel={() => { setNewPerson({ ...EMPTY_PERSON }); setAddingNew(false); }}
          />
        )}
      </div>
    </section>
  );
}

// ─── Profile Content ──────────────────────────────────────────────────────────

function ProfileContent({ accountId, groupName, profiles, onUpdateMarkdown, onUpdatePeople, onAddSection, onDeleteSection }) {
  const account = accounts.find(a => a.id === accountId);
  const profile = profiles[accountId];
  const [addingSectionTitle, setAddingSectionTitle] = useState(false);
  const [newSectionTitle, setNewSectionTitle] = useState("");

  const resolveSection = (sectionId) => {
    if (groupName && profile?.groups?.[groupName]?.[sectionId] !== undefined)
      return profile.groups[groupName][sectionId];
    return profile?.sections?.[sectionId] || "";
  };

  const resolvePeople = () => {
    if (groupName && profile?.groups?.[groupName]?.people !== undefined)
      return profile.groups[groupName].people;
    return profile?.people || [];
  };

  if (!account) return null;

  const title = groupName ? `${account.name} · ${groupName}` : account.name;

  if (!profile) {
    return (
      <div className="p-8">
        <div className="mb-6">
          <h1 className="text-lg font-bold text-gray-900">{title}</h1>
          <p className="text-xs text-gray-500 mt-1">{account.ucos.length} UCOs ativos</p>
        </div>
        <div className="bg-white rounded-xl border border-dashed border-gray-200 p-12 text-center">
          <p className="text-sm text-gray-400">Nenhum perfil cadastrado para esta conta.</p>
          <p className="text-xs text-gray-300 mt-1">Edite o arquivo <code className="bg-gray-100 px-1 rounded">src/data/accountProfiles.js</code> para adicionar conteúdo.</p>
        </div>
      </div>
    );
  }

  const FIXED = [
    { id: "contexto", label: "Contexto" },
    { id: "arquitetura", label: "Arquitetura" },
    { id: "accountPlan", label: "Account Plan" },
  ];

  function handleSaveFixed(sectionId, content) {
    onUpdateMarkdown(accountId, sectionId, content, groupName);
  }

  function handleSavePeople(people) {
    onUpdatePeople(accountId, people, groupName);
  }

  function handleAddSection() {
    if (!newSectionTitle.trim()) return;
    onAddSection(accountId, newSectionTitle.trim());
    setNewSectionTitle("");
    setAddingSectionTitle(false);
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-start gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-bold text-gray-900">{account.name}</h1>
              {groupName && (
                <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded font-medium">{groupName}</span>
              )}
            </div>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-xs text-gray-500">
                {account.ucos.length} UCO{account.ucos.length !== 1 ? "s" : ""} ativo{account.ucos.length !== 1 ? "s" : ""}
              </span>
              {account.consumption30d?.dollars > 0 && (
                <span className="text-xs text-gray-500">
                  ${(account.consumption30d.dollars / 1000).toFixed(0)}K / 30d
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="space-y-4">
        {FIXED.map(({ id, label }) => (
          <MarkdownSection
            key={id}
            title={label}
            content={resolveSection(id)}
            onSave={(content) => handleSaveFixed(id, content)}
          />
        ))}

        <PeopleSection people={resolvePeople()} onUpdate={handleSavePeople} />

        {profile.customSections?.map(sec => (
          <MarkdownSection
            key={sec.id}
            title={sec.title}
            content={sec.content}
            isCustom
            onSave={(content) => onUpdateMarkdown(accountId, sec.id, content, null, true)}
            onDelete={() => onDeleteSection(accountId, sec.id)}
          />
        ))}

        {/* Add section */}
        <div className="pt-2">
          {addingSectionTitle ? (
            <div className="flex items-center gap-2">
              <input
                autoFocus
                value={newSectionTitle}
                onChange={e => setNewSectionTitle(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") handleAddSection(); if (e.key === "Escape") setAddingSectionTitle(false); }}
                placeholder="Nome da nova seção..."
                className="text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-gray-300 text-gray-700 w-64"
              />
              <button onClick={handleAddSection} className="text-xs px-3 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-700">Adicionar</button>
              <button onClick={() => { setAddingSectionTitle(false); setNewSectionTitle(""); }} className="text-xs text-gray-400 hover:text-gray-700">Cancelar</button>
            </div>
          ) : (
            <button
              onClick={() => setAddingSectionTitle(true)}
              className="text-xs text-gray-400 hover:text-gray-700 flex items-center gap-1.5 border border-dashed border-gray-200 rounded-lg px-3 py-2 hover:border-gray-300 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Adicionar seção
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Sidebar ─────────────────────────────────────────────────────────────────

function AccountSidebar({ selectedAccountId, selectedGroup, onSelect, search, onSearch }) {
  const [expanded, setExpanded] = useState(new Set());

  function toggleExpand(id) {
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  const filtered = accounts.filter(a => a.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <aside className="w-64 border-r border-gray-200 bg-white flex flex-col shrink-0 overflow-hidden">
      <div className="px-3 pt-4 pb-3 border-b border-gray-100">
        <input
          value={search}
          onChange={e => onSearch(e.target.value)}
          placeholder="Buscar conta..."
          className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-gray-300 text-gray-700 bg-gray-50"
        />
      </div>
      <div className="flex-1 overflow-y-auto py-2">
        {filtered.map(account => {
          const groups = accountGroups[account.name] || [];
          const isExpanded = expanded.has(account.id);
          const isSelected = selectedAccountId === account.id && !selectedGroup;

          return (
            <div key={account.id}>
              <div
                className={`flex items-center gap-1 px-3 py-2 cursor-pointer group
                  ${isSelected ? "bg-red-50 text-red-600" : "text-gray-600 hover:bg-gray-50"}`}
                onClick={() => { onSelect(account.id, null); if (groups.length && !isExpanded) toggleExpand(account.id); }}
              >
                {groups.length > 0 ? (
                  <button
                    className="p-0.5 rounded hover:bg-gray-200 shrink-0"
                    onClick={e => { e.stopPropagation(); toggleExpand(account.id); }}
                  >
                    <svg className={`w-3 h-3 transition-transform ${isExpanded ? "rotate-90" : ""} ${isSelected ? "text-red-400" : "text-gray-400"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                ) : (
                  <span className="w-4 shrink-0" />
                )}
                <span className={`text-xs font-medium leading-tight flex-1 ${isSelected ? "text-red-700" : ""}`}>
                  {account.name}
                </span>
              </div>

              {isExpanded && groups.map(group => {
                const isGroupSelected = selectedAccountId === account.id && selectedGroup === group;
                return (
                  <div
                    key={group}
                    onClick={() => onSelect(account.id, group)}
                    className={`flex items-center pl-8 pr-3 py-1.5 cursor-pointer text-xs
                      ${isGroupSelected ? "bg-red-50 text-red-600 font-medium" : "text-gray-500 hover:bg-gray-50"}`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current mr-2 shrink-0 opacity-50" />
                    {group}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </aside>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AccountProfiles() {
  const [profiles, setProfiles] = useState(initialProfiles);
  const [selectedAccountId, setSelectedAccountId] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [search, setSearch] = useState("");

  function handleSelect(accountId, groupName) {
    setSelectedAccountId(accountId);
    setSelectedGroup(groupName);
  }

  function updateMarkdown(accountId, sectionId, content, groupName, isCustom = false) {
    setProfiles(prev => {
      const profile = { ...prev[accountId] };
      if (isCustom) {
        profile.customSections = profile.customSections.map(s =>
          s.id === sectionId ? { ...s, content } : s
        );
      } else if (groupName) {
        profile.groups = {
          ...profile.groups,
          [groupName]: {
            ...profile.groups?.[groupName],
            [sectionId]: content,
          },
        };
      } else {
        profile.sections = { ...profile.sections, [sectionId]: content };
      }
      return { ...prev, [accountId]: profile };
    });
  }

  function updatePeople(accountId, people, groupName) {
    setProfiles(prev => {
      const profile = { ...prev[accountId] };
      if (groupName) {
        profile.groups = {
          ...profile.groups,
          [groupName]: { ...profile.groups?.[groupName], people },
        };
      } else {
        profile.people = people;
      }
      return { ...prev, [accountId]: profile };
    });
  }

  function addSection(accountId, title) {
    setProfiles(prev => {
      const profile = { ...prev[accountId] };
      const newSection = { id: `cs-${Date.now()}`, title, content: "" };
      profile.customSections = [...(profile.customSections || []), newSection];
      return { ...prev, [accountId]: profile };
    });
  }

  function deleteSection(accountId, sectionId) {
    setProfiles(prev => {
      const profile = { ...prev[accountId] };
      profile.customSections = profile.customSections.filter(s => s.id !== sectionId);
      return { ...prev, [accountId]: profile };
    });
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shrink-0 z-10">
        <div className="px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold text-gray-900">Perfis de Contas</h1>
            <p className="text-xs text-gray-500">Leticia Santos · Alexandre Stratikopoulos (Grego)</p>
          </div>
          <span className="text-xs text-gray-400">{new Date().toLocaleDateString("pt-BR")}</span>
        </div>
      </header>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        <AccountSidebar
          selectedAccountId={selectedAccountId}
          selectedGroup={selectedGroup}
          onSelect={handleSelect}
          search={search}
          onSearch={setSearch}
        />

        <main className="flex-1 overflow-y-auto">
          {selectedAccountId ? (
            <ProfileContent
              key={`${selectedAccountId}-${selectedGroup}`}
              accountId={selectedAccountId}
              groupName={selectedGroup}
              profiles={profiles}
              onUpdateMarkdown={updateMarkdown}
              onUpdatePeople={updatePeople}
              onAddSection={addSection}
              onDeleteSection={deleteSection}
            />
          ) : (
            <div className="flex items-center justify-center h-full text-center">
              <div>
                <p className="text-sm text-gray-400">Selecione uma conta no painel lateral</p>
                <p className="text-xs text-gray-300 mt-1">para visualizar e editar o perfil</p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
