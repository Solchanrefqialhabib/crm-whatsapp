SET @has_total_nasabah := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'blast_campaign'
    AND COLUMN_NAME = 'total_nasabah'
);

SET @add_total_nasabah_sql := IF(
  @has_total_nasabah = 0,
  'ALTER TABLE blast_campaign ADD COLUMN total_nasabah INT DEFAULT 0 AFTER template_id',
  'SELECT 1'
);
PREPARE stmt_add_total_nasabah FROM @add_total_nasabah_sql;
EXECUTE stmt_add_total_nasabah;
DEALLOCATE PREPARE stmt_add_total_nasabah;

SET @has_total_target := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'blast_campaign'
    AND COLUMN_NAME = 'total_target'
);

SET @copy_total_target_sql := IF(
  @has_total_target > 0,
  'UPDATE blast_campaign SET total_nasabah = COALESCE(total_nasabah, total_target) WHERE total_target IS NOT NULL',
  'SELECT 1'
);
PREPARE stmt_copy_total_target FROM @copy_total_target_sql;
EXECUTE stmt_copy_total_target;
DEALLOCATE PREPARE stmt_copy_total_target;

SET @has_created_by := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'blast_campaign'
    AND COLUMN_NAME = 'created_by'
);

SET @add_created_by_sql := IF(
  @has_created_by = 0,
  'ALTER TABLE blast_campaign ADD COLUMN created_by INT NULL',
  'SELECT 1'
);
PREPARE stmt_add_created_by FROM @add_created_by_sql;
EXECUTE stmt_add_created_by;
DEALLOCATE PREPARE stmt_add_created_by;

SET @has_createdBy := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'blast_campaign'
    AND COLUMN_NAME = 'createdBy'
);

SET @copy_createdBy_sql := IF(
  @has_createdBy > 0,
  'UPDATE blast_campaign SET created_by = COALESCE(created_by, createdBy) WHERE createdBy IS NOT NULL',
  'SELECT 1'
);
PREPARE stmt_copy_createdBy FROM @copy_createdBy_sql;
EXECUTE stmt_copy_createdBy;
DEALLOCATE PREPARE stmt_copy_createdBy;

SET @has_nasabah_id := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'pesan_log'
    AND COLUMN_NAME = 'nasabah_id'
);

SET @add_nasabah_id_sql := IF(
  @has_nasabah_id = 0,
  'ALTER TABLE pesan_log ADD COLUMN nasabah_id INT NULL AFTER id',
  'SELECT 1'
);
PREPARE stmt_add_nasabah_id FROM @add_nasabah_id_sql;
EXECUTE stmt_add_nasabah_id;
DEALLOCATE PREPARE stmt_add_nasabah_id;

SET @has_error_message := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'pesan_log'
    AND COLUMN_NAME = 'error_message'
);

SET @has_error := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'pesan_log'
    AND COLUMN_NAME = 'error'
);

SET @add_error_message_sql := IF(
  @has_error_message = 0 AND @has_error = 0,
  'ALTER TABLE pesan_log ADD COLUMN error_message TEXT NULL',
  'SELECT 1'
);
PREPARE stmt_add_error_message FROM @add_error_message_sql;
EXECUTE stmt_add_error_message;
DEALLOCATE PREPARE stmt_add_error_message;
