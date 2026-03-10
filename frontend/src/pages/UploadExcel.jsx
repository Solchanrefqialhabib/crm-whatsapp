import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { UploadCloud, FileSpreadsheet, CheckCircle2, XCircle } from "lucide-react";
import api from "../services/api";

export default function UploadExcel() {
  const navigate = useNavigate();

  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const handleUpload = async (event) => {
    event.preventDefault();
    setError("");
    setResult(null);

    if (!file) {
      setError("Pilih file Excel terlebih dahulu");
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();
      formData.append("file", file);

      const res = await api.post("/nasabah/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const data = res.data?.data || {};

      setResult({
        message: res.data?.message || "Upload selesai",
        imported: data.imported ?? res.data?.inserted ?? 0,
        failed: data.failed ?? 0,
      });

      setFile(null);

    } catch (apiError) {

      if (apiError.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
        return;
      }

      setError(apiError.response?.data?.message || "Upload gagal");

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 w-full max-w-3xl">

      <div>
        <h1 className="section-title">Upload Excel Nasabah</h1>
        <p className="section-subtitle">
          Upload file Excel untuk menambahkan data nasabah secara massal.
        </p>
      </div>

      <div className="panel p-6">

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleUpload} className="space-y-4">

          <label className="block cursor-pointer">

            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="hidden"
            />

            <div className="upload-dropzone flex flex-col items-center justify-center text-center p-10">

              {!file && (
                <>
                  <UploadCloud size={42} className="text-slate-400 mb-3" />

                  <p className="font-semibold text-slate-700">
                    Klik untuk memilih file Excel
                  </p>

                  <p className="text-sm text-slate-500 mt-1">
                    Format kolom: nama, nomor, tagihan, status, catatan
                  </p>

                  <p className="text-xs text-slate-400 mt-2">
                    Maksimum ukuran file 5MB
                  </p>
                </>
              )}

              {file && (
                <div className="flex items-center gap-3">

                  <FileSpreadsheet size={28} className="text-emerald-600" />

                  <div className="text-left">
                    <p className="font-medium text-slate-800">
                      {file.name}
                    </p>

                    <p className="text-xs text-slate-500">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>

                </div>
              )}

            </div>

          </label>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full disabled:opacity-50"
          >
            {loading ? "Mengupload..." : "Upload Excel"}
          </button>

        </form>

      </div>

      {result && (
        <div className="panel p-6">

          <h2 className="text-lg font-semibold mb-4">
            Hasil Upload
          </h2>

          <p className="text-slate-700 mb-4">
            {result.message}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-3">

              <CheckCircle2 className="text-emerald-600" />

              <div>
                <p className="text-sm text-emerald-700">
                  Berhasil disimpan
                </p>

                <p className="text-2xl font-bold text-emerald-800">
                  {result.imported}
                </p>
              </div>

            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-center gap-3">

              <XCircle className="text-rose-600" />

              <div>
                <p className="text-sm text-rose-700">
                  Gagal
                </p>

                <p className="text-2xl font-bold text-rose-800">
                  {result.failed}
                </p>
              </div>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}