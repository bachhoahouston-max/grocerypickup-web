import React, { useContext, useState, useEffect } from "react";
import { FiShoppingCart } from "react-icons/fi";
import { useRouter } from "next/router";
import { cartContext, languageContext } from "@/pages/_app";
import Image from "next/image";
import { produce } from "immer";
import { Api } from "@/services/service";
import { IoRemoveSharp, IoAddSharp } from "react-icons/io5";
import { useTranslation } from "react-i18next";
import { AlarmClock, Zap } from "lucide-react";
import Link from "next/link";

const SellProduct = ({ loader, toaster }) => {
  const router = useRouter();
  const { t } = useTranslation();
  const [cartData, setCartData] = useContext(cartContext);
  const [saleData, setSaleData] = useState([]);
  const [countdown, setCountdown] = useState({});
  const { lang } = useContext(languageContext);

  const handleQuantity = async (item) => {
    try {
      loader(true);

      const res = await Api("get", `checkQuantity/${item?._id}`, "", router);

      loader(false);

      return res.status ? res.data.qty : 0;
    } catch (err) {
      loader(false);
      toaster({ type: "error", message: err?.message });
      return 0;
    }
  };

  const handleAddToCart = async (item) => {
    if (item?.product?.vendor?.type === "restaurant" && item?.product?.vendor?.isOpen === false) {
      toaster({
        type: "error",
        message: `${item?.product?.vendor?.name || "This restaurant"} is currently closed. Ordering is unavailable right now.`,
      });
      return;
    }

    const availableQuantity = await handleQuantity(item?.product);

    if (availableQuantity <= 0) {
      toaster({
        type: "error",
        message:
          "This item is currently out of stock. Please choose a different item.",
      });
      return;
    }

    const updatedCart = produce(cartData, (draft) => {
      const existingItemIndex = draft.findIndex(
        (f) => f.id === item?.product?._id,
      );

      if (
        existingItemIndex !== -1 &&
        draft[existingItemIndex].qty + 1 > availableQuantity
      ) {
        console.log(draft[existingItemIndex]?.qty + 1 > availableQuantity);
        toaster({
          type: "error",
          message:
            "Item is not available in this quantity in stock. Please choose a different item.",
        });
        return;
      } else {
        const price = parseFloat(item.price);

        let price_slot = {
          value: item?.price_slot?.value,
          unit: item?.price_slot?.unit,
          other_price: item?.price_slot?.our_price,
          our_price: item?.price,
        };

        if (existingItemIndex === -1) {
          console.log(item);
          draft.push({
            ...item,
            name: item?.product.name,
            vietnamiesName: item?.product.vietnamiesName,
            id: item?.product?._id,
            selectedColor: item?.product.varients?.[0] || {},
            selectedImage: item.product?.varients[0]?.image[0] || "",
            BarCode: item?.product.DateBarCode || "",
            total: price,
            isCurbSidePickupAvailable: item?.product?.isCurbSidePickupAvailable,
            isInStoreAvailable: item?.product?.isInStoreAvailable,
            isNextDayDeliveryAvailable:
              item?.product?.isNextDayDeliveryAvailable,
            isReturnAvailable: item?.product?.isReturnAvailable,
            isShipmentAvailable: item?.product?.isShipmentAvailable,
            qty: 1,
            price: price ?? 0,
            regularPrice: price_slot.other_price,
            endDateTime: item?.endDateTime,
            price_slot: price_slot || {},
            productSource: "SALE",
            SaleID: item?._id,
            tax_code: item?.product.tax_code,
          });
        } else {
          draft[existingItemIndex].qty += 1;
          draft[existingItemIndex].total = (
            price * draft[existingItemIndex].qty
          ).toFixed(2);
        }
      }
      toaster({ type: "success", message: "Product added to cart" });
    });
    const updatedCartData = updatedCart.filter((f) => f !== null);

    setCartData(updatedCartData);
    localStorage.setItem("addCartDetail", JSON.stringify(updatedCartData));
  };

  const handleRemoveFromCart = (item) => {
    const updatedCart = produce(cartData, (draft) => {
      const existingItemIndex = draft.findIndex((f) => f._id === item._id);
      const price = parseFloat(item.price);
      console.log(
        "Removing item:",
        item,
        "Existing index:",
        existingItemIndex,
        "Current cart:",
        cartData,
      );
      if (existingItemIndex !== -1) {
        if (draft[existingItemIndex].qty > 1) {
          draft[existingItemIndex].qty -= 1;
          draft[existingItemIndex].total = (
            price * draft[existingItemIndex].qty
          ).toFixed(2);
        } else {
          draft.splice(existingItemIndex, 1);
        }
      } else {
        draft[existingItemIndex] = null;
      }
    });
    const updatedCartData = updatedCart.filter((f) => f !== null);
    setCartData(updatedCartData);
    localStorage.setItem("addCartDetail", JSON.stringify(updatedCartData));
  };

  const getSale = async () => {
    // loader(true);
    try {
      const res = await Api("get", "getActiveFlashSales", router);
      if (res.status) {
        setSaleData(res.data);
      }
    } catch (err) {
      console.error(err);
      toaster({ type: "error", message: err?.message });
    } finally {
      loader(false);
    }
  };

  useEffect(() => {
    getSale();
  }, []);

  useEffect(() => {
    const calculateCountdown = () => {
      const now = new Date().getTime();
      const newCountdown = {};

      saleData.forEach((sale) => {
        const startDate = new Date(sale.startDateTime).getTime();
        const endDate = new Date(sale.endDateTime).getTime();

        if (now < startDate) {
          const distance = startDate - now;
          newCountdown[sale._id] = {
            ...calculateTimeLeft(distance),
            status: "upcoming",
            message: "Sale starts in",
          };
        } else if (now >= startDate && now < endDate) {
          const distance = endDate - now;
          newCountdown[sale._id] = {
            ...calculateTimeLeft(distance),
            status: "active",
            message: "Sale ends in",
          };
        } else {
          newCountdown[sale._id] = {
            status: "expired",
            message: "Sale has ended",
          };
        }
      });

      setCountdown(newCountdown);
    };

    const calculateTimeLeft = (distance) => {
      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      const hours = Math.floor(
        (distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
      );
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      return { days, hours, minutes, seconds };
    };

    if (saleData.length > 0) {
      calculateCountdown();
      const interval = setInterval(calculateCountdown, 1000);
      return () => clearInterval(interval);
    }
  }, [saleData]);

  return (
    <>
      {saleData.length > 0 && (
        <div className="mb-4 bg-transparent">
          <p className="text-[#2E7D32] md:flex justify-start items-center gap-2 md:text-[24px] text-xl font-semibold w-full px-1 md:px-0 hidden ">
            {/* {t("Offer of the Week")} */}
            🔥 {t("BHH Weekly Deals")}
            <Zap className="text-custom-green" fill="#2e7d32" />
          </p>
          <div className={`md:mt-4 mt-2 grid md:grid-cols-6 lg:grid-cols-6 grid-cols-2 gap-2 mx-auto`}>
            {saleData.map((item, i) => {
              const cartItem = cartData.find(
                (cartItem) => cartItem.id === item?.product?._id,
              );
              const itemQuantity = cartItem ? cartItem.qty : 0;
              const currentSale = countdown[item._id];
              const isVendorClosed =
                item?.product?.vendor?.type === "restaurant" &&
                item?.product?.vendor?.isOpen === false;

              return (
                <div
                  key={i}
                  className={`flex flex-col bg-white w-full rounded-2xl overflow-hidden border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300 ${(saleData.length % 2 != 0 && saleData.length === i + 1) ? 'col-span-2 md:col-span-1' : 'col-span-1'}`}
                >
                  {/* Flash deal banner */}
                  <div className="flex items-center gap-2 bg-gradient-to-r from-[#0F3D2E] to-[#2E7D32] text-white px-3 py-1.5">
                    <AlarmClock className="w-6 h-6 text-[#F2D27A] shrink-0" />
                    <div className="flex flex-col leading-tight">
                      <span className="text-[10px] font-bold text-[#F2D27A] uppercase tracking-widest">Flash Deal</span>
                      <span className="text-[13px] font-bold tracking-wide">
                        {currentSale?.days ?? 0}d : {currentSale?.hours ?? 0}h : {currentSale?.minutes ?? 0}m
                      </span>
                    </div>
                  </div>
                
                  {/* Image */}
                  <div className="relative mx-2 mt-2 h-44 md:h-60">
                    <Link href={`/SaleDetails/${item?.product?.slug}`}>
                      <Image
                        src={item.product?.varients?.[0]?.image?.[0]}
                        alt={item.product?.name || "Product Image"}
                        fill
                        sizes="(max-width: 768px) 50vw, 300px"
                        className="object-contain rounded-xl cursor-pointer"
                      />
                    </Link>
                    {isVendorClosed && (
                      <div className="absolute inset-0 bg-black/40 rounded-xl flex items-center justify-center z-10">
                        <span className="bg-red-600 text-white text-xs font-semibold px-3 py-1.5 rounded-full whitespace-nowrap text-center">
                          {t("Ordering Window Closed")}
                        </span>
                      </div>
                    )}
                  </div>
                
                  <div className="flex flex-col flex-1 px-3 pb-3 pt-2">
                    {/* Name */}
                    <h3 className="text-gray-900 font-bold text-[15px] md:text-base leading-snug line-clamp-2 min-h-[44px]">
                      {lang === "en"
                        ? item.product?.name
                        : item.product?.vietnamiesName || item.product?.name}
                    </h3>
                
                    {/* Low stock pill */}
                    {!isVendorClosed && item.product?.Quantity > 0 && item.product?.Quantity < 5 && (
                      <span className="self-start mt-1 bg-red-50 text-red-600 text-[12px] font-semibold px-2.5 py-0.5 rounded-full">
                        {t("Only {{count}} left in stock", { count: item.product?.Quantity })}
                      </span>
                    )}
                
                    {/* Price + action */}
                    <div className="relative mt-auto pt-2 min-h-[44px] flex items-end justify-between gap-2">
                      {!isVendorClosed && (
                        <div className="flex flex-col gap-1 min-w-0">
                          <div className="flex items-baseline gap-1.5 flex-wrap">
                            <span className="text-[#C62828] text-xl font-extrabold">${item.price}</span>
                            {Number(item?.price_slot?.our_price) > 0 && (
                              <span className="text-gray-400 text-sm line-through">
                                ${Number(item.price_slot.our_price).toFixed(2)}
                              </span>
                            )}
                          </div>
                          {Number(item?.price_slot?.our_price) > Number(item.price) && (
                            <span className="self-start bg-red-50 text-red-600 text-[12px] font-semibold px-2 py-0.5 rounded-md">
                              {t("Save amount")} ${(item.price_slot.our_price - item.price).toFixed(2)}
                            </span>
                          )}
                        </div>
                      )}
                
                      <div className="absolute right-0 bottom-0 z-10">
                        {isVendorClosed ? (
                          <span className="bg-gray-300 text-gray-600 font-semibold px-3 py-2 rounded-xl text-xs">
                            {t("Unavailable")}
                          </span>
                        ) : item?.product?.Quantity <= 0 ? (
                          <span className="bg-gray-300 text-gray-600 font-semibold px-3 py-2 rounded-xl text-xs">
                            {t("Out of Stock")}
                          </span>
                        ) : itemQuantity > 0 ? (
                          <div className="flex flex-col md:flex-row items-center gap-1 md:gap-2 bg-gray-100 rounded-2xl p-1">
                            <button
                              className="btn-add w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
                              onClick={() => handleRemoveFromCart(item)}
                            >
                              <IoRemoveSharp className="w-4 h-4" />
                            </button>
                            <span className="text-center font-semibold text-sm text-black">{itemQuantity}</span>
                            <button
                              className="btn-add w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
                              onClick={() => handleAddToCart(item)}
                            >
                              <IoAddSharp className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            className="btn-add w-11 h-11 rounded-xl flex items-center justify-center cursor-pointer shadow-md"
                            onClick={() => handleAddToCart(item)}
                          >
                            <IoAddSharp className="w-7 h-7" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
};

export default SellProduct;
