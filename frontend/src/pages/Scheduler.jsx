import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarClock,
  Search,
  Download,
  RefreshCcw,
  Ban,
  CheckCircle2,
  Clock3,
  PlayCircle,
  XCircle,
  Layers3,
} from "lucide-react";
import { nasabahAPI, schedulerAPI, templateAPI } from "../services/api";
import { downloadCsv } from "../utils/csv";

const INITIAL_FORM = {
  nama_campaign: "",
  template_id: "",
  scheduled_at: "",
};

export default function Scheduler() {
  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL_FORM);
  const [templates, setTemplates] = useState([]);
  const [nasabahList, setNasabahList] = useState([]);
  const [selectedNasabah, setSelectedNasabah] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [searchNasabah, setSearchNasabah] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(true);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);

      const [templateRes, nasabahRes, jobsRes] = await Promise.all([
        templateAPI.getAll(),
        nasabahAPI.getAll(1, 1000, ""),
        schedulerAPI.getAll(statusFilter),
      ]);

      setTemplates(Array.isArray(templateRes.data?.data) ? templateRes.data.data : []);
      setNasabahList(Array.isArray(nasabahRes.data?.data) ? nasabahRes.data.data : []);
      setJobs(Array.isArray(jobsRes.data?.data) ? jobsRes.data.data : []);
    } catch (apiError) {
      if (apiError.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
        return;
      }
      setError(apiError.response?.data?.message || "Gagal memuat data scheduler");
    } finally {
      setLoading(false);
    }
  }, [navigate, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!autoRefresh) return undefined;

    const timer = setInterval(() => {
      loadData();
    }, 15000);

    return () => clearInterval(timer);
  }, [autoRefresh, loadData]);

  const filteredNasabah = useMemo(() => {
    const key = searchNasabah.trim().toLowerCase();
    if (!key) return nasabahList;

    return nasabahList.filter(
      (item) =>
        String(item.nama || "").toLowerCase().includes(key) ||
        String(item.nomor || "").includes(key)
    );
  }, [nasabahList, searchNasabah]);

  const selectedTemplate = useMemo(() => {
    return templates.find((t) => String(t.id) === String(form.template_id));
  }, [templates, form.template_id]);

  const toggleNasabah = (id) => {
    setSelectedNasabah((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectAllFiltered = () => {
    setSelectedNasabah((prev) =>
      Array.from(new Set([...prev, ...filteredNasabah.map((item) => item.id)]))
    );
  };

  const clearAllSelected = () => {
    setSelectedNasabah([]);
  };

  const handleExportCsv = () => {
    const rows = jobs.map((job) => ({
      Campaign: job.nama_campaign || "-",
      TemplateID: job.template_id || "-",
      Jadwal: job.scheduled_at
        ? new Date(job.scheduled_at).toLocaleString("id-ID")
        : "-",
      Status: job.status || "-",
      Hasil: job.result_message || "-",
    }));

    downloadCsv(
      `scheduler-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Campaign", "TemplateID", "Jadwal", "Status", "Hasil"],
      rows
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!form.template_id) {
      setError("Pilih template terlebih dahulu");
      return;
    }

    if (!form.scheduled_at) {
      setError("Pilih waktu schedule");
      return;
    }

    try {
      setSaving(true);

      await schedulerAPI.create({
        nama_campaign: form.nama_campaign.trim(),
        template_id: Number(form.template_id),
        scheduled_at: form.scheduled_at,
        nasabah_ids: selectedNasabah,
      });

      setMessage("Jadwal blast berhasil dibuat");
      setForm(INITIAL_FORM);
      setSelectedNasabah([]);
      await loadData();
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Gagal membuat jadwal");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (id) => {
    const confirmed = window.confirm("Batalkan jadwal ini?");
    if (!confirmed) return;

    try {
      setCancellingId(id);
      setError("");
      setMessage("");
      await schedulerAPI.cancel(id);
      setMessage("Jadwal berhasil dibatalkan");
      await loadData();
    } catch (apiError) {
      setError(apiError.response?.data?.message || "Gagal membatalkan jadwal");
    } finally {
      setCancellingId(null);
    }
  };

  const statusClass = (status) => {
    if (status === "completed") return "bg-emerald-100 text-emerald-700";
    if (status === "failed") return "bg-rose-100 text-rose-700";
    if (status === "running") return "bg-amber-100 text-amber-700";
    if (status === "cancelled") return "bg-slate-200 text-slate-700";
    return "bg-cyan-100 text-cyan-700";
  };

  const statusIcon = (status) => {
    if (status === "completed") return <CheckCircle2 size={14} />;
    if (status === "failed") return <XCircle size={14} />;
    if (status === "running") return <PlayCircle size={14} />;
    if (status === "cancelled") return <Ban size={14} />;
    return <Clock3 size={14} />;
  };

  return (
    <div className="space-y-6 w-full">
      <div>
        <h1 className="section-title">Campaign Scheduler</h1>
        <p className="section-subtitle">
          Jadwalkan blast WhatsApp untuk waktu tertentu.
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
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 xl:grid-cols-[1.1fr_0.9fr] gap-6"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-[var(--brand-soft)] text-[var(--brand-strong)] flex items-center justify-center">
                <CalendarClock size={18} />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900">Composer Jadwal</h2>
                <p className="text-sm text-slate-500">
                  Susun campaign dan pilih target pengiriman.
                </p>
              </div>
            </div>

            <input
              className="input"
              placeholder="Nama campaign (opsional)"
              value={form.nama_campaign}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  nama_campaign: e.target.value,
                }))
              }
            />

            <select
              className="select"
              value={form.template_id}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  template_id: e.target.value,
                }))
              }
            >
              <option value="">Pilih template</option>
              {templates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.nama_template}
                </option>
              ))}
            </select>

            <input
              type="datetime-local"
              className="input"
              value={form.scheduled_at}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  scheduled_at: e.target.value,
                }))
              }
            />

            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <Search size={1} />
              </span>
              <input
                className="input pl-10"
                placeholder="Cari target nasabah"
                value={searchNasabah}
                onChange={(e) => setSearchNasabah(e.target.value)}
              />
            </div>

            <div className="rounded-xl border border-slate-200 p-3 max-h-[260px] overflow-auto bg-white">
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
                {filteredNasabah.map((item) => (
                  <label
                    key={item.id}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 transition ${
                      selectedNasabah.includes(item.id)
                        ? "border-emerald-200 bg-emerald-50"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedNasabah.includes(item.id)}
                      onChange={() => toggleNasabah(item.id)}
                    />
                    <span className="text-sm">
                      {item.nama} ({item.nomor})
                    </span>
                  </label>
                ))}

                {!filteredNasabah.length && (
                  <p className="text-sm text-slate-500">
                    Data nasabah tidak ditemukan
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 items-center">
              <button
                type="submit"
                disabled={saving}
                className="btn-primary disabled:opacity-50"
              >
                {saving ? "Menyimpan..." : "Simpan Jadwal"}
              </button>

              <button type="button" className="btn-outline" onClick={selectAllFiltered}>
                Pilih Semua
              </button>

              <button type="button" className="btn-outline" onClick={clearAllSelected}>
                Reset
              </button>

              <span className="text-sm text-slate-500">
                {selectedNasabah.length} target dipilih
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="panel-soft p-4">
              <p className="text-xs text-slate-500 mb-1">Template Aktif</p>

              {selectedTemplate ? (
                <>
                  <p className="font-semibold text-slate-900">
                    {selectedTemplate.nama_template}
                  </p>
                  <p className="text-sm text-slate-600 mt-2 whitespace-pre-wrap leading-relaxed">
                    {selectedTemplate.isi}
                  </p>
                </>
              ) : (
                <p className="text-sm text-slate-500">Belum memilih template</p>
              )}
            </div>

            <div className="panel-soft p-4">
              <p className="text-xs text-slate-500 mb-1">Waktu Kirim</p>
              <p className="text-sm font-medium text-slate-900">
                {form.scheduled_at
                  ? new Date(form.scheduled_at).toLocaleString("id-ID")
                  : "Belum dipilih"}
              </p>
            </div>

            <div className="panel-soft p-4">
              <p className="text-xs text-slate-500 mb-1">Total Target</p>
              <p className="text-2xl font-bold text-[var(--brand-strong)]">
                {selectedNasabah.length}
              </p>
            </div>

            <div className="panel-soft p-4">
              <div className="flex items-center gap-2 mb-2">
                <Layers3 size={16} className="text-slate-500" />
                <p className="text-sm font-medium text-slate-700">Catatan</p>
              </div>
              <ul className="text-sm text-slate-600 space-y-1">
                <li>• Gunakan template yang jelas dan tidak terlalu agresif.</li>
                <li>• Pastikan target nasabah valid sebelum menjadwalkan blast.</li>
                <li>• Aktifkan auto refresh untuk memantau perubahan status.</li>
              </ul>
            </div>
          </div>
        </form>
      </section>

      <section className="panel p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-xl font-bold">Daftar Jadwal Campaign</h2>

          <div className="flex flex-wrap items-center gap-2">
            <select
              className="select max-w-[200px]"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Semua status</option>
              <option value="pending">pending</option>
              <option value="running">running</option>
              <option value="completed">completed</option>
              <option value="failed">failed</option>
              <option value="cancelled">cancelled</option>
            </select>

            <button type="button" className="btn-outline" onClick={loadData}>
              <RefreshCcw size={16} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              className="btn-outline"
              onClick={handleExportCsv}
              disabled={!jobs.length}
            >
              <Download size={16} />
              <span>Export CSV</span>
            </button>

            <label className="inline-flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
              />
              Auto refresh 15s
            </label>
          </div>
        </div>

        {loading ? (
          <p className="text-slate-600">Memuat data jadwal...</p>
        ) : (
          <div className="overflow-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[980px]">
              <thead className="bg-slate-50">
                <tr>
                  <th className="border-b border-slate-200 p-3 text-left">Campaign</th>
                  <th className="border-b border-slate-200 p-3 text-left">Template ID</th>
                  <th className="border-b border-slate-200 p-3 text-left">Jadwal</th>
                  <th className="border-b border-slate-200 p-3 text-left">Status</th>
                  <th className="border-b border-slate-200 p-3 text-left">Hasil</th>
                  <th className="border-b border-slate-200 p-3 text-left">Aksi</th>
                </tr>
              </thead>

              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50">
                    <td className="border-b border-slate-100 p-3 font-medium">
                      {job.nama_campaign || "-"}
                    </td>

                    <td className="border-b border-slate-100 p-3">
                      {job.template_id}
                    </td>

                    <td className="border-b border-slate-100 p-3">
                      {job.scheduled_at
                        ? new Date(job.scheduled_at).toLocaleString("id-ID")
                        : "-"}
                    </td>

                    <td className="border-b border-slate-100 p-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ${statusClass(
                          job.status
                        )}`}
                      >
                        {statusIcon(job.status)}
                        <span>{job.status}</span>
                      </span>
                    </td>

                    <td className="border-b border-slate-100 p-3 text-sm">
                      {job.result_message || "-"}
                    </td>

                    <td className="border-b border-slate-100 p-3">
                      {job.status === "pending" ? (
                        <button
                          type="button"
                          className="btn-danger"
                          onClick={() => handleCancel(job.id)}
                          disabled={cancellingId === job.id}
                        >
                          {cancellingId === job.id ? "Membatalkan..." : "Batalkan"}
                        </button>
                      ) : (
                        <span className="text-sm text-slate-500">-</span>
                      )}
                    </td>
                  </tr>
                ))}

                {!jobs.length && (
                  <tr>
                    <td colSpan="6" className="p-4 text-center text-slate-500">
                      Belum ada jadwal campaign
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