const stageColors = {
  U1: "bg-gray-100 text-gray-600 border-gray-200",
  U2: "bg-blue-100 text-blue-700 border-blue-200",
  U3: "bg-purple-100 text-purple-700 border-purple-200",
  U4: "bg-orange-100 text-orange-700 border-orange-200",
  U5: "bg-green-100 text-green-700 border-green-200",
  U6: "bg-teal-100 text-teal-700 border-teal-200",
};

const stageLabels = {
  U1: "Discovery",
  U2: "Scoping",
  U3: "Evaluating",
  U4: "Confirming",
  U5: "Onboarding",
  U6: "Production",
};

function HealthDot({ health }) {
  if (health === "Green")  return <span className="w-2 h-2 rounded-full bg-green-500 shrink-0 mt-1" title="Green" />;
  if (health === "Yellow") return <span className="w-2 h-2 rounded-full bg-yellow-400 shrink-0 mt-1" title="Yellow" />;
  if (health === "Red")    return <span className="w-2 h-2 rounded-full bg-red-500 shrink-0 mt-1" title="Red" />;
  return <span className="w-2 h-2 rounded-full bg-gray-200 shrink-0 mt-1" title="No health set" />;
}

export default function UCOBadge({ uco }) {
  const stageClass = stageColors[uco.stage] || "bg-gray-100 text-gray-600 border-gray-200";
  const stageName = stageLabels[uco.stage] || uco.stage;

  const isOverdue = uco.targetLive && new Date(uco.targetLive) < new Date();

  return (
    <div className="flex items-start gap-2 py-1.5">
      <HealthDot health={uco.health} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold border shrink-0 ${stageClass}`}>
            {uco.stage}
          </span>
          <a
            href={`https://databricks.lightning.force.com/lightning/r/UseCase__c/${uco.id}/view`}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-gray-700 leading-tight hover:text-blue-600 hover:underline min-w-0"
          >
            {uco.name}
          </a>
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          <span className={`text-[10px] ${isOverdue ? "text-red-500 font-medium" : "text-gray-400"}`}>
            {isOverdue ? "⚠ " : ""}Go-live: {uco.targetLive}
          </span>
        </div>
      </div>
    </div>
  );
}
