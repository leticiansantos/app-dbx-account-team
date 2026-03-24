import { useState, useMemo, useEffect } from "react";
import SearchBar from "../components/SearchBar";
import YellowUCOModal from "../components/YellowUCOModal";

const ACTIVE_STAGES = ["U1", "U2", "U3", "U4", "U5"];

const stageLabels = { U1: "Discovery", U2: "Scoping", U3: "Evaluating", U4: "Confirming", U5: "Onboarding" };

const stageBgColors = {
  U1: "bg-gray-50 border-gray-200",
  U2: "bg-blue-50 border-blue-100",
  U3: "bg-purple-50 border-purple-100",
  U4: "bg-orange-50 border-orange-100",
  U5: "bg-green-50 border-green-100",
};
const stageTextColors  = { U1: "text-gray-600", U2: "text-blue-700", U3: "text-purple-700", U4: "text-orange-700", U5: "text-green-700" };
const stageBadgeColors = {
  U1: "bg-gray-100 text-gray-600 border-gray-200",
  U2: "bg-blue-100 text-blue-700 border-blue-200",
  U3: "bg-purple-100 text-purple-700 border-purple-200",
  U4: "bg-orange-100 text-orange-700 border-orange-200",
  U5: "bg-green-100 text-green-700 border-green-200",
};

const TODAY       = new Date();
const IN_3_MONTHS = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);

function HealthDot({ health }) {
  if (health === "Green")  return <span className="w-2 h-2 rounded-full bg-green-500 shrink-0" title="Green" />;
  if (health === "Yellow") return <span className="w-2 h-2 rounded-full bg-yellow-400 shrink-0" title="Yellow" />;
  if (health === "Red")    return <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" title="Red" />;
  return <span className="w-2 h-2 rounded-full bg-gray-200 shrink-0" title="—" />;
}

export default function Home() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState("");
  const [stageFilter, setStageFilter] = useState(null);
  const [dateFilter, setDateFilter]   = useState(null); // "overdue" | "next3m"
  const [showYellowModal, setShowYellowModal] = useState(false);

  useEffect(() => {
    fetch("/api/data/accounts")
      .then(r => r.json())
      .then(({ accounts: data }) =>
        setAccounts((data || []).map(a => ({ ...a, ucos: a.ucos.filter(u => u.stage !== "U6") })))
      )
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Flat list of rows: one per UCO with account name attached
  const allRows = useMemo(() =>
    accounts.flatMap(a => a.ucos.map(u => ({ ...u, accountName: a.name }))),
    [accounts]
  );

  const summary = useMemo(() => {
    const stageCounts = allRows.reduce((acc, u) => ({ ...acc, [u.stage]: (acc[u.stage] || 0) + 1 }), {});
    const total30d    = accounts.reduce((sum, a) => sum + (a.consumption30d?.dollars || 0), 0);
    const attnCount   = allRows.filter(u => u.health === "Yellow" || u.health === "Red").length;
    return { total: allRows.length, total30d, stageCounts, attnCount };
  }, [allRows, accounts]);

  const filteredRows = useMemo(() => {
    let rows = allRows;
    if (search.trim()) {
      const q = search.toLowerCase();
      rows = rows.filter(u => u.accountName.toLowerCase().includes(q));
    }
    if (stageFilter) {
      rows = rows.filter(u => u.stage === stageFilter);
    }
    if (dateFilter === "overdue") {
      rows = rows.filter(u => u.targetLive && new Date(u.targetLive) < TODAY);
    }
    if (dateFilter === "next3m") {
      rows = rows.filter(u => {
        const d = u.targetLive && new Date(u.targetLive);
        return d && d >= TODAY && d <= IN_3_MONTHS;
      });
    }
    return rows;
  }, [allRows, search, stageFilter, dateFilter]);

  return (
    <div className="min-h-screen bg-gray-50">
      {showYellowModal && <YellowUCOModal accounts={accounts} onClose={() => setShowYellowModal(false)} />}

      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-base font-bold text-gray-900">Use Cases Status</h1>
              <p className="text-xs text-gray-500">Leticia Santos · Alexandre Stratikopoulos (Grego)</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {loading && (
              <svg className="w-4 h-4 animate-spin text-gray-400" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
            )}
            <span className="text-xs text-gray-400">Dados: Lakebase · {new Date().toLocaleDateString("pt-BR")}</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-6">
        {/* Summary tiles */}
        <div className="grid grid-cols-2 md:grid-cols-7 gap-3 mb-5">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3 col-span-1">
            <p className="text-xs text-gray-500 mb-1">Contas</p>
            <p className="text-2xl font-bold text-gray-900">{accounts.length}</p>
            <p className="text-xs text-gray-400">{summary.total} UCOs</p>
          </div>
          <button
            onClick={() => setShowYellowModal(true)}
            className="bg-amber-50 rounded-xl border border-amber-100 shadow-sm px-4 py-3 col-span-1 text-left hover:bg-amber-100 transition-colors group"
          >
            <p className="text-xs text-amber-600 mb-1">Atenção</p>
            <p className="text-2xl font-bold text-amber-700">{summary.attnCount}</p>
            <p className="text-[10px] text-amber-500 group-hover:text-amber-600">ver lista →</p>
          </button>
          {ACTIVE_STAGES.map(s => (
            <button
              key={s}
              onClick={() => setStageFilter(stageFilter === s ? null : s)}
              className={`rounded-xl border shadow-sm px-4 py-3 text-left transition-all col-span-1
                ${stageFilter === s
                  ? `${stageBgColors[s]} border-2`
                  : "bg-white border-gray-100 hover:border-gray-200"
                }`}
            >
              <p className={`text-xs font-medium mb-1 ${stageFilter === s ? stageTextColors[s] : "text-gray-500"}`}>
                {s} · {stageLabels[s]}
              </p>
              <p className={`text-xl font-bold ${stageFilter === s ? stageTextColors[s] : "text-gray-900"}`}>
                {summary.stageCounts[s] || 0}
              </p>
            </button>
          ))}
        </div>

        {/* Search + filters */}
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <div className="flex-1 min-w-48 max-w-sm">
            <SearchBar value={search} onChange={setSearch} placeholder="Buscar cliente..." />
          </div>
          <button
            onClick={() => setDateFilter(dateFilter === "overdue" ? null : "overdue")}
            className={`text-xs px-3 py-2 rounded-lg border font-medium transition-colors
              ${dateFilter === "overdue" ? "bg-red-50 border-red-300 text-red-700" : "bg-white border-gray-200 text-gray-600 hover:border-red-200 hover:text-red-600"}`}
          >
            ⚠ Atrasados
          </button>
          <button
            onClick={() => setDateFilter(dateFilter === "next3m" ? null : "next3m")}
            className={`text-xs px-3 py-2 rounded-lg border font-medium transition-colors
              ${dateFilter === "next3m" ? "bg-blue-50 border-blue-300 text-blue-700" : "bg-white border-gray-200 text-gray-600 hover:border-blue-200 hover:text-blue-600"}`}
          >
            📅 Próximos 3 meses
          </button>
          {(stageFilter || dateFilter) && (
            <button
              onClick={() => { setStageFilter(null); setDateFilter(null); }}
              className="text-xs text-gray-400 hover:text-gray-700 bg-white border border-gray-200 px-3 py-2 rounded-lg"
            >
              Limpar filtros ✕
            </button>
          )}
          <span className="text-xs text-gray-400 ml-auto">{filteredRows.length} UCOs</span>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          {loading ? (
            <div className="py-16 text-center text-gray-400 text-sm">Carregando...</div>
          ) : filteredRows.length === 0 ? (
            <div className="py-16 text-center text-gray-400 text-sm">Nenhum UCO encontrado</div>
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-4 py-3 w-8"></th>
                  <th className="text-left px-3 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-36">Cliente</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Use Case</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-28">Stage</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-28">Go-live</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredRows.map(uco => {
                  const isOverdue = uco.targetLive && new Date(uco.targetLive) < TODAY;
                  return (
                    <tr key={uco.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex justify-center">
                          <HealthDot health={uco.health} />
                        </div>
                      </td>
                      <td className="px-3 py-3 text-xs font-medium text-gray-700 whitespace-nowrap w-36 max-w-[9rem] truncate">{uco.accountName}</td>
                      <td className="px-4 py-3 text-xs text-gray-700">
                        <a
                          href={`https://databricks.lightning.force.com/lightning/r/UseCase__c/${uco.id}/view`}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-blue-600 hover:underline"
                        >
                          {uco.name}
                        </a>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${stageBadgeColors[uco.stage] || "bg-gray-100 text-gray-600 border-gray-200"}`}>
                          {uco.stage} · {stageLabels[uco.stage] || uco.stage}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        {uco.targetLive ? (
                          <span className={isOverdue ? "text-red-500 font-medium" : "text-gray-600"}>
                            {isOverdue ? "⚠ " : ""}{uco.targetLive}
                          </span>
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
