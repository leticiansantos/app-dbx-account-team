import { useState, useMemo } from "react";
import { accounts } from "../data/data";
import AccountCard from "../components/AccountCard";
import SearchBar from "../components/SearchBar";
import YellowUCOModal from "../components/YellowUCOModal";

const stageOrder = ["U2", "U3", "U4", "U5"];
const stageLabels = { U2: "Scoping", U3: "Evaluating", U4: "Confirming", U5: "Onboarding" };
const stageBgColors = {
  U2: "bg-blue-50 border-blue-100",
  U3: "bg-purple-50 border-purple-100",
  U4: "bg-orange-50 border-orange-100",
  U5: "bg-green-50 border-green-100",
};
const stageTextColors = {
  U2: "text-blue-700",
  U3: "text-purple-700",
  U4: "text-orange-700",
  U5: "text-green-700",
};

function computeSummary(accs) {
  const allUcos = accs.flatMap((a) => a.ucos);
  const total30d = accs.reduce((sum, a) => sum + (a.consumption30d?.dollars || 0), 0);
  const stageCounts = allUcos.reduce((acc, u) => ({ ...acc, [u.stage]: (acc[u.stage] || 0) + 1 }), {});
  const yellowCount = allUcos.filter((u) => u.health === "Yellow").length;
  return { totalUcos: allUcos.length, total30d, stageCounts, yellowCount };
}

const TODAY = new Date("2026-03-14");
const IN_3_MONTHS = new Date("2026-06-14");

export default function Home() {
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState(null);
  const [dateFilter, setDateFilter] = useState(null); // "overdue" | "next3m"
  const [showYellowModal, setShowYellowModal] = useState(false);

  const summary = useMemo(() => computeSummary(accounts), []);

  const filtered = useMemo(() => {
    let result = accounts;
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((a) => a.name.toLowerCase().includes(q));
    }
    if (stageFilter) {
      result = result.filter((a) => a.ucos.some((u) => u.stage === stageFilter));
    }
    if (dateFilter === "overdue") {
      result = result.filter((a) =>
        a.ucos.some((u) => u.targetLive && new Date(u.targetLive) < TODAY)
      );
    }
    if (dateFilter === "next3m") {
      result = result.filter((a) =>
        a.ucos.some((u) => {
          const d = u.targetLive && new Date(u.targetLive);
          return d && d >= TODAY && d <= IN_3_MONTHS;
        })
      );
    }
    return result;
  }, [search, stageFilter, dateFilter]);

  return (
    <div className="min-h-screen bg-gray-50">
      {showYellowModal && <YellowUCOModal onClose={() => setShowYellowModal(false)} />}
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
          <span className="text-xs text-gray-400">Dados: Salesforce · {new Date().toLocaleDateString("pt-BR")}</span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-6">
        {/* Summary Bar */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-6">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3 col-span-2 md:col-span-2">
            <p className="text-xs text-gray-500 mb-1">Total de Contas</p>
            <p className="text-2xl font-bold text-gray-900">{accounts.length}</p>
            <p className="text-xs text-gray-400">{summary.totalUcos} UCOs ativos</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3 col-span-2 md:col-span-2">
            <p className="text-xs text-gray-500 mb-1">Consumo 30d</p>
            <p className="text-2xl font-bold text-gray-900">
              ${(summary.total30d / 1000).toFixed(0)}K
            </p>
            <p className="text-xs text-gray-400">últimos 30 dias</p>
          </div>
          <button
            onClick={() => setShowYellowModal(true)}
            className="bg-amber-50 rounded-xl border border-amber-100 shadow-sm px-4 py-3 col-span-2 md:col-span-2 text-left cursor-pointer hover:bg-amber-100 hover:border-amber-200 transition-colors duration-150 group"
          >
            <p className="text-xs text-amber-600 mb-1">Atenção Necessária</p>
            <p className="text-2xl font-bold text-amber-700">{summary.yellowCount}</p>
            <p className="text-xs text-amber-500 group-hover:text-amber-600">UCOs com saúde amarela · ver lista →</p>
          </button>
          {stageOrder.map((s) => (
            <button
              key={s}
              onClick={() => setStageFilter(stageFilter === s ? null : s)}
              className={`rounded-xl border shadow-sm px-4 py-3 text-left transition-all duration-150 cursor-pointer
                ${stageFilter === s
                  ? `${stageBgColors[s]} border-2 ${stageBgColors[s].split(" ")[1].replace("100", "300")}`
                  : `bg-white border-gray-100 hover:${stageBgColors[s]}`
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

        {/* Search + Filter bar */}
        <div className="flex items-center gap-2 mb-5 flex-wrap">
          <div className="flex-1 min-w-48 max-w-sm">
            <SearchBar value={search} onChange={setSearch} />
          </div>

          <button
            onClick={() => setDateFilter(dateFilter === "overdue" ? null : "overdue")}
            className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border transition-colors duration-150 font-medium
              ${dateFilter === "overdue"
                ? "bg-red-50 border-red-300 text-red-700"
                : "bg-white border-gray-200 text-gray-600 hover:border-red-200 hover:text-red-600"
              }`}
          >
            <span>⚠</span> Atrasados
          </button>

          <button
            onClick={() => setDateFilter(dateFilter === "next3m" ? null : "next3m")}
            className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border transition-colors duration-150 font-medium
              ${dateFilter === "next3m"
                ? "bg-blue-50 border-blue-300 text-blue-700"
                : "bg-white border-gray-200 text-gray-600 hover:border-blue-200 hover:text-blue-600"
              }`}
          >
            <span>📅</span> Próximos 3 meses
          </button>

          {stageFilter && (
            <button
              onClick={() => setStageFilter(null)}
              className="text-xs text-gray-500 hover:text-gray-800 flex items-center gap-1 bg-white border border-gray-200 px-3 py-2 rounded-lg"
            >
              Stage: {stageFilter}
              <span className="ml-1 text-gray-400">✕</span>
            </button>
          )}

          <span className="text-xs text-gray-400 ml-auto">
            {filtered.length} de {accounts.length} contas
          </span>
        </div>

        {/* Account Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((account) => (
            <AccountCard key={account.id} account={account} />
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-lg">Nenhuma conta encontrada</p>
            <p className="text-sm mt-1">Tente outro termo de busca</p>
          </div>
        )}
      </main>
    </div>
  );
}
