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
                  className={`grid bg-white w-full rounded-[12px] transition-all duration-300 relative shadow-sm hover:shadow-md ${(saleData.length % 2 != 0 && saleData.length === i + 1) ? 'col-span-2' : 'col-span-1'}`} // p-2.5 
                >
                  <div className="absolute top-0 left-0 z-10">
                    <div className="flex items-center gap-2 bg-gradient-to-r to-[#2E7D32] from-[#0F3D2E] text-white px-3 py-1  text-white px-3 rounded-br-4xl rounded-tl-2xl rounded-tr-md -rounded-bl-md shadow-lg border-b-3 border-r-3 border-[#F2D27A]">
                      <span className="text-[#F2D27A] text-lg animate-vibrate"><AlarmClock className="text-[#F2D27A]" /></span>
                      <div className="flex flex-col leading-tight">
                        <span className="text-[8px] font-bold text-[#F2D27A] uppercase tracking-widest">Flash Deal</span>
                        <span className="text-[12px] font-bold text-white tracking-wide">
                          {currentSale?.days}d : {currentSale?.hours}h : {currentSale?.minutes}m
                        </span>
                      </div>
                    </div>
                  </div>
                  {/* Category Badge */}
                  {/* <div className="absolute top-3 left-3 bg-green-100 text-green-700 text-xs font-medium px-3 py-1 rounded-full z-10">
                    {item.product?.categoryName}
                  </div> */}
                  <div className="relative bg-white py-2 rounded-2xl overflow-hidden ">

                    <div className="relative">
                      {/* Sale Timer */}

                      <div className="relative mx-2 md:h-68 h-48">
                        <Link href={`/SaleDetails/${item?.product?.slug}`}>
                          <Image
                            src={item.product?.varients[0]?.image[0]}
                            alt={item.product?.name || "Product Image"}
                            fill
                            sizes="(max-width: 768px) 50vw, 300px"
                            className="md:object-contain object-cover rounded-xl cursor-pointer"
                          // onClick={() => router.push(`/SaleDetails/${item?.product?.slug}`)}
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
                      <div className="absolute bottom-0 right-0">
                        {isVendorClosed ? (
                          <div className="rounded-full flex items-center justify-end">
                            <span className="bg-gray-300 text-gray-600 font-semibold px-4 py-2 rounded-full text-sm">
                              {t("Unavailable")}
                            </span>
                          </div>
                        ) : item?.product?.Quantity <= 0 ? (
                          <button className="w-full py-2 bg-gray-400 text-white font-semibold rounded-full cursor-not-allowed">
                            {t("Out of Stock")}
                          </button>
                        ) : itemQuantity > 0 ? (
                          <div className="flex justify-center items-center ">
                            <div className="flex justify-between items-center gap-2 md:w-[200px] w-[150px] bg-gray-100 p-1 rounded-2xl">
                              <div
                                className="bg-custom-green cursor-pointer rounded-full p-2 flex justify-center items-center"
                                onClick={() => handleRemoveFromCart(item)}
                              >
                                <IoRemoveSharp className="text-white w-5 h-5" />
                              </div>
                              <p className="text-center font-medium text-black">
                                {itemQuantity}
                              </p>
                              <div
                                className="bg-custom-green cursor-pointer rounded-full p-2 flex justify-center items-center"
                                onClick={() => handleAddToCart(item)}
                              >
                                <IoAddSharp className="text-white w-5 h-5" />
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="mx-auto">
                            <button
                              className="bg-custom-green bg-custom-green text-white font-semibold px-2 py-2 rounded-full text-sm cursor-pointer flex items-center gap-2 transition-colors"
                              onClick={() => handleAddToCart(item)}
                            >
                              {/* <FiShoppingCart className="w-5 h-5" />
                            {t("Add")} */}
                              <IoAddSharp className="text-white w-6 h-6" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="px-1 pb-1">

                    {!isVendorClosed && (
                      <div className="flex items-center md:justify-start justify-start md:gap-3 gap-1 mb-1 md:px-1">
                        <span className="text-[#E53935]  text-[17px] md:text-xl font-bold">
                          ${item.price}
                        </span>
                        {item?.price_slot?.our_price > 0 && (
                          <span className="text-gray-500 text-sm line-through">
                            ${Number(item.price_slot?.our_price)?.toFixed(2)}
                          </span>
                        )}
                        {item.product?.price_slot?.[0]?.our_price && (
                          <span className=" bg-red-100 text-red-600 text-[12px] px-1 py-1 rounded font-bold">
                            {/* {Math.round(
                          ((item.price_slot?.our_price - item.price) /
                            item.price_slot?.our_price) *
                          100
                        )}
                        % OFF */}
                            {t("Save amount")} $
                            {(item.price_slot?.our_price - item.price).toFixed(2)}
                          </span>
                        )}
                      </div>
                    )}
                    {!isVendorClosed && item.product?.Quantity < 5 && (
                      <p className="text-red-600 font-bold text-[12px]">
                        {t("Only {{count}} left in stock", { count: item.product?.Quantity })}
                      </p>
                    )}

                    <div className="flex md:justify-start md:items-center md:px-1">
                      <h3 className="text-black font-medium text-sm md:text-md min-h-[40px] line-clamp-2 text-center">
                        {lang === "en"
                          ? item.product?.name
                          : item.product?.vietnamiesName || item.product?.name}
                      </h3>
                    </div>
                  </div>

                  {/* Price Section */}

                  {/* Add to Cart / Quantity Controls */}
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
