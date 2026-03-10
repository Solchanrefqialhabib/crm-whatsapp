import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileText,
  Search,
  Download,
  Pencil,
  Trash2,
  Copy,
  Sparkles,
  Tags,
} from "lucide-react";
import api from "../services/api";
import { downloadCsv } from "../utils/csv";

const PLACEHOLDERS = ["{nama}", "{nomor}", "{tagihan}", "{tanggal}"];

const INITIAL_FORM = {
  nama_template: "",
  isi: "",
};

const PREVIEW_SAMPLE = {
  nama: "Budi",
  nomor: "6281234567890",
  tagihan: "1.250.000",
  tanggal: new Date().toLocaleDateString("id-ID"),
};

export default function Templates() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchTemplates = useCallback(async () => {
    try {
      const res = await api.get("/templates");
      const templates = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
        ? res.data
        : [];
      setItems(templates);
    } catch (apiError) {
      if (apiError.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
        return;
      }
      setError(apiError.response?.data?.message || "Gagal ambil template");
    }
  }, [navigate]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const filteredItems = useMemo(() => {
    const key = search.trim().toLowerCase();
    if (!key) return items;

    return items.filter(
      (item) =>
        String(item.nama_template || "").toLowerCase().includes(key) ||
        String(item.isi || "").toLowerCase().includes(key)
    );
  }, [items, search]);

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditingId(null);
  };

  const addPlaceholder = (value) => {
    setForm((prev) => ({
      ...prev,
      isi: prev.isi ? `${prev.isi} ${value}` : value,
    }));
  };

  const copyTemplate = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Isi template berhasil disalin");
      setError("");
    } catch {
      setError("Gagal menyalin template");
    }
  };

  const previewText = useMemo(() => {
    let result = String(form.isi || "");
    result = result.replaceAll("{nama}", PREVIEW_SAMPLE.nama);
    result = result.replaceAll("{nomor}", PREVIEW_SAMPLE.nomor);
    result = result.replaceAll("{tagihan}", PREVIEW_SAMPLE.tagihan);
    result = result.replaceAll("{tanggal}", PREVIEW_SAMPLE.tanggal);
    return result;
  }, [form.isi]);

  const handleExportCsv = () => {
    const rows = filteredItems.map((item) => ({
      NamaTemplate: item.nama_template || "-",
      IsiTemplate: item.isi || "-",
      Dibuat: item.created_at
        ? new Date(item.created_at).toLocaleString("id-ID")
        : "-",
    }));

    downloadCsv(
      `templates-${new Date().toISOString().slice(0, 10)}.csv`,
      ["NamaTemplate", "IsiTemplate", "Dibuat"],
      rows
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!form.nama_template.trim() || !form.isi.trim()) {
      setError("Nama template dan isi wajib diisi");
      return;
    }

    try {
      setLoading(true);

      if (editingId) {
        await api.put(`/templates/${editingId}`, {
          nama_template: form.nama_template.trim(),
          isi: form.isi.trim(),
        });
        setMessage("Template berhasil diperbarui");
      } else {
        await api.post("/templates", {
          nama_template: form.nama_template.trim(),
          isi: form.isi.trim(),
        });
        setMessage("Template baru berhasil dibuat");
      }

      resetForm();
      await fetchTemplates();
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Gagal simpan template");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setForm({
      nama_template: item.nama_template || "",
      isi: item.isi || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    const ok = window.confirm("Hapus template ini?");
    if (!ok) return;

    try {
      setDeletingId(id);
      setError("");
      setMessage("");
      await api.delete(`/templates/${id}`);
      setMessage("Template berhasil dihapus");
      await fetchTemplates();
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Gagal hapus template");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6 w-full">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="section-title">Template Pesan</h1>
          <p className="section-subtitle">
            Buat skrip pesan dengan placeholder dinamis untuk blast dan kirim manual.
          </p>
        </div>

        <button
          type="button"
          className="btn-outline"
          onClick={handleExportCsv}
          disabled={!filteredItems.length}
        >
          <Download size={16} />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_0.8fr] gap-6">
        <div className="panel p-4 md:p-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-10 h-10 rounded-xl bg-[var(--brand-soft)] text-[var(--brand-strong)] flex items-center justify-center">
              <FileText size={18} />
            </div>
            <div>
              <h2 className="font-semibold text-slate-900">
                {editingId ? "Edit Template" : "Buat Template"}
              </h2>
              <p className="text-sm text-slate-500">
                Susun pesan yang konsisten dan siap dipakai ulang.
              </p>
            </div>
          </div>

          {editingId && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-amber-700 text-sm">
              Mode edit aktif untuk template ID #{editingId}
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

          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              className="input"
              placeholder="Nama Template"
              value={form.nama_template}
              onChange={(e) => setForm({ ...form, nama_template: e.target.value })}
            />

            <div>
              <div className="flex items-center gap-2 mb-2">
                <Tags size={15} className="text-slate-500" />
                <p className="text-sm font-medium text-slate-700">Placeholder cepat</p>
              </div>

              <div className="flex flex-wrap gap-2">
                {PLACEHOLDERS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => addPlaceholder(item)}
                    className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <textarea
                className="textarea h-52"
                placeholder="Isi template, contoh: Halo {nama}, tagihan Anda sebesar {tagihan}"
                value={form.isi}
                onChange={(e) => setForm({ ...form, isi: e.target.value })}
              />
              <div className="mt-2 flex items-center justify-between">
                <p className="text-xs text-slate-500">
                  Gunakan placeholder agar isi pesan dinamis.
                </p>
                <p className="text-xs text-slate-500">
                  {form.isi.length} karakter
                </p>
              </div>
            </div>

            <div className="flex gap-2 flex-wrap">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary disabled:opacity-50"
              >
                {loading
                  ? "Menyimpan..."
                  : editingId
                  ? "Update Template"
                  : "Simpan Template"}
              </button>

              {editingId && (
                <button type="button" onClick={resetForm} className="btn-outline">
                  Batal Edit
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="panel p-4 md:p-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <Sparkles size={18} />
            </div>
            <div>
              <h2 className="font-semibold text-slate-900">Preview Otomatis</h2>
              <p className="text-sm text-slate-500">
                Simulasi isi pesan dengan data contoh.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 min-h-[240px]">
            <div className="mb-3 text-xs text-slate-500">
              Contoh data: {PREVIEW_SAMPLE.nama} · {PREVIEW_SAMPLE.nomor}
            </div>

            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {previewText || "Preview template muncul di sini."}
            </p>
          </div>
        </div>
      </div>

      <div className="panel p-4 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div className="relative min-w-[260px] max-w-md">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
              <Search size={1} />
            </span>
            <input
              className="input pl-10"
              placeholder="Cari template"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <p className="text-sm text-slate-500">
            Total: {filteredItems.length} template
          </p>
        </div>

        <div className="space-y-3">
          {filteredItems.length > 0 ? (
            filteredItems.map((item) => (
              <div key={item.id} className="panel-soft p-4 md:p-5">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-bold text-lg text-slate-900">
                      {item.nama_template}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      {item.created_at
                        ? `Dibuat ${new Date(item.created_at).toLocaleString("id-ID")}`
                        : "Tanggal tidak tersedia"}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEdit(item)}
                      className="inline-flex items-center gap-1 text-sm text-teal-700 hover:text-teal-800"
                    >
                      <Pencil size={14} />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      disabled={deletingId === item.id}
                      className="inline-flex items-center gap-1 text-sm text-rose-700 hover:text-rose-800 disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                      <span>{deletingId === item.id ? "Menghapus..." : "Hapus"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => copyTemplate(item.isi)}
                      className="inline-flex items-center gap-1 text-sm text-slate-700 hover:text-slate-900"
                    >
                      <Copy size={14} />
                      <span>Salin</span>
                    </button>
                  </div>
                </div>

                <pre className="whitespace-pre-wrap mt-3 text-sm md:text-base text-slate-700 leading-relaxed font-sans">
                  {item.isi}
                </pre>
              </div>
            ))
          ) : (
            <div className="panel-soft p-5 text-slate-500">
              Belum ada template
            </div>
          )}
        </div>
      </div>
    </div>
  );
}