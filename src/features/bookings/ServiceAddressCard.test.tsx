import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ServiceAddressCard } from "./AddressGate";

vi.mock("@/features/customers/InlineAddressPicker", () => ({
  default: () => <div>Address picker</div>,
  emptyDraft: {},
  draftToPayload: vi.fn(),
}));

const booking = {
  id: "booking-1",
  customer_id: "customer-1",
  service_type: "grooming_mobile",
  service_address_id: "address-1",
  service_place_id: "place-1",
  service_address_text: "Unit 31 B4, 1 Herbert Rd, Petervale, Sandton, 2191",
  service_suburb: "Petervale",
  service_city: "Sandton",
  service_postcode: "2191",
  address: {
    gate_code: "4821",
    access_notes: "Use the side entrance",
    parking_notes: "Park by the oak tree",
  },
};

function renderCard(serviceType = "grooming_mobile") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ServiceAddressCard booking={{ ...booking, service_type: serviceType }} tenantId="tenant-1" />
    </QueryClientProvider>,
  );
}

afterEach(cleanup);

describe("ServiceAddressCard", () => {
  it("shows the booked address, driver notes and a place-specific map link", () => {
    renderCard();
    expect(screen.getByText(booking.service_address_text)).toBeVisible();
    expect(screen.getByText("4821")).toBeVisible();
    expect(screen.getByText("Use the side entrance")).toBeVisible();
    expect(screen.getByText("Park by the oak tree")).toBeVisible();
    expect(screen.getByRole("link", { name: "Open in Google Maps" })).toHaveAttribute(
      "href",
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(booking.service_address_text)}&query_place_id=place-1`,
    );
  });

  it("opens the existing address editor from the change action", () => {
    renderCard();
    fireEvent.click(screen.getByRole("button", { name: "Change address" }));
    expect(screen.getByRole("dialog")).toBeVisible();
    expect(screen.getByText("Address picker")).toBeVisible();
  });

  it("does not add a service-address card to an in-house appointment", () => {
    const { container } = renderCard("grooming_inhouse");
    expect(container).toBeEmptyDOMElement();
  });
});
