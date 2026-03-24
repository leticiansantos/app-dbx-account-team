import { useEffect } from "react";

const stagePillColors = {
  U1: "bg-gray-100 text-gray-600",
  U2: "bg-blue-100 text-blue-700",
  U3: "bg-purple-100 text-purple-700",
  U4: "bg-orange-100 text-orange-700",
  U5: "bg-green-100 text-green-700",
  U6: "bg-teal-100 text-teal-700",
};

const healthBadge = {
  Yellow: "bg-yellow-100 text-yellow-700",
  Red:    "bg-red-100 text-red-700",
};

function buildAttentionRows(accounts) {
  const rows = [];
  for (const account of accounts) {
    for (const uco of account.ucos) {
      if (uco.health === "Yellow" || uco.health === "Red") {
        rows.push({ accountName: account.name, uco });
      }
    }
  }
  // Red first, then Yellow
  rows.sort((a, b) => {
    if (a.uco.health === b.uco.health) return 0;
    return a.uco.health === "Red" ? -1 : 1;
  });
  return rows;
}

export default function YellowUCOModal({ accounts = [], onClose }) {
  const rows = buildAttentionRows(accounts);
  const redCount    = rows.filter(r => r.uco.health === "Red").length;
  const yellowCount = rows.filter(r => r.uco.health === "Yellow").length;

  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const isOverdue = (date) => date && new Date(date) < new Date();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col mx-4">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600 text-base">⚠</span>
            <div>
              <h2 className="text-base font-bold text-gray-900">UCOs com Atenção Necessária</h2>
              <p className="text-xs text-gray-500">
                {redCount > 0 && <span className="text-red-600 font-medium">{redCount} vermelhos</span>}
                {redCount > 0 && yellowCount > 0 && " · "}
                {yellowCount > 0 && <span className="text-yellow-600 font-medium">{yellowCount} amarelos</span>}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Table */}
        <div className="overflow-auto flex-1">
          <table className="w-full text-sm border-collapse">
            <thead className="sticky top-0 bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Conta</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">UCO</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-20">Stage</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-20">Saúde</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-28">Go-live</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Next Steps</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {rows.map(({ accountName, uco }) => (
                <tr key={uco.id} className={`transition-colors ${uco.health === "Red" ? "hover:bg-red-50/40" : "hover:bg-amber-50/40"}`}>
                  <td className="px-6 py-3 text-xs text-gray-700 font-medium whitespace-nowrap">{accountName}</td>
                  <td className="px-4 py-3 text-xs text-gray-700 leading-snug">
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
                    <span className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold ${stagePillColors[uco.stage] || "bg-gray-100 text-gray-600"}`}>
                      {uco.stage}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold ${healthBadge[uco.health]}`}>
                      {uco.health}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap">
                    <span className={isOverdue(uco.targetLive) ? "text-red-500 font-medium" : "text-gray-600"}>
                      {isOverdue(uco.targetLive) ? "⚠ " : ""}{uco.targetLive || "—"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500 max-w-xs">
                    {uco.reason
                      ? <span className="line-clamp-2">{uco.reason}</span>
                      : <span className="text-gray-300 italic">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && (
            <p className="text-center py-12 text-gray-400 text-sm">Nenhum UCO com atenção necessária</p>
          )}
        </div>

        <div className="px-6 py-3 border-t border-gray-100 bg-gray-50 rounded-b-2xl">
          <p className="text-xs text-gray-400">Dados sincronizados do Salesforce via Logfood · atualizado diariamente às 6h</p>
        </div>
      </div>
    </div>
  );
}
