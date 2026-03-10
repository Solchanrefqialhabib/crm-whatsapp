SET @fk_name := (
  SELECT CONSTRAINT_NAME
  FROM information_schema.KEY_COLUMN_USAGE
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'pesan_log'
    AND COLUMN_NAME = 'nasabah_id'
    AND REFERENCED_TABLE_NAME = 'nasabah'
  LIMIT 1
);

SET @drop_sql := IF(
  @fk_name IS NOT NULL,
  CONCAT('ALTER TABLE pesan_log DROP FOREIGN KEY ', @fk_name),
  'SELECT 1'
);
PREPARE stmt_drop FROM @drop_sql;
EXECUTE stmt_drop;
DEALLOCATE PREPARE stmt_drop;

ALTER TABLE pesan_log MODIFY nasabah_id INT NULL;

ALTER TABLE pesan_log
  ADD CONSTRAINT fk_pesan_log_nasabah
  FOREIGN KEY (nasabah_id) REFERENCES nasabah(id)
  ON DELETE CASCADE
  ON UPDATE RESTRICT;
