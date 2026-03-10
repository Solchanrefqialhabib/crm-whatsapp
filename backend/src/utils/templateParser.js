function parseTemplate(template, data) {
  return template
    .replace(/{nama}/g, data.nama || "")
    .replace(/{tagihan}/g, data.tagihan || "")
    .replace(/{nomor}/g, data.nomor || "")
    .replace(/{tanggal}/g, data.tanggal || "")
    .replace(/{status}/g, data.status || "")
    .replace(/{catatan}/g, data.catatan || "");
}

module.exports = parseTemplate;
