import { assertEquals, assertThrows } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { quotePushSteps } from "./quotePushSteps.ts";

Deno.test("draft creation and updates omit the rejected DRAFT status", () => {
  assertEquals(quotePushSteps(null, "DRAFT"), [null]);
  assertEquals(quotePushSteps("DRAFT", "DRAFT"), [null]);
});
Deno.test("accepted quotes progress through SENT without posting DRAFT", () => {
  assertEquals(quotePushSteps(null, "ACCEPTED"), ["SENT", "ACCEPTED"]);
  assertEquals(quotePushSteps("DRAFT", "ACCEPTED"), ["SENT", "ACCEPTED"]);
  assertEquals(quotePushSteps("SENT", "ACCEPTED"), ["ACCEPTED"]);
});
Deno.test("already accepted quotes do not resend or regress", () => {
  assertEquals(quotePushSteps("ACCEPTED", "ACCEPTED"), []);
  assertThrows(() => quotePushSteps("ACCEPTED", "SENT"));
});
Deno.test("sent content refresh and declined progression stay valid", () => {
  assertEquals(quotePushSteps("SENT", "SENT"), ["SENT"]);
  assertEquals(quotePushSteps("DRAFT", "DECLINED"), ["SENT", "DECLINED"]);
  assertEquals(quotePushSteps("DECLINED", "DECLINED"), []);
});