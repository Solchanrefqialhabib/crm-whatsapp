import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  HandCoins,
  Search,
  Pencil,
  Trash2,
  RefreshCcw,
  Download,
  RotateCcw,
  CheckCircle2,
  CircleDashed,
  XCircle,
  BadgeCheck,
  CalendarDays,
  UserRound,
  FileText,
} from "lucide-react";
import { janjiBayarAPI, nasabahAPI } from "../services/api";
import { downloadCsv } from "../utils/csv";

const INITIAL_FORM = {
  nasabah_id: "",
  tanggal_janji: "",
  status: "pending",
  catatan: "",
};

const STATUS_OPTIONS = ["pending", "confirmed", "done", "failed"];

export default function JanjiBayar() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [nasabahList, setNasabahList] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [followupStatus, setFollowupStatus] = useState("");
  const [followupItems, setFollowupItems] = useState([]);
  const [retryingFollowupId, setRetryingFollowupId] = useState(null);
  const [followupAutoRefresh, setFollowupAutoRefresh] = useState(true);
  const [followupPage, setFollowupPage] = useState(1);
  const [followupPagination, setFollowupPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const loadInitial = useCallback(async () => {
    try {
      setLoading(true);
      const [janjiRes, nasabahRes] = await Promise.all([
        janjiBayarAPI.getAll(1, 200, statusFilter, ""),
        nasabahAPI.getAll(1, 500, ""),
      ]);

      setItems(Array.isArray(janjiRes.data?.data) ? janjiRes.data.data : []);
      setNasabahList(Array.isArray(nasabahRes.data?.data) ? nasabahRes.data.data : []);
    } catch (apiError) {
      if (apiError.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
        return;
      }
      setError(apiError.response?.data?.message || "Gagal memuat data janji bayar");
    } finally {
      setLoading(false);
    }
  }, [navigate, statusFilter]);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const loadFollowupLogs = useCallback(async () => {
    try {
      const res = await janjiBayarAPI.getFollowupLogs(followupPage, 10, followupStatus);
      setFollowupItems(Array.isArray(res.data?.data) ? res.data.data : []);
      setFollowupPagination({
        page: Number(res.data?.pagination?.page || followupPage),
        limit: Number(res.data?.pagination?.limit || 10),
        total: Number(res.data?.pagination?.total || 0),
        totalPages: Number(res.data?.pagination?.totalPages || 1),
      });
    } catch (apiError) {
      if (apiError.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
        return;
      }
      setError(apiError.response?.data?.message || "Gagal memuat log follow-up");
    }
  }, [followupPage, followupStatus, navigate]);

  useEffect(() => {
    loadFollowupLogs();
  }, [loadFollowupLogs]);

  useEffect(() => {
    if (!followupAutoRefresh) return undefined;
    const timer = setInterval(() => {
      loadFollowupLogs();
    }, 20000);
    return () => clearInterval(timer);
  }, [followupAutoRefresh, loadFollowupLogs]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, search]);

  useEffect(() => {
    setFollowupPage(1);
  }, [followupStatus]);

  const nasabahMap = useMemo(() => {
    const map = new Map();
    nasabahList.forEach((n) => map.set(n.id, n));
    return map;
  }, [nasabahList]);

  const statusCount = useMemo(() => {
    const result = {
      all: items.length,
      pending: 0,
      confirmed: 0,
      done: 0,
      failed: 0,
    };

    items.forEach((item) => {
      const key = String(item.status || "").toLowerCase();
      if (key in result) result[key] += 1;
    });

    return result;
  }, [items]);

  const filteredItems = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return items;

    return items.filter((item) => {
      const nasabah = nasabahMap.get(item.nasabah_id);
      const haystack = [
        item.nasabah_nama,
        item.nasabah_nomor,
        nasabah?.nama,
        nasabah?.nomor,
        item.status,
        item.catatan,
      ]
        .map((value) => String(value || "").toLowerCase())
        .join(" ");
      return haystack.includes(keyword);
    });
  }, [items, nasabahMap, search]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));

  const pagedItems = useMemo(() => {
    const safePage = Math.max(1, Math.min(page, totalPages));
    const start = (safePage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, page, totalPages]);

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditingId(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!form.nasabah_id) {
      setError("Pilih nasabah terlebih dahulu");
      return;
    }

    try {
      if (editingId) {
        await janjiBayarAPI.update(editingId, {
          nasabah_id: Number(form.nasabah_id),
          tanggal_janji: form.tanggal_janji || null,
          status: form.status,
          catatan: form.catatan,
        });
        setMessage("Janji bayar berhasil diperbarui");
      } else {
        await janjiBayarAPI.create({
          nasabah_id: Number(form.nasabah_id),
          tanggal_janji: form.tanggal_janji || null,
          status: form.status,
          catatan: form.catatan,
        });
        setMessage("Janji bayar berhasil dibuat");
      }

      resetForm();
      await loadInitial();
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Gagal menyimpan janji bayar");
    }
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setForm({
      nasabah_id: String(item.nasabah_id),
      tanggal_janji: item.tanggal_janji ? String(item.tanggal_janji).slice(0, 10) : "",
      status: item.status || "pending",
      catatan: item.catatan || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm("Hapus data janji bayar ini?");
    if (!confirmed) return;

    try {
      setDeletingId(id);
      await janjiBayarAPI.delete(id);
      setMessage("Janji bayar berhasil dihapus");
      await loadInitial();
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Gagal menghapus janji bayar");
    } finally {
      setDeletingId(null);
    }
  };

  const handleRetryFollowup = async (id) => {
    try {
      setRetryingFollowupId(id);
      setError("");
      setMessage("");
      const res = await janjiBayarAPI.retryFollowupLog(id);
      setMessage(res.data?.message || "Retry follow-up berhasil");
      await loadFollowupLogs();
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Retry follow-up gagal");
    } finally {
      setRetryingFollowupId(null);
    }
  };

  const handleExportFollowupCsv = () => {
    const rows = followupItems.map((item) => ({
      Waktu: item.sent_at ? new Date(item.sent_at).toLocaleString("id-ID") : "-",
      Nasabah: item.nasabah_nama || "-",
      Nomor: item.nasabah_nomor || "-",
      Jenis: item.followup_type || "-",
      Status: item.status || "-",
      Attempt: item.attempts || 1,
      Error: item.error_message || "-",
    }));

    downloadCsv(
      `janji-followup-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Waktu", "Nasabah", "Nomor", "Jenis", "Status", "Attempt", "Error"],
      rows
    );
  };

  const janjiStatusBadge = (status) => {
    if (status === "done") return "bg-emerald-100 text-emerald-700";
    if (status === "confirmed") return "bg-blue-100 text-blue-700";
    if (status === "failed") return "bg-rose-100 text-rose-700";
    return "bg-amber-100 text-amber-700";
  };

  const janjiStatusIcon = (status) => {
    if (status === "done") return <CheckCircle2 size={14} />;
    if (status === "confirmed") return <BadgeCheck size={14} />;
    if (status === "failed") return <XCircle size={14} />;
    return <CircleDashed size={14} />;
  };

  return (
    <div className="space-y-6 w-full">
      <div>
        <h1 className="section-title">Janji Bayar</h1>
        <p className="section-subtitle">
          Catat komitmen pembayaran nasabah dan pantau progres follow-up otomatis.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-700">
          {message}
        </div>
      )}

      <section className="panel p-5 md:p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-strong)] flex items-center justify-center">
            <HandCoins size={18} />
          </div>
          <div>
            <h2 className="font-semibold text-slate-900 text-lg">
              {editingId ? "Edit Janji Bayar" : "Input Janji Bayar"}
            </h2>
            <p className="text-sm text-slate-500">
              Simpan komitmen pembayaran dan catatan tindak lanjut.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-3">
            <div className="relative lg:col-span-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <UserRound size={1} />
              </span>
              <select
                className="select pl-10"
                value={form.nasabah_id}
                onChange={(e) => setForm({ ...form, nasabah_id: e.target.value })}
              >
                <option value="">Pilih Nasabah</option>
                {nasabahList.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.nama} - {n.nomor}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative lg:col-span-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <CalendarDays size={1} />
              </span>
              <input
                type="date"
                className="input pl-10"
                value={form.tanggal_janji}
                onChange={(e) => setForm({ ...form, tanggal_janji: e.target.value })}
              />
            </div>

            <select
              className="select lg:col-span-1"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            <button type="submit" className="btn-primary lg:col-span-1">
              {editingId ? "Update Janji" : "Simpan Janji"}
            </button>
          </div>

          <div className="relative">
            <span className="absolute left-3 top-4 text-slate-400">
              <FileText size={1} />
            </span>
            <textarea
              className="textarea pl-10 min-h-[120px]"
              placeholder="Catatan"
              value={form.catatan}
              onChange={(e) => setForm({ ...form, catatan: e.target.value })}
            />
          </div>

          {editingId && (
            <button type="button" className="btn-outline" onClick={resetForm}>
              Batal Edit
            </button>
          )}
        </form>
      </section>

      <section className="panel p-5 md:p-6">
        <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-bold">Daftar Janji Bayar</h2>
            <p className="text-sm text-slate-500 mt-1">
              Cari dan pantau status komitmen pembayaran nasabah.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 xl:w-auto">
            <div className="relative min-w-[260px]">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <Search size={1} />
              </span>
              <input
                className="input pl-10"
                placeholder="Cari nama / nomor / catatan"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="select min-w-[180px]"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Semua status</option>
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
          <div className="panel-soft p-4">
            <p className="text-xs text-slate-500">Total</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{statusCount.all}</p>
          </div>
          <div className="panel-soft p-4">
            <p className="text-xs text-amber-700">Pending</p>
            <p className="text-2xl font-bold text-amber-700 mt-1">{statusCount.pending}</p>
          </div>
          <div className="panel-soft p-4">
            <p className="text-xs text-blue-700">Confirmed</p>
            <p className="text-2xl font-bold text-blue-700 mt-1">{statusCount.confirmed}</p>
          </div>
          <div className="panel-soft p-4">
            <p className="text-xs text-emerald-700">Done</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">{statusCount.done}</p>
          </div>
          <div className="panel-soft p-4">
            <p className="text-xs text-rose-700">Failed</p>
            <p className="text-2xl font-bold text-rose-700 mt-1">{statusCount.failed}</p>
          </div>
        </div>

        {loading ? (
          <p className="text-slate-600">Memuat data...</p>
        ) : (
          <div className="overflow-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[980px]">
              <thead className="bg-slate-50">
                <tr>
                  <th className="border-b border-slate-200 p-3 text-left">Nasabah</th>
                  <th className="border-b border-slate-200 p-3 text-left">Nomor</th>
                  <th className="border-b border-slate-200 p-3 text-left">Tanggal Janji</th>
                  <th className="border-b border-slate-200 p-3 text-left">Status</th>
                  <th className="border-b border-slate-200 p-3 text-left">Catatan</th>
                  <th className="border-b border-slate-200 p-3 text-left">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {pagedItems.map((item) => {
                  const nasabah = nasabahMap.get(item.nasabah_id);

                  return (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="border-b border-slate-100 p-3 font-medium">
                        {item.nasabah_nama || nasabah?.nama || "-"}
                      </td>

                      <td className="border-b border-slate-100 p-3 text-slate-600">
                        {item.nasabah_nomor || nasabah?.nomor || "-"}
                      </td>

                      <td className="border-b border-slate-100 p-3">
                        {item.tanggal_janji
                          ? new Date(item.tanggal_janji).toLocaleDateString("id-ID")
                          : "-"}
                      </td>

                      <td className="border-b border-slate-100 p-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ${janjiStatusBadge(
                            item.status
                          )}`}
                        >
                          {janjiStatusIcon(item.status)}
                          <span>{item.status}</span>
                        </span>
                      </td>

                      <td className="border-b border-slate-100 p-3 text-slate-700">
                        {item.catatan || "-"}
                      </td>

                      <td className="border-b border-slate-100 p-3">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => startEdit(item)}
                          >
                            <Pencil size={14} />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            className="btn-danger"
                            onClick={() => handleDelete(item.id)}
                            disabled={deletingId === item.id}
                          >
                            <Trash2 size={14} />
                            <span>{deletingId === item.id ? "Hapus..." : "Hapus"}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {!pagedItems.length && (
                  <tr>
                    <td colSpan="6" className="p-8 text-center text-slate-500">
                      Data janji bayar tidak ditemukan
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-sm text-slate-500">
            Menampilkan {pagedItems.length} dari {filteredItems.length} data
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn-outline"
              disabled={page <= 1}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            >
              Sebelumnya
            </button>

            <span className="text-sm text-slate-600">
              Halaman {Math.min(page, totalPages)} / {totalPages}
            </span>

            <button
              type="button"
              className="btn-outline"
              disabled={page >= totalPages}
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            >
              Berikutnya
            </button>
          </div>
        </div>
      </section>

      <section className="panel p-5 md:p-6">
        <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-bold">Log Follow-up Otomatis Janji Bayar</h2>
            <p className="text-sm text-slate-500 mt-1">
              Pantau follow-up otomatis, retry gagal kirim, dan ekspor log.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
            <select
              className="select min-w-[180px]"
              value={followupStatus}
              onChange={(e) => setFollowupStatus(e.target.value)}
            >
              <option value="">Semua status</option>
              <option value="sent">sent</option>
              <option value="failed">failed</option>
            </select>

            <button type="button" className="btn-outline" onClick={loadFollowupLogs}>
              <RefreshCcw size={14} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              className="btn-outline"
              onClick={handleExportFollowupCsv}
              disabled={!followupItems.length}
            >
              <Download size={14} />
              <span>Export CSV</span>
            </button>

            <label className="inline-flex items-center gap-2 text-sm text-slate-600 px-2">
              <input
                type="checkbox"
                checked={followupAutoRefresh}
                onChange={(e) => setFollowupAutoRefresh(e.target.checked)}
              />
              Auto refresh 20s
            </label>
          </div>
        </div>

        <div className="overflow-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[980px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="border-b border-slate-200 p-3 text-left">Waktu</th>
                <th className="border-b border-slate-200 p-3 text-left">Nasabah</th>
                <th className="border-b border-slate-200 p-3 text-left">Nomor</th>
                <th className="border-b border-slate-200 p-3 text-left">Jenis</th>
                <th className="border-b border-slate-200 p-3 text-left">Status</th>
                <th className="border-b border-slate-200 p-3 text-left">Attempt</th>
                <th className="border-b border-slate-200 p-3 text-left">Error</th>
                <th className="border-b border-slate-200 p-3 text-left">Aksi</th>
              </tr>
            </thead>

            <tbody>
              {followupItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="border-b border-slate-100 p-3">
                    {item.sent_at ? new Date(item.sent_at).toLocaleString("id-ID") : "-"}
                  </td>

                  <td className="border-b border-slate-100 p-3 font-medium">
                    {item.nasabah_nama || "-"}
                  </td>

                  <td className="border-b border-slate-100 p-3 text-slate-600">
                    {item.nasabah_nomor || "-"}
                  </td>

                  <td className="border-b border-slate-100 p-3">
                    {item.followup_type}
                  </td>

                  <td className="border-b border-slate-100 p-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs ${
                        item.status === "sent"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-rose-100 text-rose-700"
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>

                  <td className="border-b border-slate-100 p-3">
                    {item.attempts || 1}
                  </td>

                  <td className="border-b border-slate-100 p-3 text-sm text-slate-600">
                    {item.error_message || "-"}
                  </td>

                  <td className="border-b border-slate-100 p-3">
                    {item.status === "failed" && Number(item.attempts || 0) < 3 ? (
                      <button
                        type="button"
                        className="btn-outline"
                        onClick={() => handleRetryFollowup(item.id)}
                        disabled={retryingFollowupId === item.id}
                      >
                        <RotateCcw size={14} />
                        <span>
                          {retryingFollowupId === item.id ? "Retry..." : "Retry"}
                        </span>
                      </button>
                    ) : (
                      <span className="text-sm text-slate-400">-</span>
                    )}
                  </td>
                </tr>
              ))}

              {!followupItems.length && (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-slate-500">
                    Belum ada log follow-up
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-sm text-slate-500">
            Total log: {followupPagination.total}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn-outline"
              disabled={followupPagination.page <= 1}
              onClick={() => setFollowupPage((prev) => Math.max(1, prev - 1))}
            >
              Sebelumnya
            </button>

            <span className="text-sm text-slate-600">
              Halaman {followupPagination.page} / {followupPagination.totalPages}
            </span>

            <button
              type="button"
              className="btn-outline"
              disabled={followupPagination.page >= followupPagination.totalPages}
              onClick={() =>
                setFollowupPage((prev) =>
                  Math.min(followupPagination.totalPages, prev + 1)
                )
              }
            >
              Berikutnya
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}