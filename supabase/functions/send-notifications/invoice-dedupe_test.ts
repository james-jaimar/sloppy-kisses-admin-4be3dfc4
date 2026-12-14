import { assertEquals, assertStringIncludes } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  guardSend,
  hasRecentInitialInvoiceEmail,
  INITIAL_INVOICE_RESEND_WINDOW_MS,
  type InvoiceDeliveryLogRow,
} from "../_shared/send-guard.ts";

const NOW = new Date("2026-12-14T08:41:00.000Z");

function delivery(templateCode: string, minutesAgo: number, to = "melissa@nightguard.co.za"): InvoiceDeliveryLogRow {
  return {
    to_email: to,
    template_code: templateCode,
    created_at: new Date(NOW.getTime() - minutesAgo * 60_000).toISOString(),
  };
}

Deno.test("direct and notification invoice emails deduplicate each other", () => {
  assertEquals(hasRecentInitialInvoiceEmail([delivery("invoice_send", 1)], "Melissa@Nightguard.co.za", NOW), true);
  assertEquals(hasRecentInitialInvoiceEmail([delivery("notify.invoice_issued", 1)], "melissa@nightguard.co.za", NOW), true);
});

Deno.test("invoice duplicate guard expires after fifteen minutes", () => {
  assertEquals(INITIAL_INVOICE_RESEND_WINDOW_MS, 15 * 60 * 1000);
  assertEquals(hasRecentInitialInvoiceEmail([delivery("invoice_send", 14.99)], "melissa@nightguard.co.za", NOW), true);
  assertEquals(hasRecentInitialInvoiceEmail([delivery("invoice_send", 15.01)], "melissa@nightguard.co.za", NOW), false);
});

Deno.test("duplicate guard does not block another recipient or another email kind", () => {
  assertEquals(hasRecentInitialInvoiceEmail([delivery("invoice_send", 1, "other@example.com")], "melissa@nightguard.co.za", NOW), false);
  assertEquals(hasRecentInitialInvoiceEmail([delivery("invoice_reminder", 1)], "melissa@nightguard.co.za", NOW), false);
  assertEquals(hasRecentInitialInvoiceEmail([delivery("notify.invoice_paid", 1)], "melissa@nightguard.co.za", NOW), false);
});

function fakeAdmin(recent: InvoiceDeliveryLogRow[], blocked: Record<string, unknown>[]) {
  return {
    from(table: string) {
      if (table === "comms_settings") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: { sending_enabled: true, test_recipient_allowlist: [] }, error: null }),
            }),
          }),
        };
      }
      if (table === "email_log") {
        return {
          select: () => {
            const query: Record<string, unknown> = {};
            for (const method of ["eq", "in", "gte", "order"]) query[method] = () => query;
            query.limit = async () => ({ data: recent, error: null });
            return query;
          },
          insert: async (row: Record<string, unknown>) => {
            blocked.push(row);
            return { error: null };
          },
        };
      }
      throw new Error(`Unexpected table ${table}`);
    },
  } as any;
}

Deno.test("shared guard blocks and audits the second invoice delivery path", async () => {
  const blocked: Record<string, unknown>[] = [];
  const admin = fakeAdmin([{
    to_email: "melissa@nightguard.co.za",
    template_code: "invoice_send",
    created_at: new Date(Date.now() - 60_000).toISOString(),
  }], blocked);
  const gate = await guardSend(admin, {
    tenantId: "tenant-1",
    recipient: "melissa@nightguard.co.za",
    subject: "Invoice INV-70624 from Sloppy Kisses",
    templateCode: "notify.invoice_issued",
    invoiceId: "invoice-1",
  });
  assertEquals(gate.allowed, false);
  assertStringIncludes(gate.reason ?? "", "last 15 minutes");
  assertEquals(blocked.length, 1);
  assertEquals(blocked[0].template_code, "notify.invoice_issued");
  assertEquals(blocked[0].invoice_id, "invoice-1");
});
