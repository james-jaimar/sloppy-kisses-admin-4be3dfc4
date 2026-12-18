import { useState } from "react";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HotelExtrasPanel } from "./HotelExtrasPanel";

vi.mock("@tanstack/react-query", () => ({ useQuery: () => ({ data: [], isLoading: false }) }));
vi.mock("@/features/settings/hotelRateCardQueries", () => ({
  SIZE_BAND_ORDER: ["small", "medium", "large"],
  useHotelRateCards: () => ({ data: [
    { id: "hotel", species: "dog", accommodation_type: "hotel", display_name: "Hotel", nightly_rate_zar: 560, extra_pet_rate_zar: 460, peak_uplift_pct: 0 },
    { id: "vip", species: "dog", accommodation_type: "vip", display_name: "Admore's VIP", nightly_rate_zar: 800, extra_pet_rate_zar: 600, peak_uplift_pct: 0 },
    { id: "bird", species: "other", accommodation_type: "bird_hotel", display_name: "Bird Hotel", nightly_rate_zar: 120, extra_pet_rate_zar: 120, peak_uplift_pct: 0 },
    { id: "cat", species: "cat", accommodation_type: "cattery", display_name: "Cat Hotel", nightly_rate_zar: 300, extra_pet_rate_zar: 200, peak_uplift_pct: 0 },
  ] }),
  useHotelSurcharges: () => ({ data: [{ id: "walk", name: "Walk", code: "walk", price_zar: 100, per_night: true }] }),
  useBookingHotelSurcharges: () => ({ data: [] }),
}));
vi.mock("@/features/hotelCattery/queries", () => ({ useHotelWorkflowSettings: () => ({ data: {} }) }));

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const dog = { id: "dog1", name: "Dog one", species: "dog", size: null };
const secondDog = { ...dog, id: "dog2", name: "Dog two" };
const cat = { ...dog, id: "cat", name: "Cat one", species: "cat" };
describe("staff pet-change decision", () => {
  function setup(accept: boolean) {
    const prompt = vi.spyOn(window, "confirm").mockReturnValue(accept);
    const change = vi.fn();
    const props = { tenantId: "tenant", bookingId: "booking", species: "dog" as const, accommodationType: "hotel", onAccommodationChange: vi.fn(), startAt: null, endAt: null, petCount: 1, selection: [{ surcharge_id: "walk", quantity: 11, quantity_basis: "total" as const }], onSelectionChange: change };
    const view = render(<HotelExtrasPanel {...props} selectedPets={[dog]} />);
    return { prompt, change, props, view };
  }
  it("applies the offered 22 total walks after staff agree", () => {
    const { view, props, prompt, change } = setup(true);
    view.rerender(<HotelExtrasPanel {...props} petCount={2} selectedPets={[dog, secondDog]} />);
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenLastCalledWith([{ surcharge_id: "walk", quantity: 22, quantity_basis: "total" }]);
  });
  it("keeps 11 total walks when staff decline rescaling", () => {
    const { view, props, change } = setup(false);
    view.rerender(<HotelExtrasPanel {...props} petCount={2} selectedPets={[dog, secondDog]} />);
    expect(change).toHaveBeenLastCalledWith([{ surcharge_id: "walk", quantity: 11, quantity_basis: "total" }]);
  });
  it("does not offer more walks when the added pet is a cat", () => {
    const { view, props, prompt } = setup(true);
    view.rerender(<HotelExtrasPanel {...props} petCount={2} selectedPets={[dog, cat]} />);
    expect(prompt).not.toHaveBeenCalled();
  });
});

describe("staff accommodation selection", () => {
  function setup(pets: typeof dog[], initial: Record<string, string> = {}) {
    const persisted = vi.fn();
    function Booking() {
      const [accommodation, setAccommodation] = useState("hotel");
      const [perPet, setPerPet] = useState(initial);
      return <HotelExtrasPanel tenantId="tenant" bookingId={null} species="dog"
        accommodationType={accommodation} onAccommodationChange={setAccommodation}
        selectedPets={pets} petCount={pets.length} petAccommodations={perPet}
        onPetAccommodationChange={(id, value) => {
          persisted(id, value);
          setPerPet(previous => ({ ...previous, [id]: value }));
        }}
        startAt="2026-12-18T12:00:00Z" endAt="2026-12-19T12:00:00Z"
        selection={[]} onSelectionChange={vi.fn()} />;
    }
    return { ...render(<Booking />), persisted };
  }

  it("selects Bird Hotel for a bird and charges R120 for one night", () => {
    const bird = { ...dog, id: "bird", name: "Blu", species: "other" };
    const view = setup([bird]);
    expect((view.getByRole("combobox", { name: "Accommodation (rate card)" }) as HTMLSelectElement).value).toBe("bird_hotel");
    expect(view.persisted).toHaveBeenCalledWith("bird", "bird_hotel");
    expect(view.getByText(/Bird Hotel \(Blu\).*120/)).toBeTruthy();
    expect(view.queryByRole("option", { name: /Admore/ })).toBeNull();
  });

  it("charges each of two birds R120 without applying a dog rate", () => {
    const birds = [{ ...dog, id: "blu", name: "Blu", species: "other" }, { ...dog, id: "rio", name: "Rio", species: "other" }];
    const view = setup(birds);
    expect(view.getByText(/Bird Hotel \(Blu\).*120/)).toBeTruthy();
    expect(view.getByText(/Extra pet in Bird Hotel/)).toBeTruthy();
    expect(view.persisted).toHaveBeenCalledWith("rio", "bird_hotel");
    expect(view.queryByRole("option", { name: /Admore/ })).toBeNull();
  });

  it("changes a single pet's saved selection and preview through the only rate selector", () => {
    const view = setup([dog], { dog1: "hotel" });
    expect(view.queryByRole("combobox", { name: "Accommodation for Dog one" })).toBeNull();
    fireEvent.change(view.getByRole("combobox", { name: "Accommodation (rate card)" }), { target: { value: "vip" } });
    expect(view.persisted).toHaveBeenLastCalledWith("dog1", "vip");
    expect(view.getByText(/Admore's VIP \(Dog one\).*800/)).toBeTruthy();
    expect(view.queryByText(/Hotel \(Dog one\)/)).toBeNull();
  });

  it("shows the saved per-pet rate when reopening a single-pet stay", () => {
    const view = setup([dog], { dog1: "vip" });
    expect((view.getByRole("combobox", { name: "Accommodation (rate card)" }) as HTMLSelectElement).value).toBe("vip");
    expect(view.getByText(/Admore's VIP \(Dog one\).*800/)).toBeTruthy();
  });

  it("updates both dogs from the main selector but allows independent per-pet rates", () => {
    const view = setup([dog, secondDog], { dog1: "hotel", dog2: "hotel" });
    fireEvent.change(view.getByRole("combobox", { name: "Accommodation (rate card)" }), { target: { value: "vip" } });
    expect((view.getByRole("combobox", { name: "Accommodation for Dog one" }) as HTMLSelectElement).value).toBe("vip");
    expect((view.getByRole("combobox", { name: "Accommodation for Dog two" }) as HTMLSelectElement).value).toBe("vip");
    fireEvent.change(view.getByRole("combobox", { name: "Accommodation for Dog two" }), { target: { value: "hotel" } });
    expect(view.persisted).toHaveBeenLastCalledWith("dog2", "hotel");
    expect(view.getByText(/Admore's VIP \(Dog one\).*800/)).toBeTruthy();
    expect(view.getByText(/Hotel \(Dog two\).*560/)).toBeTruthy();
  });

  it("never replaces a cat's accommodation when applying a dog rate", () => {
    const view = setup([dog, cat], { dog1: "hotel", cat: "cattery" });
    view.persisted.mockClear();
    fireEvent.change(view.getByRole("combobox", { name: "Accommodation (rate card)" }), { target: { value: "vip" } });
    expect(view.persisted).toHaveBeenCalledWith("dog1", "vip");
    expect(view.persisted).not.toHaveBeenCalledWith("cat", expect.anything());
    expect((view.getByRole("combobox", { name: "Accommodation for Dog one" }) as HTMLSelectElement).value).toBe("vip");
    expect((view.getByRole("combobox", { name: "Accommodation for Cat one" }) as HTMLSelectElement).value).toBe("cattery");
    expect(view.getByText(/Cat Hotel \(Cat one\).*300/)).toBeTruthy();
  });
});