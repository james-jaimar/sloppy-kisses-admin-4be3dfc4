import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { styleBodyHtml, textToParagraphs, textToEmailRows } from "./html-email.ts";
import { renderBrandedHtml } from "./comms-transport.ts";
import { buildQuoteEmail } from "./quote-email.ts";

Deno.test("plain text becomes fixed-height paragraphs, not chains of line breaks", () => {
  const html = textToParagraphs("Hi Sam,\n\nInvoice attached.\nTotal: R675.00\n\n\nThank you");
  assertEquals(html.match(/<p /g)?.length, 3);
  assert(html.includes("Invoice attached.<br/>Total: R675.00"));
  assert(!html.includes("<br/><br/>"));
  assert(!/line-height:\s*[\d.]+[;"]/.test(html), "no unitless line-height");
  assertEquals(html.match(/mso-line-height-rule:exactly/g)?.length, 3);
});

Deno.test("rich template bodies carry only fixed line-heights", () => {
  const html = styleBodyHtml("<h2>Hi</h2><p>One</p><ul><li>Two</li></ul><blockquote>Three</blockquote>");
  assert(!/line-height:\s*[\d.]+[;"]/.test(html));
  assert(html.includes("line-height:25px;mso-line-height-rule:exactly"));
});

Deno.test("plain email spacing belongs to text cells, not inherited layout or paragraph margins", () => {
  const html = textToEmailRows("Hi Sam,\r\n\r\nInvoice attached.\r\nTotal: R675.00\r\n\r\nThank you");
  assertEquals(html.match(/<tr>/g)?.length, 3);
  assertEquals(html.match(/<p style="margin:0;padding:0/g)?.length, 3);
  assertEquals(html.match(/padding:0 0 14px/g)?.length, 2);
  assert(html.includes("Invoice attached.<br/>Total: R675.00"));
  assert(html.includes("table-layout:fixed"));
  assert(!html.includes("<br/><br/>"));
});

Deno.test("mobile wrapper is fluid and has no body-level inherited line-height", () => {
  const html = renderBrandedHtml(null, "Sloppy Kisses", "Hi Sam,\n\nInvoice attached.");
  const body = html.match(/<body[^>]*>/)?.[0] ?? "";
  assert(!body.includes("line-height"));
  assert(!html.includes('<div style="font-size:15px'));
  assert(html.includes("width:100%;background:#ffffff"));
  assert(html.includes("max-width:560px;table-layout:fixed"));
});

Deno.test("quote intro uses the same explicit row spacing and fluid wrapper", () => {
  const { html } = buildQuoteEmail({ tenantName: "Sloppy Kisses", brandColour: "#F26D6D",
    customerFirstName: "Sam", quoteNumber: "Q-1", petNames: ["Blu"], total: 360, deposit: 180,
    intro: "Hi Sam,\n\nYour quote is attached." });
  assert(!html.match(/<body[^>]*>/)?.[0].includes("line-height"));
  assert(html.includes("width:100%;max-width:600px;table-layout:fixed"));
  assert(html.includes('<p style="margin:0;padding:0'));
  assert(!/line-height:\s*[\d.]+[;"']/.test(html));
});

Deno.test("invoice email pay button uses no Outlook-only drawing and keeps its link", () => {
  const html = renderBrandedHtml(null, "Sloppy Kisses", "Hi Sam,\n\nInvoice attached.", {
    heading: "Invoice INV-1",
    cta: { label: "Pay R675.00 securely online", url: "https://example.com/i/abc", caption: "Card payment via Yoco" },
  });
  assert(!html.includes("v:roundrect"));
  assert(!html.includes("[if !mso]"));
  assert(html.includes('href="https://example.com/i/abc"'));
  assert(html.includes("Pay R675.00 securely online"));
  assert(!/line-height:\s*[\d.]+[;"]/.test(html));
  const unsafe = renderBrandedHtml(null, "Sloppy Kisses", "Hi", { cta: { label: "Pay", url: "javascript:alert(1)" } });
  assert(!unsafe.includes("javascript:"));
});
