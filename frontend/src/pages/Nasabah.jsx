import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Pencil, Trash2, Search, Download, Users } from "lucide-react";
import api from "../services/api";
import { downloadCsv } from "../utils/csv";

const INITIAL_FORM = {
  nama: "",
  nomor: "",
  tagihan: "",
  status: "aktif",
  catatan: "",
};

export default function Nasabah() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchNasabah = useCallback(async () => {
    try {
      const res = await api.get("/nasabah");
      const nasabah = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
        ? res.data
        : [];
      setItems(nasabah);
    } catch (apiError) {
      if (apiError.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
        return;
      }
      setError(apiError.response?.data?.message || "Gagal ambil data nasabah");
    }
  }, [navigate]);

  useEffect(() => {
    fetchNasabah();
  }, [fetchNasabah]);

  const filteredItems = useMemo(() => {
    const key = search.trim().toLowerCase();

    return items.filter((item) => {
      const matchKeyword =
        !key ||
        String(item.nama || "").toLowerCase().includes(key) ||
        String(item.nomor || "").includes(key);

      const matchStatus = !statusFilter || item.status === statusFilter;

      return matchKeyword && matchStatus;
    });
  }, [items, search, statusFilter]);

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditingId(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    const normalizedNomor = form.nomor.trim().replace(/\D/g, "");
    const payload = {
      nama: form.nama.trim(),
      nomor: normalizedNomor,
      tagihan: Number(form.tagihan) || 0,
      status: form.status,
      catatan: form.catatan.trim(),
    };

    if (!payload.nama || !payload.nomor) {
      setError("Nama dan nomor wajib diisi");
      return;
    }

    try {
      setLoading(true);

      if (editingId) {
        await api.put(`/nasabah/${editingId}`, payload);
        setMessage("Data nasabah berhasil diperbarui");
      } else {
        await api.post("/nasabah", payload);
        setMessage("Nasabah baru berhasil ditambahkan");
      }

      resetForm();
      await fetchNasabah();
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Gagal simpan nasabah");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    const ok = window.confirm("Hapus data nasabah ini?");
    if (!ok) return;

    try {
      setDeletingId(id);
      setError("");
      setMessage("");
      await api.delete(`/nasabah/${id}`);
      setMessage("Nasabah berhasil dihapus");
      await fetchNasabah();
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Gagal hapus nasabah");
    } finally {
      setDeletingId(null);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setForm({
      nama: item.nama || "",
      nomor: item.nomor || "",
      tagihan: String(item.tagihan ?? ""),
      status: item.status || "aktif",
      catatan: item.catatan || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleExportCsv = () => {
    const rows = filteredItems.map((item) => ({
      Nama: item.nama || "-",
      Nomor: item.nomor || "-",
      Tagihan: Number(item.tagihan || 0).toLocaleString("id-ID"),
      Status: item.status || "-",
      Catatan: item.catatan || "-",
    }));

    downloadCsv(
      `nasabah-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Nama", "Nomor", "Tagihan", "Status", "Catatan"],
      rows
    );
  };

  return (
    <div className="space-y-6 w-full">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="section-title">Data Nasabah</h1>
          <p className="section-subtitle">
            Kelola data kontak, status, dan nominal tagihan.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="btn-outline"
            disabled={!filteredItems.length}
          >
            <Download size={16} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="panel p-4 md:p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-10 h-10 rounded-xl bg-[var(--brand-soft)] text-[var(--brand-strong)] flex items-center justify-center">
            <Users size={18} />
          </div>
          <div>
            <h2 className="font-semibold text-slate-900">
              {editingId ? "Edit Nasabah" : "Tambah Nasabah"}
            </h2>
            <p className="text-sm text-slate-500">
              Isi data nasabah dengan lengkap dan rapi.
            </p>
          </div>
        </div>

        {editingId && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-amber-700 text-sm">
            Mode edit aktif untuk ID #{editingId}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700 text-sm">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-700 text-sm">
            {message}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 md:grid-cols-2 gap-3"
        >
          <input
            className="input"
            placeholder="Nama nasabah"
            value={form.nama}
            onChange={(e) => setForm({ ...form, nama: e.target.value })}
          />

          <input
            className="input"
            placeholder="Nomor WhatsApp"
            value={form.nomor}
            onChange={(e) => setForm({ ...form, nomor: e.target.value })}
          />

          <input
            className="input"
            placeholder="Nominal tagihan"
            value={form.tagihan}
            onChange={(e) => setForm({ ...form, tagihan: e.target.value })}
          />

          <select
            className="select"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
          >
            <option value="aktif">aktif</option>
            <option value="non-aktif">non-aktif</option>
            <option value="suspend">suspend</option>
          </select>

          <textarea
            className="textarea md:col-span-2"
            placeholder="Catatan tambahan"
            value={form.catatan}
            onChange={(e) => setForm({ ...form, catatan: e.target.value })}
          />

          <div className="flex gap-2 md:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="btn-primary disabled:opacity-50"
            >
              {loading
                ? "Menyimpan..."
                : editingId
                ? "Update Nasabah"
                : "Simpan Nasabah"}
            </button>

            {editingId && (
              <button type="button" onClick={resetForm} className="btn-outline">
                Batal
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="panel p-4 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center gap-3 justify-between mb-4">
          <div className="flex gap-2 flex-wrap">
            <div className="relative min-w-[220px]">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <Search size={16} />
              </span>
              <input
                className="input pl-10"
                placeholder="Cari nama atau nomor"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="select max-w-[180px]"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Semua status</option>
              <option value="aktif">aktif</option>
              <option value="non-aktif">non-aktif</option>
              <option value="suspend">suspend</option>
            </select>
          </div>

          <p className="text-sm text-slate-500">
            Menampilkan {filteredItems.length} data
          </p>
        </div>

        <div className="overflow-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[760px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="p-3 text-left">Nama</th>
                <th className="p-3 text-left">Nomor</th>
                <th className="p-3 text-left">Tagihan</th>
                <th className="p-3 text-left">Status</th>
                <th className="p-3 text-left">Aksi</th>
              </tr>
            </thead>

            <tbody>
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="p-3 font-medium">{item.nama}</td>

                  <td className="p-3 text-slate-600">{item.nomor}</td>

                  <td className="p-3 font-semibold text-teal-700">
                    Rp{Number(item.tagihan || 0).toLocaleString("id-ID")}
                  </td>

                  <td className="p-3">
                    {item.status === "aktif" && (
                      <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-xs text-emerald-700">
                        aktif
                      </span>
                    )}

                    {item.status === "non-aktif" && (
                      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700">
                        non-aktif
                      </span>
                    )}

                    {item.status === "suspend" && (
                      <span className="inline-flex rounded-full bg-rose-100 px-2.5 py-1 text-xs text-rose-700">
                        suspend
                      </span>
                    )}

                    {!["aktif", "non-aktif", "suspend"].includes(item.status) && (
                      <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700">
                        {item.status || "-"}
                      </span>
                    )}
                  </td>

                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleEdit(item)}
                        className="inline-flex items-center gap-1 text-teal-700 hover:text-teal-800 text-sm"
                      >
                        <Pencil size={14} />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        disabled={deletingId === item.id}
                        className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-700 text-sm disabled:opacity-50"
                      >
                        <Trash2 size={14} />
                        <span>
                          {deletingId === item.id ? "Menghapus..." : "Hapus"}
                        </span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredItems.length === 0 && (
                <tr>
                  <td colSpan="5" className="p-6 text-center text-slate-500">
                    Belum ada data nasabah
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}