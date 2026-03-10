function isEmpty(value) {
  return value === undefined || value === null || String(value).trim() === "";
}

function authLogin(body) {
  if (isEmpty(body.username) || isEmpty(body.password)) {
    return "Username dan password harus diisi";
  }
  return null;
}

function authRegister(body) {
  if (isEmpty(body.username) || isEmpty(body.password)) {
    return "Username dan password harus diisi";
  }

  const role = String(body.role || "staff");
  if (!["admin", "staff"].includes(role)) {
    return "Role harus admin atau staff";
  }

  if (String(body.password).length < 6) {
    return "Password minimal 6 karakter";
  }

  return null;
}

function authUpdateUser(body) {
  if (isEmpty(body.username)) {
    return "Username harus diisi";
  }

  const role = String(body.role || "staff");
  if (!["admin", "staff"].includes(role)) {
    return "Role harus admin atau staff";
  }

  if (!isEmpty(body.password) && String(body.password).length < 6) {
    return "Password minimal 6 karakter";
  }

  return null;
}

function nasabahCreate(body) {
  if (isEmpty(body.nama) || isEmpty(body.nomor)) {
    return "Nama dan nomor wajib diisi";
  }
  if (body.tagihan !== undefined && Number.isNaN(Number(body.tagihan))) {
    return "Tagihan harus berupa angka";
  }
  return null;
}

function nasabahUpdate(body) {
  return nasabahCreate(body);
}

function templateCreate(body) {
  if (isEmpty(body.nama_template) || isEmpty(body.isi)) {
    return "Nama template dan isi wajib diisi";
  }
  return null;
}

function templateUpdate(body) {
  return templateCreate(body);
}

function pesanSendManual(body) {
  if (!body.nasabah_id) {
    return "nasabah_id harus diisi";
  }
  if (!body.template_id && isEmpty(body.custom_message)) {
    return "template_id atau custom_message harus diisi";
  }
  return null;
}

function pesanBlast(body) {
  if (!body.template_id) {
    return "template_id harus diisi";
  }
  if (body.nasabah_ids && !Array.isArray(body.nasabah_ids)) {
    return "nasabah_ids harus array";
  }
  return null;
}

function dncCreate(body) {
  if (isEmpty(body.nomor)) {
    return "nomor harus diisi";
  }
  return null;
}

function schedulerCreate(body) {
  if (!body.template_id) {
    return "template_id harus diisi";
  }
  if (isEmpty(body.scheduled_at)) {
    return "scheduled_at harus diisi";
  }
  if (body.nasabah_ids && !Array.isArray(body.nasabah_ids)) {
    return "nasabah_ids harus array";
  }
  return null;
}

module.exports = {
  authLogin,
  authRegister,
  authUpdateUser,
  nasabahCreate,
  nasabahUpdate,
  templateCreate,
  templateUpdate,
  pesanSendManual,
  pesanBlast,
  dncCreate,
  schedulerCreate,
};
