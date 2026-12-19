import React, { useContext, useRef, useState } from "react";
import { useRouter } from "next/router";
import { useTranslation } from "react-i18next";
import Link from "next/link";
import moment from "moment";
import { ChevronLeft, ChevronRight, Minus, Plus, ShoppingCart, X } from "lucide-react";
import { FaHeart, FaRegHeart } from "react-icons/fa6";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { cartContext, languageContext } from "@/pages/_app";
import { Api } from "@/services/service";
import { getProductReferralCode } from "@/services/affiliateReferral";
import constant from "@/services/constant";
import { hasOriginalPrice } from "@/services/price";

// Mobile layout of the product page, matching the app's product detail screen.

const GREEN = "#1A8F02";

const discountOf = (slot) => {
  const other = parseFloat(slot?.other_price);
  const our = parseFloat(slot?.our_price);
  return other && our ? (((other - our) / other) * 100).toFixed(0) : null;
};

// The description comes from a plain textarea, but older entries may hold markup.
const toPlainText = (value) =>
  String(value || "")
    .replace(/<(br|\/p|\/li|\/div)\s*\/?>/gi, "\n")
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .trim();

function MediaCarousel({ mediaItems, alt, onImagePress, closedLabel }) {
  const listRef = useRef(null);
  const videoRefs = useRef({});
  const [activeIndex, setActiveIndex] = useState(0);
  const hasMany = mediaItems.length > 1;
  const hasNext = activeIndex < mediaItems.length - 1;

  const slideWidth = () => listRef.current?.firstElementChild?.nextElementSibling?.offsetWidth || 1;

  const onScroll = () => {
    const next = Math.max(
      0,
      Math.min(mediaItems.length - 1, Math.round(listRef.current.scrollLeft / slideWidth()))
    );
    if (next !== activeIndex) {
      videoRefs.current[activeIndex]?.pause();
      setActiveIndex(next);
    }
  };

  const showNext = () => {
    listRef.current?.scrollTo({ left: (activeIndex + 1) * slideWidth(), behavior: "smooth" });
  };

  return (
    <div>
      <div className="relative h-[270px]">
        <div
          ref={listRef}
          onScroll={onScroll}
          className={`flex h-full overflow-x-auto snap-x snap-mandatory scrollbar-hides ${hasMany ? "scroll-pl-[12vw]" : ""}`}
        >
          {/* Spacers let the first and last slides rest in the same position as the others */}
          <div className={`shrink-0 ${hasMany ? "w-[12vw]" : "w-0"}`} />
          {mediaItems.map((media, i) => (
            <div
              key={`${media.src}-${i}`}
              className={`shrink-0 h-full p-[5px] snap-start transition-transform duration-200 ${hasMany ? "w-[60vw]" : "w-full"} ${i === activeIndex ? "scale-100" : "scale-[0.85]"}`}
            >
              {media.type === "image" ? (
                <img
                  src={media.src}
                  alt={alt || "Product image"}
                  loading={i === 0 ? "eager" : "lazy"}
                  className="w-full h-full object-contain cursor-pointer"
                  onClick={() => onImagePress(i)}
                />
              ) : (
                <video
                  ref={(el) => (videoRefs.current[i] = el)}
                  src={media.src}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-contain"
                />
              )}
            </div>
          ))}
          <div className={`shrink-0 ${hasMany ? "w-[28vw]" : "w-0"}`} />
        </div>

        {hasNext && (
          <>
            <div className="pointer-events-none absolute inset-y-0 right-0 w-[24vw] bg-gradient-to-r from-transparent to-[var(--web-background)]" />
            <button
              type="button"
              aria-label="Next image"
              onClick={showNext}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-white shadow-md flex items-center justify-center"
            >
              <ChevronRight size={22} color={GREEN} strokeWidth={3} />
            </button>
          </>
        )}

        {closedLabel && (
          <div className="pointer-events-none absolute inset-0 bg-black/40 flex items-center justify-center">
            <span className="bg-red-600 text-white text-[13px] font-bold px-3.5 py-2 rounded-full text-center">
              {closedLabel}
            </span>
          </div>
        )}
      </div>

      {hasMany && (
        <div className="flex flex-wrap justify-center gap-2.5 mt-2.5">
          {mediaItems.map((media, i) => (
            <span
              key={`dot-${i}`}
              className={`h-[9px] w-[9px] rounded-full ${i === activeIndex ? "bg-[#1A8F02]" : "bg-[#C4C4C4]"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ImageLightbox({ images, startIndex, onClose }) {
  const [current, setCurrent] = useState(startIndex);

  return (
    <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute top-4 right-4 z-10 p-2 text-white">
        <X size={28} />
      </button>
      <TransformWrapper key={current} initialScale={1} minScale={1} maxScale={8}>
        <TransformComponent wrapperStyle={{ width: "100%", height: "100%" }} contentStyle={{ width: "100%", height: "100%" }}>
          <img src={images[current]} alt="" className="w-full h-full object-contain" />
        </TransformComponent>
      </TransformWrapper>
      {images.length > 1 && (
        <div className="absolute bottom-8 inset-x-0 flex items-center justify-center gap-6 text-white">
          <button type="button" aria-label="Previous image" disabled={current === 0} onClick={() => setCurrent(current - 1)} className="p-2 disabled:opacity-30">
            <ChevronLeft size={28} />
          </button>
          <span className="text-sm">{current + 1} / {images.length}</span>
          <button type="button" aria-label="Next image" disabled={current === images.length - 1} onClick={() => setCurrent(current + 1)} className="p-2 disabled:opacity-30">
            <ChevronRight size={28} />
          </button>
        </div>
      )}
    </div>
  );
}

function FrequentlyBought({ products, seeAllUrl, loader, toaster }) {
  const router = useRouter();
  const { t } = useTranslation();
  const { lang } = useContext(languageContext);
  const [cartData, setCartData] = useContext(cartContext);

  if (!products?.length) return null;

  const isSameLine = (line, item) => line._id === item._id && (line.priceSlotIndex ?? 0) === 0;

  const addProduct = async (item) => {
    const inCart = cartData.find((line) => isSameLine(line, item))?.qty ?? 0;
    let stock;
    try {
      loader(true);
      const res = await Api("get", `checkQuantity/${item._id}`, "", router);
      stock = res.status ? res.data : { qty: 0 };
    } catch (err) {
      stock = { qty: 0 };
    }
    loader(false);

    if (stock.vendorClosed) {
      toaster({
        type: "error",
        message: t("{{name}} is currently closed. Ordering is unavailable right now.", {
          name: stock.vendorName || item?.vendor?.name || "This restaurant",
        }),
      });
      return;
    }

    if (inCart + 1 > (stock.qty ?? 0)) {
      toaster({
        type: "error",
        message: inCart
          ? t("Item is not available in this quantity in stock. Please choose a different item.")
          : t("This item is currently out of stock."),
      });
      return;
    }

    let updatedCart;
    if (inCart) {
      updatedCart = cartData.map((line) =>
        isSameLine(line, item)
          ? { ...line, qty: line.qty + 1, total: (Number(line.price || 0) * (line.qty + 1)).toFixed(2) }
          : line
      );
    } else {
      const newItem = {
        ...item,
        id: item._id,
        selectedColor: item?.varients?.[0] || {},
        selectedImage: item?.varients?.[0]?.image?.[0] || "",
        BarCode: item?.BarCode || "",
        qty: 1,
        price: item.price_slot?.[0]?.our_price ?? 0,
        total: Number(item.price_slot?.[0]?.our_price ?? 0),
        price_slot: item.price_slot?.[0] || {},
        priceSlotIndex: 0,
        productSource: "NORMAL",
      };
      const referralCode = getProductReferralCode(item.slug);
      if (referralCode) newItem.referralCode = referralCode;
      updatedCart = [...cartData, newItem];
    }

    setCartData(updatedCart);
    localStorage.setItem("addCartDetail", JSON.stringify(updatedCart));
    toaster({ type: "success", message: t("Product added to cart successfully!") });
  };

  return (
    <div className="-mx-2.5 my-3.5 py-2.5 rounded-xl bg-[#1A8F02]/[0.07]">
      <div className="flex items-center justify-between gap-2 px-2 mb-2">
        <h2 className="text-[17px] font-bold text-black truncate">{t("Frequently Bought Together")}</h2>
        {seeAllUrl && (
          <Link href={seeAllUrl} className="flex items-center shrink-0 text-[13px] font-semibold text-[#1A8F02]">
            {t("See all")}
            <ChevronRight size={16} strokeWidth={3} />
          </Link>
        )}
      </div>
      <div className="flex gap-2 px-2 overflow-x-auto scrollbar-hides">
        {products.map((item) => {
          const qtyInCart = cartData.find((line) => isSameLine(line, item))?.qty ?? 0;
          const isClosed = item?.vendor?.type === "restaurant" && item?.vendor?.isOpen === false;
          const isOutOfStock = item.Quantity <= 0;
          const price = item?.price_slot?.[0]?.our_price;
          const name = lang === "en" ? item?.name : item?.vietnamiesName || item?.name;

          return (
            <div key={item._id} className="shrink-0 w-[calc((100vw-72px)/3)] bg-white rounded-[10px] p-[7px]">
              <Link href={`/product-details/${item.slug}`}>
                <img src={item?.varients?.[0]?.image?.[0] || ""} alt={item?.imageAltName || name} loading="lazy" className="w-full h-[85px] object-contain" />
                <p className="mt-1 h-[30px] text-[11px] leading-[15px] font-medium text-black line-clamp-2">{name}</p>
              </Link>
              {isClosed || isOutOfStock ? (
                <p className="mt-1 h-7 text-[10px] leading-[14px] font-bold text-red-600 line-clamp-2">
                  {isClosed ? t("Ordering Window Closed") : t("Out of stock")}
                </p>
              ) : (
                <div className="mt-1 h-7 flex items-center justify-between gap-1">
                  <span className="text-[13px] font-bold text-[#1A8F02] truncate">
                    {price !== undefined ? `${constant.currency} ${Number(price).toFixed(2)}` : ""}
                  </span>
                  <button
                    type="button"
                    aria-label={t("ADD")}
                    onClick={() => addProduct(item)}
                    className={`shrink-0 h-6 w-7 rounded-[7px] border border-[#1A8F02] flex items-center justify-center ${qtyInCart > 0 ? "bg-[#1A8F02] text-white text-xs font-bold" : "text-[#1A8F02]"}`}
                  >
                    {qtyInCart > 0 ? qtyInCart : <Plus size={16} strokeWidth={3} />}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Reviews({ reviews, slug, onImagePress }) {
  const { t } = useTranslation();

  if (!reviews?.length) return null;

  return (
    <div className="mt-2.5 mb-3">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xl font-bold text-black">{t("Reviews")}</h2>
        <Link href={`/Reviews/${slug}`} className="text-[13px] font-semibold text-[#1A8F02]">
          {t("View All")}
        </Link>
      </div>
      <div className="flex gap-2 overflow-x-auto scrollbar-hides">
        {reviews.map((item, i) => (
          <div key={item?._id || i} className="shrink-0 w-[80vw] max-w-[320px] rounded-lg bg-[#F9F9F9] p-3">
            <div className="flex items-center gap-3 pt-2">
              <div className="h-10 w-10 shrink-0 rounded-full bg-[#D4AF37] text-white text-lg font-bold flex items-center justify-center">
                {item?.posted_by?.username?.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-base text-black">
                  {item?.posted_by?.username}
                  {item?.verified_buyer && <span className="ml-1.5 text-xs text-green-700">✓ {t("Verified Buyer")}</span>}
                </p>
                <p className="text-xs text-black">{moment(item?.createdAt).format("MMM DD, YYYY")}</p>
              </div>
            </div>
            <p className="pt-3 text-sm text-black break-words">{item?.description}</p>
            {item?.images?.length > 0 && (
              <div className={`pt-2 grid gap-1 ${item.images.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
                {item.images.slice(0, 4).map((src, index) => (
                  <button
                    type="button"
                    key={index}
                    onClick={() => onImagePress(item.images, index)}
                    className={`relative ${item.images.length === 1 ? "h-[120px]" : "h-20"}`}
                  >
                    <img src={src} alt="review" loading="lazy" className="w-full h-full object-cover rounded-lg" />
                    {index === 3 && item.images.length > 4 && (
                      <span className="absolute inset-0 rounded-lg bg-black/50 text-white font-semibold flex items-center justify-center">
                        +{item.images.length - 4}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function InfoBlock({ title, html }) {
  return (
    <div className="mt-2.5">
      <p className="text-sm font-medium text-black">{title}</p>
      <div className="text-sm text-[#222222] break-words" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}

function MobileProductDetail({
  product,
  mediaItems,
  priceSlots,
  alwaysShowSlots,
  priceIndex,
  selectedPrice,
  onSelectSlot,
  isVendorClosed,
  isInCart,
  availableQty,
  onAdd,
  onIncrease,
  onDecrease,
  onToggleFavourite,
  relatedProducts,
  reviews,
  seeAllUrl,
  loader,
  toaster,
}) {
  const { t } = useTranslation();
  const { lang } = useContext(languageContext);
  const [lightbox, setLightbox] = useState(null);

  const name = lang === "en" ? product?.name : product?.vietnamiesName || product?.name;
  const discount = discountOf(selectedPrice);

  const openProductImage = (mediaIndex) => {
    setLightbox({
      images: mediaItems.filter((m) => m.type === "image").map((m) => m.src),
      index: mediaItems.slice(0, mediaIndex).filter((m) => m.type === "image").length,
    });
  };

  const sortedSlots =
    priceSlots?.length > (alwaysShowSlots ? 0 : 1) && priceSlots[0]?.unit
      ? priceSlots
        .map((slot, originalIndex) => ({ slot, originalIndex }))
        .sort((a, b) =>
          Number(a.slot.our_price) === Number(b.slot.our_price)
            ? a.slot.value - b.slot.value
            : a.slot.our_price - b.slot.our_price
        )
      : [];

  return (
    <div className="px-5">
      {lightbox && <ImageLightbox images={lightbox.images} startIndex={lightbox.index} onClose={() => setLightbox(null)} />}

      <div className="flex items-start justify-between gap-3 mt-3 mb-2">
        <h1 className="text-xl font-bold text-black line-clamp-3">{name}</h1>
        <button type="button" aria-label="Favourite" onClick={onToggleFavourite} className="shrink-0 h-9 w-9 rounded-full bg-white shadow-md flex items-center justify-center">
          {product?.favourite ? <FaHeart className="h-5 w-5 text-red-600" /> : <FaRegHeart className="h-5 w-5 text-black" />}
        </button>
      </div>

      <div className="-mx-5">
        <MediaCarousel
          key={`${product?._id}-${mediaItems[0]?.src}`}
          mediaItems={mediaItems}
          alt={product?.imageAltName}
          onImagePress={openProductImage}
          closedLabel={isVendorClosed ? t("Ordering Window Closed") : null}
        />
      </div>

      {!isVendorClosed && selectedPrice?.our_price !== undefined && (
        <div className="flex items-center gap-3 mt-3">
          <span className="text-[26px] font-bold text-[#FF0000]">
            {constant.currency} {selectedPrice?.our_price}
          </span>
          {hasOriginalPrice(selectedPrice) ? (
            <>
              <span className="text-[15px] text-black line-through">
                {constant.currency} {selectedPrice.other_price}
              </span>
              {discount && (
                <span className="text-sm font-medium text-[#1A8F02] bg-[#1A8F02]/[0.12] px-3 py-1 rounded-full">
                  {t("{{percent}}% off", { percent: discount })}
                </span>
              )}
            </>
          ) : null}
        </div>
      )}

      <div className="my-3">
        {isVendorClosed ? (
          <div>
            <p className="rounded-full bg-[#DEDEDE] text-[#858080] text-base font-bold text-center px-6 py-2.5">
              {t("Ordering Window Closed")}
            </p>
            <p className="mt-1.5 text-xs text-[#C2410C]">
              {t("{{name}} is currently closed. Ordering is unavailable right now.", {
                name: product?.vendor?.name || "This restaurant",
              })}
            </p>
          </div>
        ) : isInCart ? (
          <div className="flex h-[50px] w-full">
            <button type="button" aria-label="Decrease quantity" onClick={onDecrease} className="flex-1 bg-[#1A8F02] rounded-l-[10px] flex items-center justify-center text-white">
              <Minus size={20} strokeWidth={3} />
            </button>
            <span className="flex-1 bg-[#F3F3F3] flex items-center justify-center text-xl font-bold text-black">
              {availableQty}
            </span>
            <button type="button" aria-label="Increase quantity" onClick={onIncrease} className="flex-1 bg-[#1A8F02] rounded-r-[10px] flex items-center justify-center text-white">
              <Plus size={20} strokeWidth={3} />
            </button>
          </div>
        ) : (
          <button type="button" onClick={onAdd} className="w-full h-[50px] rounded-full bg-[#1A8F02] flex items-center justify-center gap-2.5 text-white text-lg font-bold uppercase">
            <ShoppingCart size={22} />
            {t("ADD")}
          </button>
        )}
      </div>

      {!isVendorClosed && sortedSlots.length > 0 && (
        <div className="flex gap-2.5 overflow-x-auto scrollbar-hides -mx-5 px-5 pb-1 pt-1">
          {sortedSlots.map(({ slot, originalIndex }) => (
            <button
              type="button"
              key={originalIndex}
              onClick={() => onSelectSlot(slot, originalIndex)}
              className={`relative shrink-0 w-[150px] text-left rounded-[7px] border px-2 py-1.5 ${priceIndex === originalIndex ? "bg-white border-[#01B763]" : "border-[#DEDEDE]"}`}
            >
              {hasOriginalPrice(slot) && (
                <span className={`absolute -top-1 -right-1.5 h-[45px] w-[45px] bg-[url('/star-badge.png')] bg-contain bg-center bg-no-repeat flex ${lang === "en" ? "flex-col" : "flex-col-reverse"} items-center justify-center text-white text-xs leading-[13px] font-extrabold`}>
                  {slot.isFlashSale ? (
                    <span>{t("Sale")}</span>
                  ) : (
                    <>
                      <span>{discountOf(slot)}%</span>
                      <span>{t("off")}</span>
                    </>
                  )}
                </span>
              )}
              <span className="block my-1 text-sm text-black">
                {slot?.value} {slot?.unit}
              </span>
              <span className="block text-base font-bold text-black">
                {constant.currency}
                {slot?.our_price}
              </span>
            </button>
          ))}
        </div>
      )}

      <p className="mt-2 text-xs text-[#858080]">
        {product?.isShipmentAvailable ? t("Shipment Delivery is available") : t("Shipment Delivery is not available")}
      </p>

      <FrequentlyBought products={relatedProducts} seeAllUrl={seeAllUrl} loader={loader} toaster={toaster} />

      <Reviews
        reviews={reviews}
        slug={product?.slug}
        onImagePress={(images, index) => setLightbox({ images, index })}
      />

      <div className="-mx-5 h-1 bg-[#DEDEDE]" />

      <div className="pt-2.5 pb-6">
        <h2 className="text-lg font-bold text-black">{t("Product Information")}</h2>
        {(product?.long_description || product?.short_description) && (
          <div className="-mx-2 mt-2 rounded-xl border border-gray-100 bg-white p-3 text-sm text-[#222222] whitespace-pre-line break-words">
            {toPlainText(product.long_description || product.short_description)}
          </div>
        )}
        {product?.disclaimer && <InfoBlock title={t("Disclaimer")} html={product.disclaimer} />}
        {product?.Warning && <InfoBlock title={t("Warning")} html={product.Warning} />}
        {product?.origin && (
          <div className="mt-2.5">
            <p className="text-sm font-medium text-black">{t("Country of Origin")}</p>
            <p className="text-sm text-[#858080]">{product.origin}</p>
          </div>
        )}
        {product?.ReturnPolicy && <InfoBlock title={t("Return Policy")} html={product.ReturnPolicy} />}
      </div>
    </div>
  );
}

export default MobileProductDetail;
