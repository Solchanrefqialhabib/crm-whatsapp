import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  RefreshCcw,
  Download,
  Database,
  MessageSquareText,
  LayoutTemplate,
  Smartphone,
  ServerCog,
  ShieldCheck,
  ShieldAlert,
  TimerReset,
  UserRound,
} from "lucide-react";
import { monitoringAPI } from "../services/api";
import { downloadCsv } from "../utils/csv";

export default function Monitoring() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [health, setHealth] = useState(null);
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const refreshInProgressRef = useRef(false);

  const handleAuthError = useCallback(
    (apiError) => {
      if (apiError.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
        return true;
      }
      if (apiError.response?.status === 403) {
        navigate("/dashboard");
        return true;
      }
      return false;
    },
    [navigate]
  );

  const loadOverview = useCallback(async () => {
    const [overviewRes, healthRes] = await Promise.all([
      monitoringAPI.getOverview(),
      monitoringAPI.getHealth(),
    ]);
    setOverview(overviewRes.data?.data || null);
    setHealth(healthRes.data?.data || null);
  }, []);

  const loadLogs = useCallback(async () => {
    const res = await monitoringAPI.getAuditLogs(page, 20);
    setLogs(Array.isArray(res.data?.data) ? res.data.data : []);
    setPagination({
      totalPages: Number(res.data?.pagination?.totalPages || 1),
      total: Number(res.data?.pagination?.total || 0),
    });
  }, [page]);

  useEffect(() => {
    const run = async () => {
      try {
        setLoading(true);
        setError("");
        await Promise.all([loadOverview(), loadLogs()]);
      } catch (apiError) {
        if (handleAuthError(apiError)) {
          return;
        }
        setError(apiError.response?.data?.message || "Gagal memuat monitoring");
      } finally {
        setLoading(false);
      }
    };

    run();
  }, [loadLogs, loadOverview, navigate]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = setInterval(() => {
      if (refreshInProgressRef.current) return;
      refreshInProgressRef.current = true;
      Promise.all([loadOverview(), loadLogs()]).catch(() => {
        // ignore periodic refresh errors
      }).finally(() => {
        refreshInProgressRef.current = false;
      });
    }, 15000);
    return () => clearInterval(timer);
  }, [autoRefresh, loadLogs, loadOverview]);

  const handleRefresh = async () => {
    try {
      setLoading(true);
      setError("");
      await Promise.all([loadOverview(), loadLogs()]);
    } catch (apiError) {
      if (handleAuthError(apiError)) return;
      setError(apiError.response?.data?.message || "Gagal refresh monitoring");
    } finally {
      setLoading(false);
    }
  };

  const handleExportAuditCsv = () => {
    const rows = logs.map((log) => ({
      Waktu: log.created_at ? new Date(log.created_at).toLocaleString("id-ID") : "-",
      User: log.username || "system",
      Role: log.role || "-",
      Aksi: log.action || "-",
      Endpoint: log.endpoint || "-",
      Status: log.status_code || "-",
      DurasiMs: log.response_ms || 0,
    }));

    downloadCsv(
      `audit-log-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Waktu", "User", "Role", "Aksi", "Endpoint", "Status", "DurasiMs"],
      rows
    );
  };

  const avgResponseMs = useMemo(() => {
    if (!logs.length) return 0;
    const total = logs.reduce((sum, log) => sum + Number(log.response_ms || 0), 0);
    return Math.round(total / logs.length);
  }, [logs]);

  const errorCount = useMemo(() => {
    return logs.filter((log) => Number(log.status_code || 0) >= 400).length;
  }, [logs]);

  const safeOverview = useMemo(() => {
    return {
      totals: {
        nasabah: Number(overview?.totals?.nasabah || 0),
        template: Number(overview?.totals?.template || 0),
        pesan: {
          sent: Number(overview?.totals?.pesan?.sent || 0),
          failed: Number(overview?.totals?.pesan?.failed || 0),
        },
      },
      devices: {
        ready: Number(overview?.devices?.ready || 0),
      },
      redisEnabled: Boolean(overview?.redisEnabled),
    };
  }, [overview]);

  const healthBadgeClass =
    health?.overall === "healthy"
      ? "bg-emerald-100 text-emerald-700"
      : "bg-amber-100 text-amber-700";

  const statusCodeClass = (statusCode) => {
    const code = Number(statusCode || 0);
    if (code >= 500) return "bg-rose-100 text-rose-700";
    if (code >= 400) return "bg-amber-100 text-amber-700";
    if (code >= 200) return "bg-emerald-100 text-emerald-700";
    return "bg-slate-100 text-slate-700";
  };

  return (
    <div className="space-y-6 w-full">
      <div>
        <h1 className="section-title">Monitoring & Audit</h1>
        <p className="section-subtitle">
          Pantau kesehatan sistem, performa layanan, dan jejak aktivitas pengguna.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">
          {error}
        </div>
      )}

      <section className="panel p-5 md:p-6">
        <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-strong)] flex items-center justify-center">
              <Activity size={18} />
            </div>
            <div>
              <h2 className="text-lg font-semibold">System Overview</h2>
              <p className="text-sm text-slate-500">
                Ringkasan status layanan utama dan beban operasional.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-outline" onClick={handleRefresh}>
              <RefreshCcw size={14} />
              <span>Refresh</span>
            </button>

            <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
              />
              Auto refresh 15s
            </label>
          </div>
        </div>

        {!overview || loading ? (
          <p className="text-slate-600">Memuat overview...</p>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
              <div className="panel-soft p-4">
                <div className="flex items-center gap-2 text-slate-500">
                  <UserRound size={14} />
                  <span className="text-xs">Nasabah</span>
                </div>
                <p className="text-2xl font-bold mt-2">{safeOverview.totals.nasabah}</p>
              </div>

              <div className="panel-soft p-4">
                <div className="flex items-center gap-2 text-slate-500">
                  <LayoutTemplate size={14} />
                  <span className="text-xs">Template</span>
                </div>
                <p className="text-2xl font-bold mt-2">{safeOverview.totals.template}</p>
              </div>

              <div className="panel-soft p-4">
                <div className="flex items-center gap-2 text-emerald-700">
                  <MessageSquareText size={14} />
                  <span className="text-xs">Pesan Sent</span>
                </div>
                <p className="text-2xl font-bold text-emerald-700 mt-2">
                  {safeOverview.totals.pesan.sent}
                </p>
              </div>

              <div className="panel-soft p-4">
                <div className="flex items-center gap-2 text-rose-700">
                  <MessageSquareText size={14} />
                  <span className="text-xs">Pesan Failed</span>
                </div>
                <p className="text-2xl font-bold text-rose-700 mt-2">
                  {safeOverview.totals.pesan.failed}
                </p>
              </div>

              <div className="panel-soft p-4">
                <div className="flex items-center gap-2 text-slate-500">
                  <Smartphone size={14} />
                  <span className="text-xs">Device Ready</span>
                </div>
                <p className="text-2xl font-bold mt-2">{safeOverview.devices.ready}</p>
              </div>

              <div className="panel-soft p-4">
                <div className="flex items-center gap-2 text-slate-500">
                  <Database size={14} />
                  <span className="text-xs">Redis</span>
                </div>
                <p
                  className={`text-sm font-semibold mt-3 ${
                    safeOverview.redisEnabled ? "text-emerald-600" : "text-amber-600"
                  }`}
                >
                  {safeOverview.redisEnabled ? "Enabled" : "Disabled"}
                </p>
              </div>

              <div className="panel-soft p-4">
                <div className="flex items-center gap-2 text-slate-500">
                  <ServerCog size={14} />
                  <span className="text-xs">Health</span>
                </div>
                <div className="mt-3">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${healthBadgeClass}`}>
                    {health?.overall || "-"}
                  </span>
                </div>
              </div>

              <div className="panel-soft p-4">
                <div className="flex items-center gap-2 text-slate-500">
                  <ShieldCheck size={14} />
                  <span className="text-xs">DB / Redis / WA</span>
                </div>
                <p className="text-xs mt-3 leading-relaxed text-slate-600">
                  {health?.database || "-"} / {health?.redis || "-"} / {health?.whatsapp || "-"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-slate-500">Audit log halaman ini</p>
                <p className="text-2xl font-bold mt-2">{logs.length}</p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-slate-500">Rata-rata durasi</p>
                <p className="text-2xl font-bold mt-2 text-[var(--brand-strong)]">
                  {avgResponseMs} ms
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-slate-500">HTTP error halaman ini</p>
                <p className="text-2xl font-bold mt-2 text-rose-700">{errorCount}</p>
              </div>
            </div>
          </>
        )}
      </section>

      <section className="panel p-5 md:p-6">
        <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-bold">Audit Log</h2>
            <p className="text-sm text-slate-500 mt-1">
              Jejak aktivitas user dan respons endpoint sistem.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="panel-soft px-3 py-2 text-sm">
              Total: <span className="font-bold">{pagination.total}</span>
            </div>

            <button type="button" className="btn-outline" onClick={handleRefresh}>
              <RefreshCcw size={14} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              className="btn-outline"
              onClick={handleExportAuditCsv}
              disabled={!logs.length}
            >
              <Download size={14} />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="overflow-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[1100px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="border-b border-slate-200 p-3 text-left">Waktu</th>
                <th className="border-b border-slate-200 p-3 text-left">User</th>
                <th className="border-b border-slate-200 p-3 text-left">Aksi</th>
                <th className="border-b border-slate-200 p-3 text-left">Endpoint</th>
                <th className="border-b border-slate-200 p-3 text-left">Status</th>
                <th className="border-b border-slate-200 p-3 text-left">Durasi</th>
              </tr>
            </thead>

            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="border-b border-slate-100 p-3 text-sm">
                    {new Date(log.created_at).toLocaleString("id-ID")}
                  </td>

                  <td className="border-b border-slate-100 p-3">
                    <div className="flex flex-col">
                      <span className="font-medium">{log.username || "system"}</span>
                      <span className="text-xs text-slate-500">{log.role || "-"}</span>
                    </div>
                  </td>

                  <td className="border-b border-slate-100 p-3 font-medium">
                    {log.action}
                  </td>

                  <td className="border-b border-slate-100 p-3 text-sm text-slate-600">
                    {log.endpoint}
                  </td>

                  <td className="border-b border-slate-100 p-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusCodeClass(
                        log.status_code
                      )}`}
                    >
                      {log.status_code}
                    </span>
                  </td>

                  <td className="border-b border-slate-100 p-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                        Number(log.response_ms || 0) > 1000
                          ? "bg-rose-100 text-rose-700"
                          : Number(log.response_ms || 0) > 500
                          ? "bg-amber-100 text-amber-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      <TimerReset size={12} className="mr-1" />
                      {log.response_ms || 0} ms
                    </span>
                  </td>
                </tr>
              ))}

              {!loading && logs.length === 0 && (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-slate-500">
                    Belum ada audit log
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-end gap-2 mt-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((prev) => prev - 1)}
            className="btn-outline disabled:opacity-50"
          >
            Prev
          </button>

          <span className="text-sm text-slate-600">
            Halaman {page} / {pagination.totalPages || 1}
          </span>

          <button
            type="button"
            disabled={page >= (pagination.totalPages || 1)}
            onClick={() => setPage((prev) => prev + 1)}
            className="btn-outline disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </section>
    </div>
  );
}
