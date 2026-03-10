import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Send,
  RefreshCcw,
  Download,
  RotateCcw,
  CircleDashed,
  CheckCircle2,
  XCircle,
  Eye,
  AlertTriangle,
} from "lucide-react";
import { nasabahAPI, pesanAPI } from "../services/api";
import { downloadCsv } from "../utils/csv";

const STATUS_OPTIONS = ["", "pending", "sent", "failed", "read"];

export default function LogPengiriman() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [nasabahList, setNasabahList] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
  });
  const [filters, setFilters] = useState({
    status: "",
    nasabah_id: "",
  });
  const [loading, setLoading] = useState(false);
  const [retryingId, setRetryingId] = useState(null);
  const [bulkRetrying, setBulkRetrying] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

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

  const nasabahMap = useMemo(() => {
    const map = new Map();
    nasabahList.forEach((item) => {
      map.set(item.id, item.nama);
    });
    return map;
  }, [nasabahList]);

  const sentCount = useMemo(
    () => items.filter((item) => item.status === "sent").length,
    [items]
  );

  const failedCount = useMemo(
    () => items.filter((item) => item.status === "failed").length,
    [items]
  );

  const pendingCount = useMemo(
    () => items.filter((item) => item.status === "pending").length,
    [items]
  );

  const readCount = useMemo(
    () => items.filter((item) => item.status === "read").length,
    [items]
  );

  const loadNasabah = useCallback(async () => {
    try {
      const res = await nasabahAPI.getAll(1, 500, "");
      setNasabahList(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (apiError) {
      if (handleAuthError(apiError)) return;
      setErrorMessage(apiError.response?.data?.message || "Gagal memuat daftar nasabah");
    }
  }, [handleAuthError]);

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMessage("");

      const res = await pesanAPI.getLogs(
        page,
        20,
        filters.status,
        filters.nasabah_id
      );

      setItems(Array.isArray(res.data?.data) ? res.data.data : []);
      setPagination({
        total: Number(res.data?.pagination?.total || 0),
        totalPages: Number(res.data?.pagination?.totalPages || 1),
      });
    } catch (error) {
      if (handleAuthError(error)) {
        return;
      }
      setErrorMessage(error.response?.data?.message || "Gagal memuat log pengiriman");
    } finally {
      setLoading(false);
    }
  }, [filters.nasabah_id, filters.status, handleAuthError, page]);

  const handleRetry = async (id) => {
    try {
      setRetryingId(id);
      setErrorMessage("");
      setMessage("");

      const res = await pesanAPI.retryLog(id);
      setMessage(res.data?.message || "Retry berhasil");
      await loadLogs();
    } catch (error) {
      if (handleAuthError(error)) return;
      setErrorMessage(error.response?.data?.message || "Retry gagal");
    } finally {
      setRetryingId(null);
    }
  };

  const handleBulkRetry = async () => {
    const failedItems = items.filter((item) => item.status === "failed");

    if (!failedItems.length) {
      setErrorMessage("Tidak ada data failed pada halaman ini");
      return;
    }

    const confirmed = window.confirm(
      `Retry ${failedItems.length} log failed pada halaman ini?`
    );
    if (!confirmed) return;

    try {
      setBulkRetrying(true);
      setErrorMessage("");
      setMessage("");

      let successCount = 0;

      for (const log of failedItems) {
        try {
          await pesanAPI.retryLog(log.id);
          successCount += 1;
        } catch {
          // lanjut retry sisanya
        }
      }

      setMessage(`Bulk retry selesai. Berhasil: ${successCount}/${failedItems.length}`);
      await loadLogs();
    } catch (error) {
      if (handleAuthError(error)) return;
      setErrorMessage(error.response?.data?.message || "Bulk retry gagal");
    } finally {
      setBulkRetrying(false);
    }
  };

  const handleExportCsv = () => {
    const rows = items.map((item) => ({
      Waktu: toLocaleDate(item.created_at),
      Nasabah: nasabahMap.get(item.nasabah_id) || "-",
      Nomor: item.nomor || "-",
      Pesan: item.pesan || "-",
      Status: item.status || "-",
      Device: item.device_id || "-",
      Error: item.error_message || item.error || "-",
    }));

    downloadCsv(
      `log-pengiriman-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Waktu", "Nasabah", "Nomor", "Pesan", "Status", "Device", "Error"],
      rows
    );
  };

  useEffect(() => {
    loadNasabah();
  }, [loadNasabah]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const applyFilters = () => {
    if (page === 1) {
      loadLogs();
      return;
    }
    setPage(1);
  };

  const toLocaleDate = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return dateString;
    return date.toLocaleString("id-ID");
  };

  const statusBadgeClass = (status) => {
    switch (status) {
      case "sent":
        return "bg-emerald-100 text-emerald-700";
      case "failed":
        return "bg-rose-100 text-rose-700";
      case "pending":
        return "bg-amber-100 text-amber-700";
      case "read":
        return "bg-blue-100 text-blue-700";
      default:
        return "bg-slate-100 text-slate-700";
    }
  };

  const statusIcon = (status) => {
    switch (status) {
      case "sent":
        return <CheckCircle2 size={14} />;
      case "failed":
        return <XCircle size={14} />;
      case "pending":
        return <CircleDashed size={14} />;
      case "read":
        return <Eye size={14} />;
      default:
        return <AlertTriangle size={14} />;
    }
  };

  return (
    <div className="space-y-6 w-full">
      <div>
        <h1 className="section-title">Log Pengiriman</h1>
        <p className="section-subtitle">
          Pantau histori pengiriman, identifikasi gagal kirim, dan lakukan retry cepat.
        </p>
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">
          {errorMessage}
        </div>
      )}

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-700">
          {message}
        </div>
      )}

      <section className="panel p-5 md:p-6">
        <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-strong)] flex items-center justify-center">
              <Send size={18} />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Filter & Aksi</h2>
              <p className="text-sm text-slate-500">
                Saring log dan jalankan aksi cepat dari satu panel.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={loadLogs} className="btn-outline">
              <RefreshCcw size={14} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              className="btn-outline"
              onClick={handleExportCsv}
              disabled={!items.length}
            >
              <Download size={14} />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              className="btn-primary disabled:opacity-50"
              onClick={handleBulkRetry}
              disabled={bulkRetrying}
            >
              <RotateCcw size={14} />
              <span>{bulkRetrying ? "Bulk Retry..." : "Retry Semua Failed"}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select
            className="select"
            value={filters.status}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, status: e.target.value }))
            }
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status || "all"} value={status}>
                {status ? `Status: ${status}` : "Semua Status"}
              </option>
            ))}
          </select>

          <select
            className="select"
            value={filters.nasabah_id}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, nasabah_id: e.target.value }))
            }
          >
            <option value="">Semua Nasabah</option>
            {nasabahList.map((nasabah) => (
              <option key={nasabah.id} value={nasabah.id}>
                {nasabah.nama} - {nasabah.nomor}
              </option>
            ))}
          </select>

          <button type="button" onClick={applyFilters} className="btn-primary">
            Terapkan Filter
          </button>

          <div className="panel-soft px-4 py-3 flex items-center justify-between">
            <span className="text-sm text-slate-500">Total Log</span>
            <span className="font-bold text-slate-900">{pagination.total}</span>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="panel p-4">
          <p className="text-xs text-emerald-700">Sent</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{sentCount}</p>
        </div>

        <div className="panel p-4">
          <p className="text-xs text-rose-700">Failed</p>
          <p className="text-2xl font-bold text-rose-700 mt-1">{failedCount}</p>
        </div>

        <div className="panel p-4">
          <p className="text-xs text-amber-700">Pending</p>
          <p className="text-2xl font-bold text-amber-700 mt-1">{pendingCount}</p>
        </div>

        <div className="panel p-4">
          <p className="text-xs text-blue-700">Read</p>
          <p className="text-2xl font-bold text-blue-700 mt-1">{readCount}</p>
        </div>
      </section>

      <section className="panel p-5 md:p-6">
        <div className="overflow-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[1100px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="border-b border-slate-200 p-3 text-left">Waktu</th>
                <th className="border-b border-slate-200 p-3 text-left">Nasabah</th>
                <th className="border-b border-slate-200 p-3 text-left">Nomor</th>
                <th className="border-b border-slate-200 p-3 text-left">Pesan</th>
                <th className="border-b border-slate-200 p-3 text-left">Status</th>
                <th className="border-b border-slate-200 p-3 text-left">Device</th>
                <th className="border-b border-slate-200 p-3 text-left">Error</th>
                <th className="border-b border-slate-200 p-3 text-left">Aksi</th>
              </tr>
            </thead>

            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="border-b border-slate-100 p-3 text-sm">
                    {toLocaleDate(item.created_at)}
                  </td>

                  <td className="border-b border-slate-100 p-3 font-medium">
                    {nasabahMap.get(item.nasabah_id) || "-"}
                  </td>

                  <td className="border-b border-slate-100 p-3 text-slate-700">
                    {item.nomor}
                  </td>

                  <td className="border-b border-slate-100 p-3">
                    <div className="max-w-[360px] truncate text-slate-700">
                      {item.pesan}
                    </div>
                  </td>

                  <td className="border-b border-slate-100 p-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ${statusBadgeClass(
                        item.status
                      )}`}
                    >
                      {statusIcon(item.status)}
                      <span>{item.status}</span>
                    </span>
                  </td>

                  <td className="border-b border-slate-100 p-3 text-sm text-slate-600">
                    {item.device_id || "-"}
                  </td>

                  <td className="border-b border-slate-100 p-3 text-sm">
                    {item.error_message || item.error ? (
                      <span className="text-rose-600">
                        {item.error_message || item.error}
                      </span>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>

                  <td className="border-b border-slate-100 p-3">
                    {item.status === "failed" ? (
                      <button
                        type="button"
                        className="btn-outline"
                        onClick={() => handleRetry(item.id)}
                        disabled={retryingId === item.id}
                      >
                        <RotateCcw size={14} />
                        <span>{retryingId === item.id ? "Retry..." : "Retry"}</span>
                      </button>
                    ) : (
                      <span className="text-slate-400 text-sm">-</span>
                    )}
                  </td>
                </tr>
              ))}

              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-slate-500">
                    Belum ada log pengiriman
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
