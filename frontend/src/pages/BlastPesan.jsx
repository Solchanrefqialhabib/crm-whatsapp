import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { nasabahAPI, pesanAPI, templateAPI } from "../services/api";

export default function BlastPesan() {
  const navigate = useNavigate();
  const [templateId, setTemplateId] = useState("");
  const [templates, setTemplates] = useState([]);
  const [nasabahList, setNasabahList] = useState([]);
  const [selectedNasabah, setSelectedNasabah] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [quota, setQuota] = useState({ todaySent: 0, todayLimit: 100 });
  const remainingQuota = Math.max(0, quota.todayLimit - quota.todaySent);

  const loadData = useCallback(async () => {
    try {
      setFetching(true);
      setErrorMessage("");

      const [templateRes, nasabahRes, statsRes] = await Promise.all([
        templateAPI.getAll(),
        nasabahAPI.getAll(1, 1000, ""),
        pesanAPI.getStats(),
      ]);

      setTemplates(
        Array.isArray(templateRes.data?.data) ? templateRes.data.data : []
      );

      const allNasabah = Array.isArray(nasabahRes.data?.data)
        ? nasabahRes.data.data
        : [];
      setNasabahList(allNasabah);
      setQuota({
        todaySent: Number(statsRes.data?.data?.pesan?.todaySent || 0),
        todayLimit: Number(statsRes.data?.data?.pesan?.todayLimit || 100),
      });
    } catch (error) {
      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
        return;
      }
      setErrorMessage(error.response?.data?.message || "Gagal memuat data blast");
    } finally {
      setFetching(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredNasabah = useMemo(() => {
    const key = search.trim().toLowerCase();
    if (!key) return nasabahList;

    return nasabahList.filter(
      (item) =>
        String(item.nama || "").toLowerCase().includes(key) ||
        String(item.nomor || "").includes(key)
    );
  }, [nasabahList, search]);

  const selectedTemplate = useMemo(
    () => templates.find((item) => String(item.id) === String(templateId)),
    [templateId, templates]
  );

  const allSelected = useMemo(
    () =>
      filteredNasabah.length > 0 &&
      filteredNasabah.every((item) => selectedNasabah.includes(item.id)),
    [filteredNasabah, selectedNasabah]
  );

  const toggleSelectAllVisible = () => {
    if (remainingQuota <= 0) {
      setErrorMessage(
        `Kuota blast harian sudah habis (${quota.todaySent}/${quota.todayLimit}).`
      );
      return;
    }

    if (allSelected) {
      const visibleIds = new Set(filteredNasabah.map((item) => item.id));
      setSelectedNasabah((prev) => prev.filter((id) => !visibleIds.has(id)));
      return;
    }

    const visibleIds = filteredNasabah.map((item) => item.id);
    setSelectedNasabah((prev) => {
      const slotsLeft = Math.max(0, remainingQuota - prev.length);
      const candidateIds = visibleIds.filter((id) => !prev.includes(id));
      const allowedIds = candidateIds.slice(0, slotsLeft);
      const next = Array.from(new Set([...prev, ...allowedIds]));

      if (candidateIds.length > allowedIds.length) {
        setErrorMessage(
          `Kuota tersisa ${remainingQuota} pesan. Pilihan otomatis dibatasi.`
        );
      }

      return next;
    });
  };

  const toggleNasabah = (id) => {
    setSelectedNasabah((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= remainingQuota) {
        setErrorMessage(
          `Kuota tersisa ${remainingQuota} pesan. Kurangi target terlebih dahulu.`
        );
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!templateId) {
      setErrorMessage("Pilih template terlebih dahulu");
      return;
    }

    if (selectedNasabah.length === 0) {
      setErrorMessage("Pilih minimal satu nasabah");
      return;
    }

    if (remainingQuota <= 0) {
      setErrorMessage(
        `Batas blast harian tercapai (${quota.todaySent}/${quota.todayLimit}). Coba lagi besok.`
      );
      return;
    }

    if (selectedNasabah.length > remainingQuota) {
      setErrorMessage(
        `Target melebihi kuota harian. Maksimal kirim ${remainingQuota} pesan lagi hari ini.`
      );
      return;
    }

    try {
      setLoading(true);
      setErrorMessage("");
      setSuccessMessage("");

      const res = await pesanAPI.blast(selectedNasabah, Number(templateId));
      setSuccessMessage(res.data?.message || "Blast berhasil diproses");
      setSelectedNasabah([]);
      await loadData();
    } catch (error) {
      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
        return;
      }
      setErrorMessage(error.response?.data?.message || "Blast gagal");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 w-full">
      <section className="panel p-5 md:p-8">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-5">
          <div>
            <h1 className="section-title">Blast Pesan WhatsApp</h1>
            <p className="section-subtitle">
              Pilih template, tentukan target, lalu kirim batch secara aman.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 min-w-[240px]">
            <div className="panel-soft px-4 py-3">
              <p className="text-xs text-slate-500">Total Nasabah</p>
              <p className="text-lg font-bold">{nasabahList.length}</p>
            </div>
            <div className="panel-soft px-4 py-3">
              <p className="text-xs text-slate-500">Target Dipilih</p>
              <p className="text-lg font-bold text-teal-700">
                {selectedNasabah.length}
              </p>
            </div>
          </div>
        </div>

        {errorMessage && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-700">
            {successMessage}
          </div>
        )}

        {fetching ? (
          <p className="text-slate-600">Memuat data template dan nasabah...</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <select
                className="select"
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
              >
                <option value="">Pilih Template Pesan</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.nama_template}
                  </option>
                ))}
              </select>

              <input
                className="input"
                placeholder="Cari nasabah: nama / nomor"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {selectedTemplate && (
              <div className="panel-soft p-4">
                <p className="text-xs text-slate-500 mb-1">Preview Template</p>
                <p className="font-semibold">{selectedTemplate.nama_template}</p>
                <p className="text-sm text-slate-600 mt-2 whitespace-pre-wrap leading-relaxed">
                  {selectedTemplate.isi}
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={toggleSelectAllVisible}
                className="btn-outline"
              >
                {allSelected
                  ? "Batal Pilih Semua (Hasil Pencarian)"
                  : "Pilih Semua (Hasil Pencarian)"}
              </button>

              <button
                type="submit"
                disabled={loading || remainingQuota <= 0}
                className="btn-primary disabled:opacity-50"
              >
                {loading ? "Memproses Blast..." : "Kirim Blast"}
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Anti-block aktif: batas blast harian {quota.todayLimit} pesan. Sudah terkirim hari ini: {quota.todaySent}. Sisa kuota: {remainingQuota}.
            </p>
          </form>
        )}
      </section>

      <section className="panel p-4 md:p-6">
        <div className="flex items-center justify-between mb-4 gap-3">
          <h2 className="text-xl font-bold">Target Nasabah</h2>
          <p className="text-sm text-slate-500">
            Menampilkan {filteredNasabah.length} data
          </p>
        </div>

        <div className="max-h-[460px] overflow-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[760px]">
            <thead className="bg-slate-50 sticky top-0">
              <tr>
                <th className="border-b border-slate-200 p-3 text-left w-16">Pilih</th>
                <th className="border-b border-slate-200 p-3 text-left">Nama</th>
                <th className="border-b border-slate-200 p-3 text-left">Nomor</th>
                <th className="border-b border-slate-200 p-3 text-left">Status</th>
                <th className="border-b border-slate-200 p-3 text-left">Tagihan</th>
              </tr>
            </thead>

            <tbody>
              {filteredNasabah.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="border-b border-slate-100 p-3">
                    <input
                      type="checkbox"
                      checked={selectedNasabah.includes(item.id)}
                      onChange={() => toggleNasabah(item.id)}
                    />
                  </td>
                  <td className="border-b border-slate-100 p-3">{item.nama}</td>
                  <td className="border-b border-slate-100 p-3">{item.nomor}</td>
                  <td className="border-b border-slate-100 p-3">
                    <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700">
                      {item.status || "-"}
                    </span>
                  </td>
                  <td className="border-b border-slate-100 p-3">
                    {Number(item.tagihan || 0).toLocaleString("id-ID")}
                  </td>
                </tr>
              ))}

              {filteredNasabah.length === 0 && (
                <tr>
                  <td colSpan="5" className="p-4 text-center text-slate-500">
                    Data nasabah tidak ditemukan
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
