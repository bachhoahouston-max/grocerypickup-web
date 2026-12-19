// The "Price" field (other_price) is the crossed-out original price shown next to
// the Offer Price (our_price). It is only worth showing when it is higher.
//
// Use this instead of `slot.other_price && (...)`: a stored 0 makes that
// expression render a stray "0" on the page, and an equal price shows the same
// amount twice with a "0% off" badge.
export const hasOriginalPrice = (slot, offerPrice = slot?.our_price) => {
  const original = Number(slot?.other_price);
  const offer = Number(offerPrice);
  return original > 0 && original > (Number.isFinite(offer) ? offer : 0);
};
