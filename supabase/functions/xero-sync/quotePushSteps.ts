/** Draft content posts omit Status; terminal quotes must never move backwards. */
export function quotePushSteps(current: string | null, target: string): (string | null)[] {
  if (current && !["DRAFT", "SENT"].includes(current)) {
    if (current !== target) throw new Error(`Xero quote is ${current}; cannot change it to ${target}`);
    return [];
  }
  if (target === "DRAFT") return [null];
  if (target === "SENT") return ["SENT"];
  if (!["ACCEPTED", "DECLINED"].includes(target)) throw new Error(`Unsupported Xero quote status: ${target}`);
  return current === "SENT" ? [target] : ["SENT", target];
}