-- Safe hosted database migration for MySQL-compatible core tables and views.
-- Run triggers.sql and procedures.sql only on a MySQL server that supports them.
-- This file does not reset or delete data.
SOURCE schema.sql;
SOURCE views.sql;
