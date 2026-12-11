/** Grooming end times are scheduling data, never customer collection promises. */
export function renderCustomerTemplate(tpl: string, ctx: Record<string, any>): string {
  const grooming = String(ctx.booking?.service_type ?? "").startsWith("grooming");
  const hidden = /^(booking\.(end_at|end_time|finish_time)|appointment\.(estimated_finish|end_at)|change\.(previous_end|new_end)|payload\.(from_end|to_end))$/;
  let source = tpl;
  if (grooming) {
    // Remove labelled clauses as well as their values in existing text/HTML templates.
    source = source.replace(/(?:estimated\s+(?:finish|completion)(?:\s+time)?(?:\s+(?:at|about))?|end(?:\s+time)?|(?:previous|new)\s+end)\s*:?\s*\{\{\s*([\w.]+)\s*\}\}/gi,
      (clause, path) => hidden.test(path) ? "" : clause);
  }
  return source.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, path) => {
    if (grooming && hidden.test(path)) return "";
    let value: any = ctx;
    for (const part of String(path).split(".")) {
      if (value == null) return "";
      value = value[part];
    }
    return value == null ? "" : String(value);
  });
}