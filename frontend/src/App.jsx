import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Nasabah from "./pages/Nasabah";
import UploadExcel from "./pages/UploadExcel";
import Templates from "./pages/Templates";
import KirimPesan from "./pages/KirimPesan";
import BlastPesan from "./pages/BlastPesan";
import Scheduler from "./pages/Scheduler";
import JanjiBayar from "./pages/JanjiBayar";
import DncList from "./pages/DncList";
import LogPengiriman from "./pages/LogPengiriman";
import Users from "./pages/Users";
import Monitoring from "./pages/Monitoring";
import WhatsAppEngine from "./pages/WhatsAppEngine";
import MainLayout from "./layout/MainLayout";

function PrivateRoute({ children }) {
  const token = localStorage.getItem("token");
  return token ? children : <Navigate to="/" />;
}

function ProtectedLayout({ children }) {
  return (
    <PrivateRoute>
      <MainLayout>{children}</MainLayout>
    </PrivateRoute>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedLayout>
              <Dashboard />
            </ProtectedLayout>
          }
        />

        <Route
          path="/nasabah"
          element={
            <ProtectedLayout>
              <Nasabah />
            </ProtectedLayout>
          }
        />

        <Route
          path="/upload-excel"
          element={
            <ProtectedLayout>
              <UploadExcel />
            </ProtectedLayout>
          }
        />

        <Route
          path="/templates"
          element={
            <ProtectedLayout>
              <Templates />
            </ProtectedLayout>
          }
        />

        <Route
          path="/kirim-pesan"
          element={
            <ProtectedLayout>
              <KirimPesan />
            </ProtectedLayout>
          }
        />

        <Route
          path="/blast-pesan"
          element={
            <ProtectedLayout>
              <BlastPesan />
            </ProtectedLayout>
          }
        />

        <Route
          path="/scheduler"
          element={
            <ProtectedLayout>
              <Scheduler />
            </ProtectedLayout>
          }
        />

        <Route
          path="/janji-bayar"
          element={
            <ProtectedLayout>
              <JanjiBayar />
            </ProtectedLayout>
          }
        />

        <Route
          path="/dnc"
          element={
            <ProtectedLayout>
              <DncList />
            </ProtectedLayout>
          }
        />

        <Route
          path="/log-pengiriman"
          element={
            <ProtectedLayout>
              <LogPengiriman />
            </ProtectedLayout>
          }
        />

        <Route
          path="/users"
          element={
            <ProtectedLayout>
              <Users />
            </ProtectedLayout>
          }
        />

        <Route
          path="/monitoring"
          element={
            <ProtectedLayout>
              <Monitoring />
            </ProtectedLayout>
          }
        />

        <Route
          path="/whatsapp-engine"
          element={
            <ProtectedLayout>
              <WhatsAppEngine />
            </ProtectedLayout>
          }
        />

        <Route path="*" element={<Navigate to="/dashboard" />} />
      </Routes>
    </BrowserRouter>
  );
}
