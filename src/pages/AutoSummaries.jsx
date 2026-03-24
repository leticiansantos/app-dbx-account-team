import { useState, useEffect, useCallback } from "react";

const POLL_INTERVAL_MS = 8000;

const FILE_TYPE_ICON = {
  media: (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" />
    </svg>
  ),
  transcript: (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  ),
};

function JobStatusBadge({ run, loaded }) {
  if (!loaded) return null;
  if (!run) {
    return (
      <span className="flex items-center gap-1.5 text-xs text-gray-400 bg-gray-50 border border-gray-200 px-2.5 py-1 rounded-full">
        Sem execução recente
      </span>
    );
  }
  const { state, result } = run;
  if (state === "RUNNING" || state === "PENDING") {
    return (
      <span className="flex items-center gap-1.5 text-xs text-blue-600 bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-full">
        <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
        {state === "PENDING" ? "Aguardando cluster..." : "Processando reuniões..."}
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

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  function handleCopy() {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }
  return (
    <button
      onClick={handleCopy}
      title="Copiar e-mail"
      className="flex items-center gap-1 text-[10px] text-gray-400 hover:text-gray-700 border border-gray-200 hover:border-gray-300 px-2 py-1 rounded-md transition-colors"
    >
      {copied ? (
        <>
          <svg className="w-3 h-3 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          Copiado!
        </>
      ) : (
        <>
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          Copiar
        </>
      )}
    </button>
  );
}

function MeetingCard({ meeting, onEmailSentChange }) {
  const [expanded, setExpanded] = useState(false);
  const [emailSent, setEmailSent] = useState(meeting.emailSent || false);
  const [savingEmailSent, setSavingEmailSent] = useState(false);

  const dateLabel = meeting.meetingDate
    ? new Date(meeting.meetingDate + "T12:00:00").toLocaleDateString("pt-BR", {
        day: "2-digit", month: "short", year: "numeric",
      })
    : "Data desconhecida";

  // Email body paragraphs for display
  const bodyParagraphs = (meeting.emailBody || "").split(/\n{2,}/).map(p => p.trim()).filter(Boolean);
  const PREVIEW_PARAS = 3;

  // Full text to copy = subject line + body
  const copyText = meeting.emailSubject
    ? `Assunto: ${meeting.emailSubject}\n\n${meeting.emailBody || ""}`
    : (meeting.emailBody || "");

  async function toggleEmailSent() {
    const newValue = !emailSent;
    setEmailSent(newValue);
    setSavingEmailSent(true);
    try {
      await fetch(`/api/data/meetings/${meeting.id}/email-sent`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailSent: newValue }),
      });
      onEmailSentChange?.(meeting.id, newValue);
    } catch (err) {
      setEmailSent(!newValue); // revert on error
      console.error("Failed to update email_sent:", err);
    } finally {
      setSavingEmailSent(false);
    }
  }

  if (meeting.error) {
    return (
      <div className="bg-white rounded-xl border border-red-100 shadow-sm p-5 opacity-70">
        <div className="flex items-start gap-3">
          <div className="w-7 h-7 rounded-lg bg-red-50 text-red-400 flex items-center justify-center shrink-0">
            {FILE_TYPE_ICON[meeting.fileType] || FILE_TYPE_ICON.transcript}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-gray-700 truncate">{meeting.fileName}</p>
            <p className="text-[10px] text-red-400 mt-0.5">Erro: {meeting.error}</p>
          </div>
          <span className="text-[10px] text-gray-400 shrink-0">{dateLabel}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Card header */}
      <div className="px-5 py-4 flex items-start gap-3 border-b border-gray-50">
        <div className="w-7 h-7 rounded-lg bg-gray-50 text-gray-400 flex items-center justify-center shrink-0 mt-0.5">
          {FILE_TYPE_ICON[meeting.fileType] || FILE_TYPE_ICON.transcript}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-gray-900 truncate">{meeting.fileName}</p>
          <p className="text-[10px] text-gray-400 mt-0.5">{dateLabel}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={toggleEmailSent}
            disabled={savingEmailSent}
            className={`flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-md border transition-colors
              ${emailSent
                ? "bg-green-50 border-green-200 text-green-700"
                : "bg-gray-50 border-gray-200 text-gray-400 hover:border-gray-300 hover:text-gray-600"
              }`}
          >
            <span className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0
              ${emailSent ? "bg-green-500 border-green-500" : "border-gray-300"}`}>
              {emailSent && (
                <svg viewBox="0 0 10 8" fill="white" className="w-2 h-2">
                  <path d="M1 4l3 3 5-6" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
            </span>
            Email enviado
          </button>
          {copyText && <CopyButton text={copyText} />}
        </div>
      </div>

      {/* Email preview */}
      {(meeting.emailSubject || meeting.emailBody) ? (
        <div className="px-5 py-4">
          {/* Subject line */}
          {meeting.emailSubject && (
            <div className="flex items-baseline gap-2 mb-3 pb-3 border-b border-gray-50">
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider shrink-0">Assunto</span>
              <span className="text-xs text-gray-700 font-medium">{meeting.emailSubject}</span>
            </div>
          )}

          {/* Body */}
          <div className="text-xs text-gray-600 leading-relaxed space-y-2">
            {(expanded ? bodyParagraphs : bodyParagraphs.slice(0, PREVIEW_PARAS)).map((para, i) => (
              <p key={i} className="whitespace-pre-wrap">{para}</p>
            ))}
          </div>

          {bodyParagraphs.length > PREVIEW_PARAS && (
            <button
              onClick={() => setExpanded(v => !v)}
              className="mt-3 text-[10px] text-gray-400 hover:text-gray-600 flex items-center gap-1"
            >
              {expanded ? (
                <>
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                  </svg>
                  Ver menos
                </>
              ) : (
                <>
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                  Ver e-mail completo ({bodyParagraphs.length - PREVIEW_PARAS} parágrafos restantes)
                </>
              )}
            </button>
          )}
        </div>
      ) : (
        <p className="px-5 py-4 text-xs text-gray-300 italic">Sem resumo disponível</p>
      )}

      {/* Next steps footer */}
      {meeting.nextSteps?.length > 0 && (
        <div className="px-5 py-3 bg-gray-50 border-t border-gray-100">
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Próximos Passos</p>
          <ul className="space-y-1">
            {meeting.nextSteps.map((step, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-gray-600">
                <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0 mt-1.5" />
                {step}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function AutoSummaries() {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [jobRun, setJobRun] = useState(null);
  const [jobStatusLoaded, setJobStatusLoaded] = useState(false);
  const [triggering, setTriggering] = useState(false);
  const [triggerError, setTriggerError] = useState(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/data/meetings")
      .then(r => r.json())
      .then(d => setMeetings(d.meetings || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const fetchJobStatus = useCallback(() => {
    fetch("/api/jobs/process-meetings")
      .then(r => r.json())
      .then(({ run }) => setJobRun(run || null))
      .catch(console.error)
      .finally(() => setJobStatusLoaded(true));
  }, []);

  useEffect(() => { fetchJobStatus(); }, [fetchJobStatus]);

  useEffect(() => {
    const isActive = jobRun?.state === "RUNNING" || jobRun?.state === "PENDING";
    if (!isActive) return;
    const timer = setInterval(fetchJobStatus, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [jobRun?.state, fetchJobStatus]);

  // Reload summaries when job finishes successfully
  useEffect(() => {
    if (jobRun?.state === "TERMINATED" && jobRun?.result === "SUCCESS") {
      setLoading(true);
      fetch("/api/data/meetings")
        .then(r => r.json())
        .then(d => setMeetings(d.meetings || []))
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [jobRun?.state, jobRun?.result]);

  async function triggerJob() {
    setTriggering(true);
    setTriggerError(null);
    try {
      const res = await fetch("/api/jobs/process-meetings", { method: "POST" });
      const data = await res.json();
      if (data.ok) {
        setTimeout(fetchJobStatus, 1500);
      } else {
        setTriggerError(data.error || "Erro ao iniciar job");
      }
    } catch (err) {
      setTriggerError("Erro de conexão com o servidor");
      console.error("Failed to trigger job:", err);
    } finally {
      setTriggering(false);
    }
  }

  const isJobActive = jobRun?.state === "RUNNING" || jobRun?.state === "PENDING";
  const buttonDisabled = !jobStatusLoaded || triggering || isJobActive;

  const filtered = meetings.filter(m =>
    !search || m.fileName.toLowerCase().includes(search.toLowerCase())
      || (m.emailBody || "").toLowerCase().includes(search.toLowerCase())
  );

  const withSummary = filtered.filter(m => !m.error);
  const withError   = filtered.filter(m => m.error);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold text-gray-900">Automatic Meeting Summaries</h1>
            <p className="text-xs text-gray-500">Google Drive · resumos gerados por IA</p>
          </div>
          <div className="flex items-center gap-3">
            {triggerError && (
              <span className="text-xs text-red-600 bg-red-50 border border-red-100 px-2.5 py-1 rounded-full">
                {triggerError}
              </span>
            )}
            <JobStatusBadge run={jobRun} loaded={jobStatusLoaded} />
            <button
              onClick={triggerJob}
              disabled={buttonDisabled}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium transition-colors
                ${buttonDisabled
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
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Processar reuniões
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

        {/* Search + stats bar */}
        <div className="px-6 pb-3 flex items-center gap-4">
          <div className="relative flex-1 max-w-xs">
            <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Buscar reuniões..."
              className="w-full pl-7 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:ring-1 focus:ring-gray-300 text-gray-700"
            />
          </div>
          <div className="flex items-center gap-3 text-[10px] text-gray-400">
            <span>{withSummary.length} {withSummary.length !== 1 ? "reuniões" : "reunião"}</span>
            {withError.length > 0 && <span className="text-red-400">{withError.length} com erro</span>}
          </div>
        </div>
        {/* Drive folder banner */}
        <a
          href="https://drive.google.com/drive/folders/1pu5QslJaVNs80EI7tnqSrnP5GoLeamA1"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-3 bg-blue-50 border-t border-blue-100 px-6 py-2 hover:bg-blue-100 transition-colors group"
        >
          <svg className="w-4 h-4 text-blue-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <span className="text-xs font-medium text-blue-700 group-hover:text-blue-900">Adicione seus vídeos aqui</span>
          <svg className="w-3 h-3 text-blue-400 ml-1 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </a>
      </header>

      {/* Content */}
      <main className="flex-1 p-6">
        {loading ? (
          <div className="flex items-center justify-center h-48 text-gray-400 text-sm">
            Carregando...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center text-gray-400">
            <svg className="w-10 h-10 mb-3 text-gray-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M3 8a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z" />
            </svg>
            <p className="text-sm">Nenhuma reunião processada</p>
            <p className="text-xs text-gray-300 mt-1">
              Clique em "Processar reuniões" para analisar os arquivos do Google Drive
            </p>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto space-y-4">
            {withSummary.map(m => <MeetingCard key={m.id} meeting={m} />)}
            {withError.length > 0 && (
              <>
                <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold mt-6 mb-2">Com erro</p>
                {withError.map(m => <MeetingCard key={m.id} meeting={m} />)}
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
