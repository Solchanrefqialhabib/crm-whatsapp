import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldBan,
  Search,
  RefreshCcw,
  Download,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { dncAPI, nasabahAPI } from "../services/api";
import { downloadCsv } from "../utils/csv";

const INITIAL_FORM = {
  nomor: "",
  reason: "",
  nasabah_id: "",
};

export default function DncList() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [nasabahList, setNasabahList] = useState([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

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

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [dncRes, nasabahRes] = await Promise.all([
        dncAPI.getAll(debouncedSearch),
        nasabahAPI.getAll(1, 500, ""),
      ]);

      setItems(Array.isArray(dncRes.data?.data) ? dncRes.data.data : []);
      setNasabahList(Array.isArray(nasabahRes.data?.data) ? nasabahRes.data.data : []);
    } catch (apiError) {
      if (handleAuthError(apiError)) {
        return;
      }
      setError(apiError.response?.data?.message || "Gagal memuat data DNC");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, handleAuthError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedNasabah = useMemo(
    () => nasabahList.find((item) => String(item.id) === String(form.nasabah_id)),
    [form.nasabah_id, nasabahList]
  );

  const handleSelectNasabah = (value) => {
    const picked = nasabahList.find((item) => String(item.id) === String(value));
    setForm((prev) => ({
      ...prev,
      nasabah_id: value,
      nomor: picked?.nomor || prev.nomor,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!form.nomor.trim()) {
      setError("Nomor harus diisi");
      return;
    }

    try {
      setSaving(true);

      await dncAPI.create({
        nomor: form.nomor.trim(),
        reason: form.reason.trim(),
      });

      setMessage("Nomor berhasil ditambahkan ke DNC");
      setForm(INITIAL_FORM);
      await loadData();
    } catch (apiError) {
      if (handleAuthError(apiError)) return;
      setError(apiError.response?.data?.message || "Gagal menambahkan DNC");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm("Hapus nomor ini dari DNC?");
    if (!confirmed) return;

    try {
      setDeletingId(id);
      setError("");
      setMessage("");
      await dncAPI.delete(id);
      setMessage("Nomor berhasil dihapus dari DNC");
      await loadData();
    } catch (apiError) {
      if (handleAuthError(apiError)) return;
      setError(apiError.response?.data?.message || "Gagal menghapus DNC");
    } finally {
      setDeletingId(null);
    }
  };

  const handleExportCsv = () => {
    const rows = items.map((item) => ({
      Nomor: item.nomor || "-",
      Alasan: item.reason || "-",
      Dibuat: item.created_at
        ? new Date(item.created_at).toLocaleString("id-ID")
        : "-",
    }));

    downloadCsv(
      `dnc-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Nomor", "Alasan", "Dibuat"],
      rows
    );
  };

  return (
    <div className="space-y-6 w-full">
      <div>
        <h1 className="section-title">DNC / Opt-out List</h1>
        <p className="section-subtitle">
          Nomor dalam daftar ini diblokir dari pengiriman manual, blast, dan follow-up otomatis.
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
          <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
            <ShieldBan size={18} />
          </div>
          <div>
            <h2 className="font-semibold text-slate-900 text-lg">Tambah Nomor ke DNC</h2>
            <p className="text-sm text-slate-500">
              Gunakan untuk nomor yang minta opt-out atau harus diblokir dari pengiriman.
            </p>
          </div>
        </div>

        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-800">
          <div className="flex items-start gap-2">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            <p className="text-sm">
              Pastikan nomor yang masuk DNC memang valid. Ini daftar blokir operasional, bukan tempat parkir nomor bermasalah sembarangan.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 xl:grid-cols-4 gap-3">
            <div className="relative xl:col-span-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                {/* <UserRound size={16} /> */}
              </span>
              <select
                className="select pl-10"
                value={form.nasabah_id}
                onChange={(e) => handleSelectNasabah(e.target.value)}
              >
                <option value="">Pilih dari nasabah (opsional)</option>
                {nasabahList.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nama} - {item.nomor}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative xl:col-span-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                {/* <Phone size={16} /> */}
              </span>
              <input
                className="input pl-10"
                placeholder="Nomor WhatsApp"
                value={form.nomor}
                onChange={(e) => setForm((prev) => ({ ...prev, nomor: e.target.value }))}
              />
            </div>

            <div className="relative xl:col-span-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                {/* <FileText size={16} /> */}
              </span>
              <input
                className="input pl-20"
                placeholder="Alasan opt-out (opsional)"
                value={form.reason}
                onChange={(e) => setForm((prev) => ({ ...prev, reason: e.target.value }))}
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="btn-primary disabled:opacity-50 xl:col-span-1"
            >
              {saving ? "Menyimpan..." : "Tambah DNC"}
            </button>
          </div>
        </form>

        {selectedNasabah && (
          <div className="mt-3 text-sm text-slate-500">
            Nasabah terpilih:
            <span className="font-medium text-slate-700"> {selectedNasabah.nama}</span>
            <span> ({selectedNasabah.nomor})</span>
          </div>
        )}
      </section>

      <section className="panel p-5 md:p-6">
        <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-bold">Daftar DNC</h2>
            <p className="text-sm text-slate-500 mt-1">
              Kelola nomor yang diblokir dari seluruh aktivitas pengiriman.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative min-w-[260px]">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <Search size={16} />
              </span>
              <input
                className="input pl-10"
                placeholder="Cari nomor / alasan"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <button type="button" className="btn-outline" onClick={loadData}>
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
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
          <div className="panel-soft p-4">
            <p className="text-xs text-slate-500">Total DNC</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{items.length}</p>
          </div>

          <div className="panel-soft p-4">
            <p className="text-xs text-rose-700">Nomor Diblokir</p>
            <p className="text-2xl font-bold text-rose-700 mt-1">{items.length}</p>
          </div>

          <div className="panel-soft p-4">
            <p className="text-xs text-slate-500">Hasil Pencarian</p>
            <p className="text-2xl font-bold text-[var(--brand-strong)] mt-1">
              {items.length}
            </p>
          </div>
        </div>

        {loading ? (
          <p className="text-slate-600">Memuat daftar DNC...</p>
        ) : (
          <div className="overflow-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[760px]">
              <thead className="bg-slate-50">
                <tr>
                  <th className="border-b border-slate-200 p-3 text-left">Nomor</th>
                  <th className="border-b border-slate-200 p-3 text-left">Alasan</th>
                  <th className="border-b border-slate-200 p-3 text-left">Dibuat</th>
                  <th className="border-b border-slate-200 p-3 text-left">Aksi</th>
                </tr>
              </thead>

              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="border-b border-slate-100 p-3 font-medium">
                      {item.nomor}
                    </td>

                    <td className="border-b border-slate-100 p-3 text-slate-700">
                      {item.reason || "-"}
                    </td>

                    <td className="border-b border-slate-100 p-3 text-slate-600">
                      {item.created_at
                        ? new Date(item.created_at).toLocaleString("id-ID")
                        : "-"}
                    </td>

                    <td className="border-b border-slate-100 p-3">
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => handleDelete(item.id)}
                        disabled={deletingId === item.id}
                      >
                        <Trash2 size={14} />
                        <span>{deletingId === item.id ? "Menghapus..." : "Hapus"}</span>
                      </button>
                    </td>
                  </tr>
                ))}

                {!items.length && (
                  <tr>
                    <td colSpan="4" className="p-8 text-center text-slate-500">
                      Belum ada data DNC
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
