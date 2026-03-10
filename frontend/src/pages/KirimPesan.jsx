import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { nasabahAPI, pesanAPI, templateAPI } from "../services/api";

function applyTemplate(template, nasabah) {
  if (!template) return "";
  return String(template)
    .replaceAll("{nama}", nasabah?.nama || "")
    .replaceAll("{nomor}", nasabah?.nomor || "")
    .replaceAll("{tagihan}", String(nasabah?.tagihan || 0))
    .replaceAll("{tanggal}", new Date().toLocaleDateString("id-ID"));
}

export default function KirimPesan() {
  const navigate = useNavigate();
  const [nasabahList, setNasabahList] = useState([]);
  const [templateList, setTemplateList] = useState([]);
  const [searchNasabah, setSearchNasabah] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    nasabah_id: "",
    template_id: "",
    custom_message: "",
  });

  const loadInitialData = useCallback(async () => {
    try {
      setFetching(true);
      const [nasabahRes, templateRes] = await Promise.all([
        nasabahAPI.getAll(1, 500, ""),
        templateAPI.getAll(),
      ]);

      setNasabahList(Array.isArray(nasabahRes.data?.data) ? nasabahRes.data.data : []);
      setTemplateList(Array.isArray(templateRes.data?.data) ? templateRes.data.data : []);
    } catch (apiError) {
      if (apiError.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
        return;
      }
      setError(apiError.response?.data?.message || "Gagal memuat data kirim pesan");
    } finally {
      setFetching(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const filteredNasabah = useMemo(() => {
    const key = searchNasabah.trim().toLowerCase();
    if (!key) return nasabahList;

    return nasabahList.filter(
      (item) =>
        String(item.nama || "").toLowerCase().includes(key) ||
        String(item.nomor || "").includes(key)
    );
  }, [nasabahList, searchNasabah]);

  const selectedNasabah = useMemo(
    () => nasabahList.find((item) => String(item.id) === String(form.nasabah_id)),
    [form.nasabah_id, nasabahList]
  );

  const selectedTemplate = useMemo(
    () => templateList.find((item) => String(item.id) === String(form.template_id)),
    [form.template_id, templateList]
  );

  const previewText = useMemo(() => {
    if (form.custom_message.trim()) return form.custom_message;
    if (selectedTemplate && selectedNasabah) {
      return applyTemplate(selectedTemplate.isi, selectedNasabah);
    }
    return "";
  }, [form.custom_message, selectedTemplate, selectedNasabah]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!form.nasabah_id) {
      setError("Pilih nasabah terlebih dahulu");
      return;
    }

    if (!form.template_id && !form.custom_message.trim()) {
      setError("Pilih template atau isi pesan custom");
      return;
    }

    try {
      setLoading(true);

      const res = await pesanAPI.sendManual(
        Number(form.nasabah_id),
        form.template_id ? Number(form.template_id) : null,
        form.custom_message.trim() || null
      );

      const result = res.data?.data;
      setMessage(
        `${res.data?.message || "Proses kirim selesai"} | Status: ${
          result?.status || "-"
        } | Device: ${result?.deviceId || "-"}`
      );
      setForm((prev) => ({ ...prev, custom_message: "" }));
    } catch (apiError) {
      if (apiError.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
        return;
      }
      setError(apiError.response?.data?.message || "Gagal kirim pesan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 w-full max-w-6xl">
      <div className="panel p-4 md:p-6">
        <h1 className="section-title">Kirim Pesan Manual</h1>
        <p className="section-subtitle">
          Pilih nasabah, template, lalu kirim pesan terpersonalisasi.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-700">
            {message}
          </div>
        )}

        {fetching ? (
          <p className="text-slate-600 mt-4">Memuat data nasabah dan template...</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <input
                className="input"
                placeholder="Cari nasabah"
                value={searchNasabah}
                onChange={(e) => setSearchNasabah(e.target.value)}
              />

              <select
                className="select"
                value={form.nasabah_id}
                onChange={(e) => setForm({ ...form, nasabah_id: e.target.value })}
              >
                <option value="">Pilih Nasabah</option>
                {filteredNasabah.map((nasabah) => (
                  <option key={nasabah.id} value={nasabah.id}>
                    {nasabah.nama} - {nasabah.nomor}
                  </option>
                ))}
              </select>
            </div>

            <select
              className="select"
              value={form.template_id}
              onChange={(e) => setForm({ ...form, template_id: e.target.value })}
            >
              <option value="">Pilih Template (opsional jika isi custom)</option>
              {templateList.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.nama_template}
                </option>
              ))}
            </select>

            <textarea
              className="textarea"
              placeholder="Pesan custom (opsional jika template dipilih)"
              value={form.custom_message}
              onChange={(e) => setForm({ ...form, custom_message: e.target.value })}
            />

            <button type="submit" disabled={loading} className="btn-primary disabled:opacity-50">
              {loading ? "Mengirim..." : "Kirim Pesan"}
            </button>
          </form>
        )}
      </div>

      <div className="panel p-4 md:p-6">
        <h2 className="text-xl font-bold mb-3">Preview Pesan</h2>

        {selectedNasabah ? (
          <div className="text-sm text-slate-600 mb-3">
            Target: <span className="font-semibold">{selectedNasabah.nama}</span>{" "}
            ({selectedNasabah.nomor})
          </div>
        ) : (
          <div className="text-sm text-slate-500 mb-3">Belum memilih nasabah</div>
        )}

        <div className="panel-soft p-4 min-h-[120px] whitespace-pre-wrap text-slate-700 leading-relaxed">
          {previewText || "Preview pesan akan tampil di sini."}
        </div>
      </div>
    </div>
  );
}