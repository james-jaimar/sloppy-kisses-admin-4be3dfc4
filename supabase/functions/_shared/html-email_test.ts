import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { styleBodyHtml, textToParagraphs } from "./html-email.ts";
import { renderBrandedHtml } from "./comms-transport.ts";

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
