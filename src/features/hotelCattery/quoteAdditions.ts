export interface HotelShopItem {
  product_id: string;
  description: string;
  quantity: number;
  unit_price: number;
}

export function hotelTransportPreview(pickup: boolean, dropoff: boolean, defaultFee: number, suburbFees: Record<string, number> = {}, suburb?: string | null) {
  const fee = Number(suburb && Object.prototype.hasOwnProperty.call(suburbFees, suburb) ? suburbFees[suburb] : defaultFee);
  return [
    ...(pickup ? [{ label: "Transport — collection (check-in)", total: fee }] : []),
    ...(dropoff ? [{ label: "Transport — drop-off (check-out)", total: fee }] : []),
  ];
}

export function hotelShopTotal(items: HotelShopItem[]) {
  return items.reduce((sum, item) => sum + Math.round(item.quantity * item.unit_price * 100) / 100, 0);
}

export function hotelShopPayload(items: HotelShopItem[]) {
  return items.map(({ product_id, quantity }) => ({ product_id, quantity }));
}