import { useEffect } from "react";
import { accounts } from "../data/data";

const stagePillColors = {
  U2: "bg-blue-100 text-blue-700",
  U3: "bg-purple-100 text-purple-700",
  U4: "bg-orange-100 text-orange-700",
  U5: "bg-green-100 text-green-700",
};

function buildYellowRows() {
  const rows = [];
  for (const account of accounts) {
    for (const uco of account.ucos) {
      if (uco.health === "Yellow") {
        rows.push({ accountName: account.name, uco });
      }
    }
  }
  return rows;
}

export default function YellowUCOModal({ onClose }) {
  const rows = buildYellowRows();

  // Close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const isOverdue = (date) => date && new Date(date) < new Date("2026-03-14");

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
              <p className="text-xs text-gray-500">{rows.length} UCOs com saúde amarela</p>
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
                <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-24">Stage</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-32">Go-live</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Motivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {rows.map(({ accountName, uco }) => (
                <tr key={uco.id} className="hover:bg-amber-50/40 transition-colors">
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
                    <span className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold ${stagePillColors[uco.stage]}`}>
                      {uco.stage}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap">
                    <span className={isOverdue(uco.targetLive) ? "text-red-500 font-medium" : "text-gray-600"}>
                      {isOverdue(uco.targetLive) ? "⚠ " : ""}{uco.targetLive}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500 italic">
                    {uco.reason || <span className="text-gray-300">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3 border-t border-gray-100 bg-gray-50 rounded-b-2xl">
          <p className="text-xs text-gray-400">Os motivos são preenchidos manualmente em <code className="bg-gray-100 px-1 rounded">src/data/data.js</code> no campo <code className="bg-gray-100 px-1 rounded">reason</code> de cada UCO.</p>
        </div>
      </div>
    </div>
  );
}
