import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Users,
  Send,
  AlertTriangle,
  Wallet,
  Ban,
  CalendarClock,
  Zap,
  Activity
} from "lucide-react";

import { deviceAPI, nasabahAPI, pesanAPI } from "../services/api";

export default function Dashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({
    totalNasabah: 0,
    pesanTerkirim: 0,
    pesanGagal: 0,
    janjiBayar: 0,
    todaySent: 0,
    todayLimit: 100,
    dncTotal: 0,
    scheduledPending: 0,
  });

  const [system, setSystem] = useState({
    backend: false,
    database: false,
    readyDevices: 0,
  });

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);

      const [nasabahRes, statsRes, devicesRes] = await Promise.all([
        nasabahAPI.getAll(1, 1, ""),
        pesanAPI.getStats(),
        deviceAPI.getStatuses(),
      ]);

      const totalNasabah = Number(nasabahRes.data?.pagination?.total || 0);

      const pesanData = statsRes.data?.data?.pesan || {};
      const janjiBayar = Number(statsRes.data?.data?.janjiBayarPending || 0);
      const dncTotal = Number(statsRes.data?.data?.dncTotal || 0);
      const scheduledPending = Number(statsRes.data?.data?.scheduledPending || 0);

      const devices = Array.isArray(devicesRes.data?.data)
        ? devicesRes.data.data
        : [];

      const readyDevices = devices.filter((device) => device.ready).length;

      setStats({
        totalNasabah,
        pesanTerkirim: Number(pesanData.sent || 0),
        pesanGagal: Number(pesanData.failed || 0),
        janjiBayar,
        todaySent: Number(pesanData.todaySent || 0),
        todayLimit: Number(pesanData.todayLimit || 100),
        dncTotal,
        scheduledPending,
      });

      setSystem({
        backend: true,
        database: true,
        readyDevices,
      });

    } catch (error) {

      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
        return;
      }

      setSystem(prev => ({ ...prev, backend: false }));

    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const statCards = [
    {
      title: "Total Nasabah",
      value: stats.totalNasabah,
      icon: Users,
      color: "text-blue-600",
    },
    {
      title: "Pesan Terkirim",
      value: stats.pesanTerkirim,
      icon: Send,
      color: "text-emerald-600",
    },
    {
      title: "Pesan Gagal",
      value: stats.pesanGagal,
      icon: AlertTriangle,
      color: "text-rose-600",
    },
    {
      title: "Janji Bayar",
      value: stats.janjiBayar,
      icon: Wallet,
      color: "text-amber-600",
    },
    {
      title: "Nomor DNC",
      value: stats.dncTotal,
      icon: Ban,
      color: "text-slate-600",
    },
    {
      title: "Scheduler Pending",
      value: stats.scheduledPending,
      icon: CalendarClock,
      color: "text-indigo-600",
    },
  ];

  const blastProgress = Math.min(
    100,
    Math.round((stats.todaySent / stats.todayLimit) * 100)
  );

  return (
    <div className="space-y-6">

      <div>
        <h1 className="section-title">Dashboard</h1>
        <p className="section-subtitle">
          Pantau aktivitas collection dan operasional WhatsApp blast.
        </p>
      </div>

      {/* STAT CARDS */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <div key={card.title} className="panel p-5 flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500">{card.title}</p>

                <h2 className={`text-3xl font-bold mt-2 ${card.color}`}>
                  {loading ? "..." : card.value}
                </h2>
              </div>

              <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center">
                <Icon size={18} className={card.color} />
              </div>
            </div>
          );
        })}
      </div>

      {/* BLAST QUOTA */}

      <div className="panel p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Kuota Blast Hari Ini</h3>
          <span className="text-sm text-slate-500">
            {stats.todaySent}/{stats.todayLimit}
          </span>
        </div>

        <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-500 transition-all"
            style={{ width: `${blastProgress}%` }}
          />
        </div>
      </div>

      {/* ACTIVITY + SYSTEM */}

      <div className="grid gap-6 xl:grid-cols-2">

        <div className="panel p-6">
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Activity size={18} />
            Aktivitas Hari Ini
          </h3>

          <p className="text-slate-600">
            {loading
              ? "Memuat aktivitas..."
              : stats.pesanTerkirim > 0
              ? `Terkirim ${stats.pesanTerkirim} pesan dan ${stats.pesanGagal} gagal.`
              : "Belum ada aktivitas pengiriman hari ini."}
          </p>
        </div>

        <div className="panel p-6">
          <h3 className="text-lg font-semibold mb-4">Status Sistem</h3>

          <div className="space-y-3 text-sm">

            <StatusRow
              label="Backend API"
              ok={system.backend}
              okText="Aktif"
              failText="Offline"
            />

            <StatusRow
              label="Database"
              ok={system.database}
              okText="Terhubung"
              failText="Error"
            />

            <StatusRow
              label="WhatsApp Engine"
              ok={system.readyDevices > 0}
              okText={`${system.readyDevices} device ready`}
              failText="Belum dihubungkan"
            />

          </div>
        </div>
      </div>

      {/* QUICK ACTION */}

      <div className="panel p-6">
        <h3 className="text-lg font-semibold mb-4">Aksi Cepat</h3>

        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">

          <Link to="/scheduler" className="btn-primary text-center">
            Scheduler
          </Link>

          <Link to="/dnc" className="btn-outline text-center">
            Kelola DNC
          </Link>

          <Link to="/janji-bayar" className="btn-outline text-center">
            Janji Bayar
          </Link>

          <Link to="/log-pengiriman" className="btn-outline text-center">
            Log Pengiriman
          </Link>

        </div>
      </div>
    </div>
  );
}

function StatusRow({ label, ok, okText, failText }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-slate-600">{label}</span>

      <span
        className={`font-medium ${
          ok ? "text-emerald-600" : "text-rose-600"
        }`}
      >
        {ok ? okText : failText}
      </span>
    </div>
  );
}