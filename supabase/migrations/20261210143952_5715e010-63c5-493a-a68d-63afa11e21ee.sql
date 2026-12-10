ALTER TABLE public.email_log ADD COLUMN body_html text, ADD COLUMN body_text text, ADD COLUMN from_email text, ADD COLUMN attachments jsonb, ADD COLUMN notification_event_id uuid;
CREATE INDEX email_log_notification_event_idx ON public.email_log (tenant_id, notification_event_id, created_at DESC) WHERE notification_event_id IS NOT NULL;
COMMENT ON COLUMN public.email_log.body_html IS 'Exact rendered HTML submitted to SMTP; historical emails remain null.';
COMMENT ON COLUMN public.email_log.attachments IS 'Attachment filenames and content types, not attachment contents.';