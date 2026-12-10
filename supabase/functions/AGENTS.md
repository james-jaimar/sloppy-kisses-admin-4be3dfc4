- Yoco online checkout: key entered in Settings → Payment providers; yoco-connect registers the webhook via the Yoco API and stores its secret in payment_providers.settings; yoco-webhook verifies Standard Webhooks signatures and records payments locally only (never Xero).

- Hotel quotes accepted online issue their invoice at acceptance (hotel_private.invoice_accepted_quote); staff confirm reuses it. Why: team wants deposit requested immediately.
- Hotel-linked transport legs bill on the hotel quote/invoice (hotel_transport lines), never their own invoice. Why: avoid double billing.
- Mobile grooming invoices issue immediately, due the day before the visit; parlour keeps scheduled release. Why: mobile requires prepayment.
- Xero payment accounts are BANK-type only, stored by Code or AccountID when uncoded. Why: payments must post to bank accounts.
- Yoco availability uses invoice_yoco_enabled for public invoices, email links and checkout; the lead booking owns combined invoices. Why: department choices must agree and cannot be bypassed through old links.
- Invoice reminders include issued invoices, record only confirmed delivery, and deduplicate same-day sends; permission-checked catch-up is hotel-only. Why: restore missed balance requests without chasing unrelated old debt or duplicate emails.
- Comms previews read immutable rendered delivery bodies from email_log, never regenerate old email HTML; invoice downloads use the current invoice PDF and attachment names record what was sent. Why: audit previews must not pretend current templates are historical emails.
- Immediate Comms resend targets one event, checks the caller's comms.send permission before requeueing, and retains quiet hours, opt-outs, send locks and atomic delivery claims. Why: resend must not bypass safety or duplicate cron delivery.
