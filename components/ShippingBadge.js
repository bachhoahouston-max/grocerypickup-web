import { Box, Truck } from "lucide-react";
import { useTranslation } from "react-i18next";

const BADGES = {
  nationwide: {
    label: "Nationwide Shipping",
    icon: Box,
    className: "bg-[#DFFBD8] border-[#1A9A1A] text-[#046A04]",
  },
  houston: {
    label: "Houston Only",
    icon: Truck,
    className: "bg-[#DDEEFF] border-[#0B55D8] text-[#0050DC]",
  },
};

// Storage Type and Shipping Availability (admin "Product Availability") each
// point to one badge. One of them alone is enough; if they point to different
// badges, or neither is set, there is no badge.
export const getShippingBadge = (product) => {
  const nationwide =
    product?.storageType === "room_temperature" || product?.isShipmentAvailable === true;
  const houston =
    product?.storageType === "refrigerated_frozen" || product?.isShipmentAvailable === false;

  if (nationwide === houston) return null;
  return nationwide ? BADGES.nationwide : BADGES.houston;
};

// Takes h-7 in total; cards shorten their image by the same amount so product
// names stay aligned with cards that have no badge.
const ShippingBadge = ({ product }) => {
  const { t } = useTranslation();
  const badge = getShippingBadge(product);
  if (!badge) return null;
  const Icon = badge.icon;

  return (
    <div className="h-7 px-1 flex items-center">
      <span
        className={`flex items-center gap-1.5 h-6 w-[88%] px-2 rounded-full border text-[12px] font-bold whitespace-nowrap overflow-hidden ${badge.className}`}
      >
        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className="w-px h-3.5 bg-current shrink-0" aria-hidden="true" />
        <span className="truncate">{t(badge.label)}</span>
      </span>
    </div>
  );
};

export default ShippingBadge;
