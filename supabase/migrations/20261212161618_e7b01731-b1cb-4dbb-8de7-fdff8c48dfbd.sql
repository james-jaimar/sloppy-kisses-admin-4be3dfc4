-- Align customer-facing invoice copy: new-system note + "excuse us if we missed a payment".
-- Only message template copy changes; no invoice, payment or delivery data is touched.

UPDATE public.message_templates
SET body = replace(
      body,
      'Note note that we have recently em"barked" on implementing a new system, so do let us know if we have made any errors.',
      'A quick note: we''ve recently moved onto a new booking and billing system, so please let us know if anything on this invoice looks off.'
    ),
    updated_at = now()
WHERE event_code = 'invoice_issued'
  AND channel = 'email'
  AND body LIKE '%recently em"barked"%';

UPDATE public.message_templates
SET body = $$Hi {{customer.first_name}},

A friendly reminder that invoice {{invoice.number}} for {{invoice.balance}} is still outstanding.

A quick note: we've recently moved onto a new booking and billing system, so please forgive us if this reminder crossed paths with a payment you've already made — if so, thank you, and you can safely ignore this note.

Thanks,
{{tenant.name}}$$,
    updated_at = now()
WHERE event_code = 'invoice_reminder'
  AND channel = 'email';