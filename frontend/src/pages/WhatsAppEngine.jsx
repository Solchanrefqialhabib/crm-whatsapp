import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Smartphone,
  RefreshCcw,
  Power,
  RotateCcw,
  PlugZap,
  QrCode,
  ShieldCheck,
  AlertTriangle,
  CircleDashed,
} from "lucide-react";
import { deviceAPI } from "../services/api";

export default function WhatsAppEngine() {
  const navigate = useNavigate();

  let user = {};
  try {
    user = JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    user = {};
  }

  const [devices, setDevices] = useState([]);
  const [qrData, setQrData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const refreshingRef = useRef(false);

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

  const loadData = useCallback(async () => {
    if (refreshingRef.current) return;
    try {
      refreshingRef.current = true;
      setLoading(true);
      setError("");

      const [statusRes, qrRes] = await Promise.all([
        deviceAPI.getStatuses(),
        deviceAPI.getQr(),
      ]);

      setDevices(Array.isArray(statusRes.data?.data) ? statusRes.data.data : []);
      setQrData(qrRes.data?.data || null);
    } catch (apiError) {
      if (handleAuthError(apiError)) {
        return;
      }
      setError(apiError.response?.data?.message || "Gagal memuat status WhatsApp Engine");
    } finally {
      setLoading(false);
      refreshingRef.current = false;
    }
  }, [handleAuthError]);

  useEffect(() => {
    if (user.role !== "admin") {
      navigate("/dashboard");
      return undefined;
    }

    loadData();
    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
  }, [loadData, navigate, user.role]);

  const handleAction = async (type, deviceId) => {
    try {
      setActionLoading(`${type}-${deviceId}`);
      setError("");
      setMessage("");

      let res = null;
      if (type === "init") res = await deviceAPI.init(deviceId);
      if (type === "restart") res = await deviceAPI.restart(deviceId);
      if (type === "disconnect") res = await deviceAPI.disconnect(deviceId);

      setMessage(res?.data?.message || `Aksi ${type} untuk ${deviceId} berhasil`);
      await loadData();
    } catch (apiError) {
      if (handleAuthError(apiError)) return;
      setError(apiError.response?.data?.message || `Aksi ${type} gagal`);
    } finally {
      setActionLoading("");
    }
  };

  const readyCount = useMemo(
    () => devices.filter((item) => item.ready).length,
    [devices]
  );

  const notReadyCount = Math.max(0, devices.length - readyCount);

  const getStatusBadge = (device) => {
    if (device.ready) {
      return "bg-emerald-100 text-emerald-700";
    }

    if (String(device.status || "").toLowerCase().includes("error")) {
      return "bg-rose-100 text-rose-700";
    }

    if (String(device.status || "").toLowerCase().includes("connecting")) {
      return "bg-amber-100 text-amber-700";
    }

    return "bg-slate-100 text-slate-700";
  };

  const getStatusLabel = (device) => {
    if (device.ready) return "Ready";
    return device.status || "Not ready";
  };

  return (
    <div className="space-y-6 w-full">
      <div>
        <h1 className="section-title">WhatsApp Engine</h1>
        <p className="section-subtitle">
          Pantau koneksi device, QR login, dan kendalikan reconnect dari satu layar.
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

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="panel p-4">
          <p className="text-xs text-slate-500">Total Device</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{devices.length}</p>
        </div>

        <div className="panel p-4">
          <p className="text-xs text-emerald-700">Device Ready</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{readyCount}</p>
        </div>

        <div className="panel p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500">Butuh Perhatian</p>
            <p className="text-2xl font-bold text-amber-700 mt-1">{notReadyCount}</p>
          </div>

          <button type="button" className="btn-outline" onClick={loadData}>
            <RefreshCcw size={14} />
            <span>Refresh</span>
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-[1.3fr_0.7fr] gap-6">
        <div className="panel p-5 md:p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-11 h-11 rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-strong)] flex items-center justify-center">
              <Smartphone size={18} />
            </div>
            <div>
              <h2 className="font-semibold text-slate-900 text-lg">Status Device</h2>
              <p className="text-sm text-slate-500">
                Kelola device yang aktif, restart engine, atau putuskan koneksi.
              </p>
            </div>
          </div>

          {loading ? (
            <p className="text-slate-600">Memuat status device...</p>
          ) : (
            <div className="space-y-4">
              {devices.map((device) => {
                const loadingInit = actionLoading === `init-${device.deviceId}`;
                const loadingRestart = actionLoading === `restart-${device.deviceId}`;
                const loadingDisconnect = actionLoading === `disconnect-${device.deviceId}`;

                return (
                  <div
                    key={device.deviceId}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-slate-900">
                            {device.deviceId}
                          </p>

                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs ${getStatusBadge(device)}`}
                          >
                            {getStatusLabel(device)}
                          </span>
                        </div>

                        <div className="mt-2 space-y-1">
                          <p className="text-sm text-slate-600">
                            Status engine:{" "}
                            <span className="font-medium text-slate-800">
                              {device.status || "-"}
                            </span>
                          </p>

                          <p className="text-sm text-slate-600">
                            Koneksi:{" "}
                            <span className={device.ready ? "text-emerald-700 font-medium" : "text-amber-700 font-medium"}>
                              {device.ready ? "Siap digunakan" : "Belum siap"}
                            </span>
                          </p>

                          {device.lastError && (
                            <div className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                              Error: {device.lastError}
                            </div>
                          )}
                        </div>
                      </div>

                      {user.role === "admin" && (
                        <div className="flex flex-wrap gap-2 shrink-0">
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => handleAction("init", device.deviceId)}
                            disabled={!!actionLoading}
                          >
                            <Power size={14} />
                            <span>{loadingInit ? "Init..." : "Init"}</span>
                          </button>

                          <button
                            type="button"
                            className="btn-primary"
                            onClick={() => handleAction("restart", device.deviceId)}
                            disabled={!!actionLoading}
                          >
                            <RotateCcw size={14} />
                            <span>{loadingRestart ? "Restart..." : "Restart"}</span>
                          </button>

                          <button
                            type="button"
                            className="btn-danger"
                            onClick={() => handleAction("disconnect", device.deviceId)}
                            disabled={!!actionLoading}
                          >
                            <PlugZap size={14} />
                            <span>{loadingDisconnect ? "Disconnect..." : "Disconnect"}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {!devices.length && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-slate-500">
                  Belum ada device terdeteksi
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="panel p-5 md:p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center">
                <QrCode size={18} />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900 text-lg">QR Login</h2>
                <p className="text-sm text-slate-500">
                  Gunakan saat device belum terautentikasi.
                </p>
              </div>
            </div>

            {qrData?.qr ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
                  Scan QR untuk: <span className="font-semibold text-slate-900">{qrData.deviceId}</span>
                </div>

                <textarea
                  readOnly
                  className="textarea font-mono text-xs"
                  value={qrData.qr}
                  style={{ minHeight: 220 }}
                />

                <p className="text-xs text-slate-500 leading-relaxed">
                  QR ditampilkan sebagai teks raw untuk fallback. Kalau scan sulit, gunakan terminal backend untuk melihat QR ASCII.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-slate-500">
                Tidak ada QR aktif. Device kemungkinan sudah terautentikasi.
              </div>
            )}
          </div>

          <div className="panel p-5 md:p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <ShieldCheck size={18} />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900 text-lg">Catatan Operasional</h2>
                <p className="text-sm text-slate-500">
                  Hal yang perlu kamu jaga.
                </p>
              </div>
            </div>

            <div className="space-y-3 text-sm text-slate-600">
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                Jangan restart semua device sekaligus tanpa alasan. Itu bikin operasional kacau.
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                Kalau ada device sering error, masalahnya biasanya bukan UI, tapi session WhatsApp atau engine backend.
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-amber-800">
                <div className="flex items-start gap-2">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                  <span>Disconnect hanya dipakai kalau memang perlu putus sesi atau reset autentikasi.</span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                <div className="flex items-start gap-2">
                  <CircleDashed size={16} className="mt-0.5 shrink-0 text-slate-500" />
                  <span>Halaman ini auto-refresh tiap 10 detik, jadi tidak perlu spam tombol refresh terus.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
