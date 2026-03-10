import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { authAPI } from "../services/api";

const CREATE_FORM = {
  username: "",
  password: "",
  role: "staff",
};

const EDIT_FORM = {
  username: "",
  password: "",
  role: "staff",
};

export default function Users() {
  const navigate = useNavigate();

  let currentUser = {};
  try {
    currentUser = JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    currentUser = {};
  }

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [savingCreate, setSavingCreate] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [createForm, setCreateForm] = useState(CREATE_FORM);
  const [editForm, setEditForm] = useState(EDIT_FORM);
  const [editingId, setEditingId] = useState(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isAdmin = currentUser.role === "admin";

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

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await authAPI.getUsers();
      setItems(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch (apiError) {
      if (handleAuthError(apiError)) {
        return;
      }
      setError(apiError.response?.data?.message || "Gagal memuat user");
    } finally {
      setLoading(false);
    }
  }, [handleAuthError]);

  useEffect(() => {
    if (!isAdmin) {
      navigate("/dashboard");
      return;
    }
    loadUsers();
  }, [isAdmin, loadUsers, navigate]);

  const canDelete = useMemo(() => {
    return (id) => Number(id) !== Number(currentUser.id);
  }, [currentUser.id]);

  const handleCreateUser = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!createForm.username.trim() || !createForm.password.trim()) {
      setError("Username dan password wajib diisi");
      return;
    }

    if (createForm.password.length < 6) {
      setError("Password minimal 6 karakter");
      return;
    }

    try {
      setSavingCreate(true);

      await authAPI.register(
        createForm.username.trim(),
        createForm.password.trim(),
        createForm.role
      );

      setCreateForm(CREATE_FORM);
      setMessage("User berhasil dibuat");
      await loadUsers();
    } catch (apiError) {
      if (handleAuthError(apiError)) return;
      setError(apiError.response?.data?.message || "Gagal membuat user");
    } finally {
      setSavingCreate(false);
    }
  };

  const startEdit = (user) => {
    setEditingId(user.id);
    setEditForm({
      username: user.username || "",
      password: "",
      role: user.role || "staff",
    });
    setError("");
    setMessage("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm(EDIT_FORM);
  };

  const handleUpdateUser = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!editingId) return;
    if (!editForm.username.trim()) {
      setError("Username wajib diisi");
      return;
    }
    if (editForm.password && editForm.password.length < 6) {
      setError("Password minimal 6 karakter");
      return;
    }

    try {
      setSavingEdit(true);

      await authAPI.updateUser(editingId, {
        username: editForm.username.trim(),
        role: editForm.role,
        password: editForm.password.trim() || undefined,
      });

      setMessage("User berhasil diperbarui");
      cancelEdit();
      await loadUsers();
    } catch (apiError) {
      if (handleAuthError(apiError)) return;
      setError(apiError.response?.data?.message || "Gagal memperbarui user");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteUser = async (id) => {
    const confirmed = window.confirm("Hapus user ini?");
    if (!confirmed) return;

    try {
      setDeletingId(id);
      setError("");
      setMessage("");
      await authAPI.deleteUser(id);
      setMessage("User berhasil dihapus");
      await loadUsers();
    } catch (apiError) {
      if (handleAuthError(apiError)) return;
      setError(apiError.response?.data?.message || "Gagal menghapus user");
    } finally {
      setDeletingId(null);
    }
  };

  return (
  <div className="space-y-6 w-full">

    {/* HEADER */}

    <section className="panel p-5 md:p-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

        <div>
          <h1 className="section-title">Manajemen User</h1>
          <p className="section-subtitle">
            Kelola akun staff dan admin yang memiliki akses ke sistem.
          </p>
        </div>

        <div className="flex gap-3 text-sm">

          <div className="panel-soft px-3 py-2">
            Total User: <span className="font-bold">{items.length}</span>
          </div>

          <div className="panel-soft px-3 py-2">
            Admin:{" "}
            <span className="font-bold">
              {items.filter((u) => u.role === "admin").length}
            </span>
          </div>

          <div className="panel-soft px-3 py-2">
            Staff:{" "}
            <span className="font-bold">
              {items.filter((u) => u.role === "staff").length}
            </span>
          </div>

        </div>

      </div>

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

      {/* CREATE USER */}

      <form
        onSubmit={handleCreateUser}
        className="grid grid-cols-1 md:grid-cols-4 gap-3 mt-5"
      >
        <input
          className="input"
          placeholder="Username baru"
          value={createForm.username}
          onChange={(e) =>
            setCreateForm({ ...createForm, username: e.target.value })
          }
        />

        <input
          type="password"
          className="input"
          placeholder="Password"
          value={createForm.password}
          onChange={(e) =>
            setCreateForm({ ...createForm, password: e.target.value })
          }
        />

        <select
          className="select"
          value={createForm.role}
          onChange={(e) =>
            setCreateForm({ ...createForm, role: e.target.value })
          }
        >
          <option value="staff">staff</option>
          <option value="admin">admin</option>
        </select>

        <button
          type="submit"
          disabled={savingCreate}
          className="btn-primary disabled:opacity-50"
        >
          {savingCreate ? "Menyimpan..." : "Tambah User"}
        </button>
      </form>
    </section>

    {/* USER TABLE */}

    <section className="panel p-5 md:p-6">

      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold">Daftar User</h2>
      </div>

      {loading ? (
        <p className="text-slate-600">Memuat user...</p>
      ) : (
        <div className="overflow-auto rounded-xl border border-slate-200 bg-white">

          <table className="w-full min-w-[900px]">

            <thead className="bg-slate-50 text-slate-600 text-sm">
              <tr>
                <th className="p-3 text-left">User</th>
                <th className="p-3 text-left">Role</th>
                <th className="p-3 text-left">Created</th>
                <th className="p-3 text-left">Aksi</th>
              </tr>
            </thead>

            <tbody>

              {items.map((item) => {
                const isEditing = Number(editingId) === Number(item.id);

                return (
                  <tr
                    key={item.id}
                    className="border-t hover:bg-slate-50 transition align-top"
                  >

                    {/* USERNAME */}

                    <td className="p-3">
                      <div className="flex items-center gap-2">

                        <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-xs font-bold">
                          {item.username?.charAt(0).toUpperCase()}
                        </div>

                        {isEditing ? (
                          <input
                            className="input"
                            value={editForm.username}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                username: e.target.value,
                              })
                            }
                          />
                        ) : (
                          <span>{item.username}</span>
                        )}

                      </div>
                    </td>

                    {/* ROLE */}

                    <td className="p-3">
                      {isEditing ? (
                        <select
                          className="select"
                          value={editForm.role}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              role: e.target.value,
                            })
                          }
                        >
                          <option value="staff">staff</option>
                          <option value="admin">admin</option>
                        </select>
                      ) : (
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold
                          ${
                            item.role === "admin"
                              ? "bg-purple-100 text-purple-700"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {item.role}
                        </span>
                      )}
                    </td>

                    {/* CREATED */}

                    <td className="p-3 text-sm text-slate-600">
                      {item.created_at
                        ? new Date(item.created_at).toLocaleString("id-ID")
                        : "-"}

                      {Number(currentUser.id) === Number(item.id) && (
                        <span className="ml-2 inline-flex rounded-full bg-amber-100 text-amber-700 px-2 py-0.5 text-xs">
                          akun saya
                        </span>
                      )}
                    </td>

                    {/* ACTION */}

                    <td className="p-3">
                      {isEditing ? (
                        <form
                          onSubmit={handleUpdateUser}
                          className="space-y-2"
                        >

                          <input
                            type="password"
                            className="input"
                            placeholder="Password baru (opsional)"
                            value={editForm.password}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                password: e.target.value,
                              })
                            }
                          />

                          <div className="flex gap-2">

                            <button
                              type="submit"
                              disabled={savingEdit}
                              className="btn-primary disabled:opacity-50"
                            >
                              {savingEdit ? "Menyimpan..." : "Simpan"}
                            </button>

                            <button
                              type="button"
                              className="btn-outline"
                              onClick={cancelEdit}
                            >
                              Batal
                            </button>

                          </div>
                        </form>
                      ) : (
                        <div className="flex items-center gap-2">

                          <button
                            type="button"
                            className="btn-outline px-3 py-1.5"
                            onClick={() => startEdit(item)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 disabled:opacity-50"
                            onClick={() => handleDeleteUser(item.id)}
                            disabled={!canDelete(item.id) || deletingId === item.id}
                          >
                            {deletingId === item.id
                              ? "Menghapus..."
                              : "Hapus"}
                          </button>

                        </div>
                      )}
                    </td>

                  </tr>
                );
              })}

              {items.length === 0 && (
                <tr>
                  <td colSpan="4" className="p-6 text-center text-slate-500">
                    Belum ada user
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
