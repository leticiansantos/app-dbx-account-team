import UCOBadge from "./UCOBadge";

function fmt(dollars) {
  if (dollars >= 1000) return `$${(dollars / 1000).toFixed(0)}K`;
  return `$${dollars.toFixed(0)}`;
}

function fmtDbu(dbus) {
  if (dbus >= 1000) return `${(dbus / 1000).toFixed(0)}K DBUs`;
  return `${dbus} DBUs`;
}

const stageCounts = (ucos) =>
  ucos.reduce((acc, u) => ({ ...acc, [u.stage]: (acc[u.stage] || 0) + 1 }), {});

const stageOrder = ["U1", "U2", "U3", "U4", "U5"];
const stagePillColors = {
  U1: "bg-gray-100 text-gray-500",
  U2: "bg-blue-50 text-blue-600",
  U3: "bg-purple-50 text-purple-600",
  U4: "bg-orange-50 text-orange-600",
  U5: "bg-green-50 text-green-600",
  U6: "bg-teal-50 text-teal-600",
};

export default function AccountCard({ account }) {
  const { name, consumption30d, ucos } = account;
  const counts = stageCounts(ucos);
  const hasUcos = ucos.length > 0;
  const hasConsumption = consumption30d && (consumption30d.dollars > 0 || consumption30d.dbus > 0);

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow duration-200 flex flex-col">
      {/* Card Header */}
      <div className="px-4 pt-4 pb-3 border-b border-gray-50">
        <h3 className="text-sm font-semibold text-gray-900 leading-tight">{name}</h3>
        <div className="flex items-center gap-3 mt-1.5">
          {hasConsumption ? (
            <span className="text-xs text-gray-500">
              <span className="font-medium text-gray-800">{fmt(consumption30d.dollars)}</span>
              {" · "}
              {fmtDbu(consumption30d.dbus)}
              <span className="text-gray-400"> / 30d</span>
            </span>
          ) : consumption30d?.dollars === 0 ? (
            <span className="text-xs text-gray-400">Sem consumo (30d)</span>
          ) : (
            <span className="text-xs text-gray-400">Consumo não disponível</span>
          )}

          {/* Stage summary pills */}
          {hasUcos && (
            <div className="flex gap-1 ml-auto">
              {stageOrder.filter((s) => counts[s]).map((s) => (
                <span key={s} className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${stagePillColors[s]}`}>
                  {counts[s]} {s}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* UCO List */}
      <div className="px-4 py-2 flex-1">
        {hasUcos ? (
          <div className="divide-y divide-gray-50">
            {ucos.map((uco) => (
              <UCOBadge key={uco.id} uco={uco} />
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-400 py-3 text-center">Nenhum UCO ativo</p>
        )}
      </div>
    </div>
  );
}
