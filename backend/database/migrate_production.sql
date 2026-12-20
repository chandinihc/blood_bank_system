-- Safe production migration for an existing BloodLink database.
-- This file uses IF NOT EXISTS and INSERT IGNORE. It does not reset or delete data.
SOURCE schema.sql;
SOURCE views.sql;
SOURCE triggers.sql;
SOURCE procedures.sql;
