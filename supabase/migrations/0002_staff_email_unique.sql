-- Needed so the Firestore->Postgres migration script can safely upsert
-- staff rows by email (staff.slug is optional and not always present).
alter table public.staff add constraint staff_email_unique unique (email);
