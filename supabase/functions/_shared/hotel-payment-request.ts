export function hotelPaymentRequest(total: number, paid: number, balance: number, daysToArrival: number, cutoff: number, depositPct: number) {
  const fullBalance = daysToArrival <= cutoff;
  const required = fullBalance ? balance : Math.min(balance, Math.max(0, Math.round((total * depositPct / 100 - paid) * 100) / 100));
  return { fullBalance, required };
}

export function delivered(responseOk: boolean, body: { ok?: boolean; blocked?: boolean }) {
  return responseOk && body.ok === true && body.blocked !== true;
}