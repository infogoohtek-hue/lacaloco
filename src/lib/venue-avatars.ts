export const venueAvatarIds = ["pot", "soup", "sandwich", "coffee", "dessert"] as const;

export type VenueAvatarId = (typeof venueAvatarIds)[number];

export const venueAvatarLabels: Record<VenueAvatarId, string> = {
  pot: "Nồi món ăn",
  soup: "Tô bún / phở",
  sandwich: "Bánh mì",
  coffee: "Ly cà phê",
  dessert: "Kem",
};
