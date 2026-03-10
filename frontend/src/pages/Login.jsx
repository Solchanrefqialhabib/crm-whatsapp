import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authAPI } from "../services/api";

export default function Login() {
  const [form, setForm] = useState({ username: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await authAPI.login(form.username, form.password);
      const { data } = res.data;

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data));
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login gagal");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#fbfdfd_0%,#f3f7f9_100%)] flex items-center justify-center px-4">
      <div className="w-full max-w-5xl grid md:grid-cols-2 rounded-[28px] overflow-hidden shadow-2xl border border-slate-200 bg-white">
        <div className="hidden md:flex flex-col justify-between p-8 bg-[linear-gradient(180deg,#f7fcfb_0%,#eef8f7_100%)] border-r border-slate-200">
          <div>
            <p className="inline-flex text-xs uppercase tracking-[0.2em] bg-teal-50 text-teal-700 border border-teal-100 px-3 py-1 rounded-full">
              Collection Platform
            </p>

            <h1 className="text-4xl font-black mt-5 leading-tight text-slate-900">
              CRM WhatsApp Collection System
            </h1>

            <p className="mt-3 text-slate-600 leading-relaxed">
              Satu dashboard untuk upload data, kelola template, kirim pesan manual,
              dan blast kampanye WhatsApp.
            </p>
          </div>

          <p className="text-sm text-slate-500">
            Pastikan backend aktif dan minimal satu device WhatsApp berstatus ready.
          </p>
        </div>

        <div className="bg-white p-6 md:p-8">
          <h2 className="text-3xl font-extrabold text-slate-900">Masuk</h2>
          <p className="text-slate-500 mt-1">
            Gunakan akun tim yang sudah didaftarkan admin.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4 mt-6">
            <div>
              <label className="block text-slate-700 font-semibold mb-2">Username</label>
              <input
                type="text"
                placeholder="Masukkan username"
                className="input"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                required
              />
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-2">Password</label>
              <input
                type="password"
                placeholder="Masukkan password"
                className="input"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-50">
              {loading ? "Memproses..." : "Login"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}