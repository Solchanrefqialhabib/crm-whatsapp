const fs = require("fs");
const path = require("path");

const KEEP_DAYS = Number(process.env.BACKUP_KEEP_DAYS || 7);
const MAX_FILES = Number(process.env.BACKUP_MAX_FILES || 30);
const backupDir = path.resolve(__dirname, "../../backups");

function isBackupFile(fileName) {
  return fileName.startsWith("backup-") && fileName.endsWith(".json");
}

function runCleanup() {
  if (!fs.existsSync(backupDir)) {
    console.log("Folder backup belum ada, skip cleanup");
    return;
  }

  const now = Date.now();
  const maxAgeMs = KEEP_DAYS * 24 * 60 * 60 * 1000;
  const files = fs
    .readdirSync(backupDir)
    .filter(isBackupFile)
    .map((file) => {
      const fullPath = path.join(backupDir, file);
      const stat = fs.statSync(fullPath);
      return { file, fullPath, mtimeMs: stat.mtimeMs };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs);

  let deleted = 0;

  for (const item of files) {
    if (now - item.mtimeMs > maxAgeMs) {
      fs.unlinkSync(item.fullPath);
      deleted += 1;
    }
  }

  const remaining = fs
    .readdirSync(backupDir)
    .filter(isBackupFile)
    .map((file) => {
      const fullPath = path.join(backupDir, file);
      const stat = fs.statSync(fullPath);
      return { fullPath, mtimeMs: stat.mtimeMs };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs);

  if (remaining.length > MAX_FILES) {
    const overflow = remaining.slice(MAX_FILES);
    for (const item of overflow) {
      fs.unlinkSync(item.fullPath);
      deleted += 1;
    }
  }

  console.log(`Cleanup backup selesai. File dihapus: ${deleted}`);
}

try {
  runCleanup();
} catch (error) {
  console.error("Cleanup backup gagal:", error.message);
  process.exit(1);
}

