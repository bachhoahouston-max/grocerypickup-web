import React, { useContext, useEffect } from "react";
import { FiShoppingCart } from "react-icons/fi";
import { useRouter } from "next/router";
import {
  userContext,
  cartContext,
  openCartContext,
  favoriteProductContext,
  languageContext,
} from "@/pages/_app";
import { FaRegHeart } from "react-icons/fa";
import { FaHeart } from "react-icons/fa6";
import { Api } from "@/services/service";
import { IoRemoveSharp } from "react-icons/io5";
import { IoAddSharp } from "react-icons/io5";
import { useTranslation } from "react-i18next";
import constant from "@/services/constant";
import { hasOriginalPrice } from "@/services/price";
import Image from "next/image";
import Link from "next/link";

const GroceryCatories = ({ item, i, url, loader, toaster }) => {
  const router = useRouter();
  const { t } = useTranslation();
  const [cartData, setCartData] = useContext(cartContext);
  const { lang } = useContext(languageContext);
  const [user] = useContext(userContext);
  const [Favorite, setFavorite] = useContext(favoriteProductContext);

  const handleQuantity = async (items) => {
    try {
      loader(true);

      const res = await Api(
        "get",
        `checkQuantity/${items?._id}`,
        "",
        router
      );

      loader(false);

      return res.status ? res.data.qty : 0;
    } catch (err) {
      loader(false);
      toaster({ type: "error", message: err?.message });
      return 0;
    }
  };

  const handleAddToCart = async () => {
    if (item?.vendor?.type === "restaurant" && item?.vendor?.isOpen === false) {
      toaster({
        type: "error",
        message: `${item?.vendor?.name || "This restaurant"} is currently closed. Ordering is unavailable right now.`,
      });
      return;
    }

    const itemQuantity = await handleQuantity(item);

    // const itemQuantity = Number(item?.Quantity ?? 0);

    if (itemQuantity <= 0) {
      toaster({
        type: "error",
        message:
          "This item is currently out of stock. Please choose a different item.",
      });
      return;
    }

    const existingItem = cartData.find((f) => f._id === item?._id && (f.priceSlotIndex ?? 0) === 0);

    if (existingItem) {
      toaster({ type: "info", message: "Item already in cart." });
      return;
    }

    const newItem = {
      ...item,
      id: item?._id,
      selectedColor: item?.varients?.[0] || {},
      selectedImage: item?.varients?.[0]?.image?.[0] || "",
      BarCode: item?.BarCode || "",
      qty: 1,
      price: item.price_slot?.[0]?.our_price ?? 0,
      total: Number(item.price_slot?.[0]?.our_price ?? 0),
      price_slot: item.price_slot?.[0] || {},
      priceSlotIndex: 0,
      tax: item?.tax,
      productSource: "NORMAL",
    };

    const updatedCart = [...cartData, newItem];
    setCartData(updatedCart);
    localStorage.setItem("addCartDetail", JSON.stringify(updatedCart));

    toaster({ type: "success", message: "Product added to cart" });
  };

  const isFavorite = Favorite.some(
    (fav) => fav._id === item?._id || fav?.product?._id === item?._id
  );

  const toggleFavorite = async () => {
    if (!user?.token) {
      return toaster({ type: "error", message: "Login required" });
    }

    loader(true);
    try {
      const data = { product: item?._id };
      const res = await Api("post", "addremovefavourite", data, router);
      loader(false);
      if (res.status) {
        if (isFavorite) {
          // Remove
          const updated = Favorite.filter(
            (fav) => fav._id !== item._id && fav?.product?._id !== item._id
          );
          setFavorite(updated);
          localStorage.setItem("Favorite", JSON.stringify(updated));
          toaster({ type: "success", message: "Item Removed From Favorite" });
        } else {
          // Add
          const updated = [...Favorite, item];
          setFavorite(updated);
          localStorage.setItem("Favorite", JSON.stringify(updated));
          toaster({ type: "success", message: "Item Added to Favorite" });
        }
      }
    } catch (err) {
      loader(false);
    }
  };

  useEffect(() => {
    const stored = localStorage.getItem("Favorite");
    if (stored) {
      try {
        setFavorite(JSON.parse(stored));
      } catch {
        localStorage.removeItem("Favorite");
      }
    }
  }, []);

  const cartItem = cartData.find((cartItem) => cartItem._id === item._id && (cartItem.priceSlotIndex ?? 0) === 0);
  const itemQuantity = cartItem ? cartItem.qty : 0;

  const isVendorClosed = item?.vendor?.type === "restaurant" && item?.vendor?.isOpen === false;

  return (
    // className="bg-transparent w-full rounded-[12px] shadow-lg hover:shadow-xl transition-all duration-300 md:p-4 p-2.5 relative"

    <div
      key={i}
      className=" bg-white w-full rounded-[12px] transition-all duration-300 relative shadow-sm "
    >
      <div className="relative bg-white  py-2 rounded-2xl overflow-hidden">


        {/* Category Badge */}
        <div className="absolute top-0 left-0 bg-green-100 text-green-700 text-xs font-medium px-3 py-1 rounded-full z-10">
          {item?.categoryName}
        </div>

        {/* Favorite Button */}
        <div
          className="absolute top-0 right-0 border-[3px] border-black rounded-full bg-white md:w-11 md:h-11 h-9 w-9 flex justify-center items-center shadow-md cursor-pointer  z-10"
          onClick={toggleFavorite}
        >
          {isFavorite ? (
            <FaHeart className="text-red-600 md:w-6 md:h-6 h-5 w-5" />
          ) : (
            <FaRegHeart className="text-black md:w-6 md:h-6 h-5 w-5" />
          )}
        </div>

        {/* Product Image */}
        {/* <Link href={url} className="relative w-full h-48 flex items-center justify-center z-0 " scroll={true}>
          <Image
            src={item?.varients[0]?.image[0]}
            alt={item?.imageAltName || "Product Image"}
            className="object-cover rounded-xl cursor-pointer"
            fill
            priority
          />

        </Link> */}

        <div className="relative mx-2 md:h-68 h-48">
          <Link href={url}>
            <Image
              src={item?.varients[0]?.image[0]}
              alt={item.imageAltName || "Product Image"}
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

        {/* Product Name */}

        <div className="absolute bottom-0 right-0">
          {isVendorClosed ? (
            <div className="rounded-full flex items-center justify-end">
              <span className="bg-gray-300 text-gray-600 font-semibold px-4 py-2 rounded-full text-sm">
                {t("Unavailable")}
              </span>
            </div>
          ) : item?.Quantity <= 0 ? (
            <div className=" rounded-full flex items-center justify-end  ">
              <button
                className="  bg-gray-400 text-white font-semibold px-4 py-2 rounded-full text-sm cursor-not-allowed flex items-center gap-2"
                disabled
              >
                {t("Out of Stock")}
              </button>
            </div>
          ) : itemQuantity > 0 ? (
            <div className="bg-gray-100 rounded-full flex items-center justify-end px-2 py-1">
              <div
                className="bg-custom-green  cursor-pointer rounded-full w-7 h-7 flex justify-center items-center transition-colors"
                onClick={() => {
                  const updatedCart = cartData.map((cartItem) => {
                    if (cartItem._id === item._id && (cartItem.priceSlotIndex ?? 0) === 0) {
                      if (cartItem.qty > 1) {
                        const newQty = cartItem.qty - 1;
                        return {
                          ...cartItem,
                          qty: newQty,
                          total: (newQty * (cartItem.price || 0)).toFixed(2),
                        };
                      } else {
                        return null;
                      }
                    }
                    return cartItem;
                  });
                  const updatedCartData = updatedCart.filter(f => f !== null)
                  setCartData(updatedCartData);
                  localStorage.setItem(
                    "addCartDetail",
                    JSON.stringify(updatedCartData)
                  );
                }}
              >
                <IoRemoveSharp className="text-white w-5 h-5" />
              </div>

              <p className="text-black text-lg font-semibold md:mx-4 mx-2 min-w-[10px] text-center">
                {itemQuantity}
              </p>

              <div
                className="bg-custom-green cursor-pointer rounded-full w-7 h-7 flex justify-center items-center transition-colors"
                onClick={async () => {
                  const existingCartItem = cartData.find((cartItem) => cartItem._id === item._id && (cartItem.priceSlotIndex ?? 0) === 0);
                  if (existingCartItem) {
                    const availableQuantity = await handleQuantity(item);
                    if (existingCartItem.qty + 1 > availableQuantity) {
                      toaster({
                        type: "error",
                        message:
                          "Item is not available in this quantity in stock. Please choose a different item.",
                      });
                      return
                    }
                    cartData.forEach(async (cartItem) => {
                      if (cartItem._id === item._id && (cartItem.priceSlotIndex ?? 0) === 0) {
                        cartItem.qty = cartItem.qty + 1;
                        cartItem.total = (
                          (cartItem.price || 0) *
                          cartItem.qty
                        ).toFixed(2);
                      }
                    });
                  }
                  setCartData([...cartData]);
                  localStorage.setItem(
                    "addCartDetail",
                    JSON.stringify([...cartData])
                  );
                }}
              >
                <IoAddSharp className="text-white w-5 h-5" />
              </div>
            </div>
          ) : (
            <div className=" rounded-full flex items-center justify-end  ">
              <button
                className="bg-custom-green bg-custom-green text-white font-semibold px-2 py-2 rounded-full text-sm cursor-pointer flex items-center gap-2 transition-colors"
                onClick={handleAddToCart}
              >
                {/* {t("Add")}
                <FiShoppingCart className="w-5 h-5" /> */}
                <IoAddSharp className="text-white w-6 h-6" />
              </button>
            </div>
          )}
        </div>

      </div>
      <div className="px-1 pb-1">
        {/* Price and Add to Cart */}
        <div className="md:flex justify-between items-center gap-3 ml-1">
          {/* Price */}
          <div className="flex flex-row flex-wrap items-baseline gap-x-2">
            {!isVendorClosed && (
              <p className="text-[#E53935] md:text-xl text-[17px] font-bold">
                {constant.currency}{" "}
                {Number(item?.price_slot[0]?.our_price || 0).toFixed(2)}
              </p>
            )}
            {!isVendorClosed && hasOriginalPrice(item?.price_slot?.[0]) && (
              <del className="text-custom-green text-sm font-medium">
                {constant.currency}{" "}
                {Number(item?.price_slot[0]?.other_price || 0).toFixed(2)}
              </del>
            )}
          </div>

          {/* Add to Cart / Quantity Controls */}

        </div>


        <h3 className="text-black md:text-md text-sm font-medium min-h-[40px] line-clamp-2 px-2 text-center">
          {lang === "en" ? item.name : item.vietnamiesName || item.name}
        </h3>

      </div>
    </div>
  );
};

export default GroceryCatories;
