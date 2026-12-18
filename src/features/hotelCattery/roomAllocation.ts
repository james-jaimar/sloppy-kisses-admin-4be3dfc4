export function hotelResourceType(species: string | null | undefined) {
  return species === "cat" ? "cattery_area" : "hotel_area";
}

export function roomAllowsPet(room: { type: string; hotel_species?: string | null }, species: string | null | undefined) {
  const roomSpecies = room.hotel_species ?? (room.type === "cattery_area" ? "cat" : "dog");
  return room.type === hotelResourceType(species) && roomSpecies === species;
}

export function petRoomId(
  pet: { species: string | null; resource_id?: string | null },
  booking: { resource_id: string | null; resource: { type: string; hotel_species?: string | null } | null },
) {
  if (pet.resource_id) return pet.resource_id;
  return booking.resource && roomAllowsPet(booking.resource, pet.species) ? booking.resource_id : null;
}

export function petsInRoom<T extends { species: string | null; resource_id?: string | null }>(
  pets: T[], booking: { resource_id: string | null; resource: { type: string; hotel_species?: string | null } | null }, roomId: string | null,
) {
  return pets.filter(p => petRoomId(p, booking) === roomId);
}