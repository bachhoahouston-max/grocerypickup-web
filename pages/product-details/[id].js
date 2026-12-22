import GroceryCategories from "@/components/GroceryCatories";
import { useCategoryVisibility } from "@/components/CategoryVisibility";
import React, { useContext, useEffect, useState, useRef } from "react";
import { IoRemoveSharp } from "react-icons/io5";
import { IoAddSharp } from "react-icons/io5";
import { useRouter } from "next/router";
import {
  cartContext,
  userContext,
  favoriteProductContext,
  languageContext,
} from "../_app";
import { Api, ConstantsUrl, APP_PLATFORM, APP_VERSION } from "@/services/service";
import { getProductReferralCode } from "@/services/affiliateReferral";
import { getProductDetailMedia } from "@/services/productDetailMedia";
import Carousel from "react-multi-carousel";
import "react-multi-carousel/lib/styles.css";
import { produce } from "immer";
import { FaRegHeart } from "react-icons/fa";
import { FaHeart } from "react-icons/fa6";
import { SlArrowRight } from "react-icons/sl";
import { useTranslation } from "react-i18next";
import constant from "@/services/constant";
import { hasOriginalPrice } from "@/services/price";
import "react-medium-image-zoom/dist/styles.css";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import ProductReviews from "@/components/reviews";
import MobileProductDetail from "@/components/MobileProductDetail";
import Head from "next/head";
import Image from "next/image";
import ImageViewer from 'react-simple-image-viewer';

function ProductDetails(props) {
  const categoriesVisible = useCategoryVisibility();
  console.log(props, "deviceType");
  const { t } = useTranslation();
  const router = useRouter();
  const { lang } = useContext(languageContext);
  const [user, setUser] = useContext(userContext);

  const [productsId, setProductsId] = useState({});
  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedImage, setSelectedImage] = useState("");
  const [productReviews, setProductReviews] = useState([]);
  const [productList, setProductList] = useState([]);
  const [priceSlot, setPriceSlote] = useState([]);
  const [priceIndex, setPriceIndex] = useState(0);
  const [selectedPrice, setSelectedPrice] = useState(null);
  const [cartData, setCartData] = useContext(cartContext);
  const [Favorite, setFavorite] = useContext(favoriteProductContext);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isInCart, setIsInCart] = React.useState(false);
  const [availableQty, setAvailableQty] = React.useState(0);

  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);
  const [images, setImages] = useState([]);

  const carouselRef = useRef(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const mediaItems = getProductDetailMedia(productsId);

  const handleThumbnailClick = (i) => {
    setActiveSlide(i);
    if (carouselRef.current) {
      carouselRef.current.goToSlide(i);
    }
  };

  useEffect(() => {
    if (props?.notFoundProduct) {
      props?.toaster({
        type: "error",
        message: "Product not found or invalid slug",
      });
      router.push("/404")
    }
  }, [props?.notFoundProduct]);


  useEffect(() => {
    if (!props?.product) return;
    setProductsId(props.product);
    setSelectedColor(props.product.varients?.[0] || null);
    setSelectedImage("");
    setActiveSlide(0);

    setProductReviews([...props.product.reviews] || []);
    setProductList(props.relatedProducts || []);

    setPriceSlote(props.product.price_slot || []);
    setPriceIndex(0);
    setSelectedPrice(props.product.price_slot?.[0] || null);
  }, [props.product]);

  // useEffect(() => {
  //   if (router?.query?.id) {
  //     getProductById();
  //   }
  // }, [router?.query?.id]);

  const responsive = {
    superLargeDesktop: {
      breakpoint: { max: 4000, min: 3000 },
      items: 1,
    },
    desktop: {
      breakpoint: { max: 3000, min: 1024 },
      items: 1,
    },
    tablet: {
      breakpoint: { max: 1024, min: 464 },
      items: 1,
    },
    mobile: {
      breakpoint: { max: 464, min: 0 },
      items: 1,
    },
  };

  console.log("productIds", productsId);

  useEffect(() => {
    if (cartData.length > 0) {
      const cartItem = cartData.find(
        (f) =>
          f._id === productsId?._id &&
          f.priceSlotIndex === priceIndex
      );

      if (cartItem) {
        setIsInCart(true);
        setAvailableQty(cartItem.qty);
      } else {
        setIsInCart(false);
        setAvailableQty(0);
      }
    } else {
      setIsInCart(false);
      setAvailableQty(0);
    }
  }, [cartData, productsId, selectedPrice]);

  const isVendorClosed =
    productsId?.vendor?.type === "restaurant" && productsId?.vendor?.isOpen === false;

  const handleAddToCart = () => {
    if (!productsId || !productsId._id || !selectedPrice?.our_price) {
      console.error(
        "Invalid product data or price selection:",
        productsId,
        selectedPrice
      );
      return;
    }

    if (isVendorClosed) {
      props.toaster({
        type: "error",
        message: `${productsId?.vendor?.name || "This restaurant"} is currently closed. Ordering is unavailable right now.`,
      });
      return;
    }

    if (productsId.Quantity <= 0) {
      props.toaster({
        type: "error",
        message:
          "This item is currently out of stock. Please choose a different item.",
      });
      return;
    }

    const existingItem = cartData.find(
      (f) =>
        f._id === productsId._id &&
        f.priceSlotIndex === priceIndex
    );

    const price = parseFloat(selectedPrice?.our_price);

    const ourPrice = parseFloat(selectedPrice?.our_price);
    const percentageDifference =
      price && ourPrice ? ((price - ourPrice) / price) * 100 : 0;

    if (!existingItem) {
      const newProduct = {
        ...productsId,
        selectedColor:
          productsId.selectedColor || productsId.varients?.[0] || {},
        selectedImage:
          productsId.selectedImage ||
          productsId.varients?.[0]?.image?.[0] ||
          "",
        qty: 1,
        id: productsId._id,
        BarCode: productsId?.BarCode || "",
        total: Number(ourPrice || 0).toFixed(2),
        our_price: Number(ourPrice || 0),
        price: selectedPrice?.our_price || 0,
        price_slot: selectedPrice || {},
        priceSlotIndex: priceIndex,
        productSource: "NORMAL",
        percentageDifference: Number(percentageDifference || 0).toFixed(2),
      };
      const referralCode = getProductReferralCode(productsId.slug);
      if (referralCode) newProduct.referralCode = referralCode;

      const updatedCart = [...cartData, newProduct];
      setCartData(updatedCart);
      localStorage.setItem("addCartDetail", JSON.stringify(updatedCart));
    }
    props.toaster({
      type: "success",
      message: "Item added to cart",
    });
  };

  const handleQuantity = async () => {
    try {
      props.loader(true);

      const res = await Api(
        "get",
        `checkQuantity/${productsId?._id}`,
        "",
        router
      );

      props.loader(false);

      return res.status ? res.data.qty : 0;
    } catch (err) {
      props.loader(false);
      props.toaster({ type: "error", message: err?.message });
      return 0;
    }
  };

  const handleIncreaseQty = async () => {
    const availableQuantity = await handleQuantity();

    const nextState = produce(cartData, (draft) => {
      let existingItem = draft.find(
        (item) =>
          item._id === productsId._id &&
          item.priceSlotIndex === priceIndex
      );

      if (!existingItem) {
        console.error("Item not found in cart.");
        return;
      }

      if (existingItem.qty + 1 > availableQuantity) {
        props.toaster({
          type: "error",
          message:
            "Item is not available in this quantity in stock.",
        });
        return;
      }

      existingItem.qty += 1;
      existingItem.total = (
        parseFloat(existingItem.price_slot?.our_price || 0) *
        existingItem.qty
      ).toFixed(2);
    });

    setCartData(nextState);
    localStorage.setItem("addCartDetail", JSON.stringify(nextState));
  };

  const handleDecreaseQty = () => {
    const nextState = produce(cartData, (draft) => {
      const existingItem = draft.find(
        (item) =>
          item._id === productsId._id &&
          item.priceSlotIndex === priceIndex
      );

      if (existingItem) {
        if (existingItem.qty > 1) {
          existingItem.qty -= 1;
          existingItem.total =
            parseFloat(existingItem.price_slot?.our_price) * existingItem.qty;
        } else {
          const index = draft.indexOf(existingItem);
          if (index > -1) {
            draft.splice(index, 1);
          }
        }
      } else {
        console.error("Item not found in cart for decreasing quantity.");
      }
    });

    setCartData(nextState);
    localStorage.setItem("addCartDetail", JSON.stringify(nextState));
  };

  // const getProductById = async () => {
  //   // const productRes = await fetch(`${ConstantsUrl}getProductByslug/${router?.query?.id}`);
  //   // const product = await productRes.json();

  //   // const data = await Api("get", `getProductByslug/${router?.query?.id}`, "", '');
  //   // console.log("Product data:", data);
  //   let url = `getProductByslug/${router?.query?.id}`;
  //   if (user?.token) {
  //     url = `getProductByslug/${router?.query?.id}?user=${user?._id}`;
  //   }
  //   props.loader(true);
  //   Api("get", url, "", router).then(
  //     (res) => {
  //       props.loader(false);
  //       // res.data.qty = 1;
  //       // res.data.total = (res.data?.our_price * res.data.qty).toFixed(2);
  //       // setProductsId(res.data);
  //       // setSelectedColor(res.data?.varients[0]);
  //       // setSelectedImageList(res.data?.varients[0].image);
  //       // setSelectedImage(res.data?.varients[0].image[0]);
  //       // getproductByCategory(res.data.category?.slug, res.data._id);
  //       // setProductReviews(res.data?.reviews);
  //       // if (router.query.clientSecret) {
  //       //   setShowPayment(false);
  //       //   createProductRquest();
  //       // }

  //       // setPriceSlote(res?.data?.price_slot);
  //       // setSelectedPrice(res?.data?.price_slot[0]);
  //     },
  //     (err) => {
  //       props.loader(false);
  //       props.toaster({ type: "error", message: err?.message });
  //     }
  //   );
  // };

  const getproductByCategory = async (category_id, product_id) => {
    props.loader(true);
    Api(
      "get",
      `getProductBycategoryId?category=${category_id}&product_id=${product_id}`,
      "",
      router
    ).then(
      (res) => {
        props.loader(false);
        const sameItem = res?.data?.filter((f) => f._id !== router?.query?.id);
        setProductList(sameItem);
      },
      (err) => {
        props.loader(false);
        props.toaster({ type: "error", message: err?.message });
      }
    );
  };

  const addremovefavourite = () => {
    if (!user?.token) {
      props.toaster({ type: "success", message: "Login required" });
      return;
    }

    let data = {
      product: productsId?._id,
    };

    props.loader(true);
    Api("post", "addremovefavourite", data, router).then(
      (res) => {
        props.loader(false);
        if (res.status) {
          const nowFavorite = !productsId?.favourite;
          props.toaster({ type: "success", message: res.data?.message });

          if (nowFavorite) {
            setFavorite((prevFavorites) => {
              const updatedFavorites = [...prevFavorites, productsId];
              localStorage.setItem(
                "favorites",
                JSON.stringify(updatedFavorites)
              ); // Save to local storage
              return updatedFavorites;
            });
          } else {
            setFavorite((prevFavorites) => {
              const updatedFavorites = prevFavorites.filter(
                (fav) => fav._id !== productsId._id
              );
              localStorage.setItem(
                "favorites",
                JSON.stringify(updatedFavorites)
              ); // Save to local storage
              return updatedFavorites;
            });
          }

          setProductsId((prev) => ({ ...prev, favourite: nowFavorite }));
          setIsFavorite(nowFavorite);
        } else {
          props.toaster({ type: "error", message: res.data?.message });
        }
      },
      (err) => {
        props.loader(false);
        props.toaster({ type: "error", message: err?.message });
      }
    );
  };

  useEffect(() => {
    const storedFavorites = localStorage.getItem("favorites");
    if (storedFavorites) {
      setFavorite(JSON.parse(storedFavorites));
    }
  }, []);

  const cartItem = productsId?._id;
  const itemQuantity = cartItem ? cartItem?.qty : 0;
  console.log(images)
  return (
    <>
      {/* {visible && (
        <div className="z-50">
          <ImageViewer

            src={images}
            currentIndex={index}
            disableScroll={false}
            closeOnClickOutside={true}
            onClose={() => { setVisible(false); setImages([]) }}
          />
        </div>
      )} */}
      <Head>
        <title>{productsId?.metatitle} | Buy Online – Bach Hoa Houston, TX</title>
        <meta name="description" content={productsId?.metadescription} />
        <link
          rel="canonical"
          href={`https://www.bachhoahouston.com/product-details/${productsId?.slug}`}
        />
      </Head>
      <div className="md:bg-white bg-[var(--web-background)] z-0">
        <div className="md:bg-white w-full max-w-7xl mx-auto md:pt-10 pt-14 md:pb-10 pb-5 md:px-0">
          {/* Mobile: same layout as the app's product detail screen */}
          <div className="md:hidden">
            {productsId?._id && (
              <MobileProductDetail
                key={productsId._id}
                product={productsId}
                mediaItems={mediaItems}
                priceSlots={priceSlot}
                priceIndex={priceIndex}
                selectedPrice={selectedPrice}
                onSelectSlot={(slot, i) => {
                  setSelectedPrice(slot);
                  setPriceIndex(i);
                }}
                isVendorClosed={isVendorClosed}
                isInCart={isInCart}
                availableQty={availableQty}
                onAdd={handleAddToCart}
                onIncrease={handleIncreaseQty}
                onDecrease={handleDecreaseQty}
                onToggleFavourite={addremovefavourite}
                relatedProducts={productList}
                reviews={productReviews}
                seeAllUrl={
                  categoriesVisible && productsId.category?.slug && productsId.category.isVisible !== false
                    ? `/categories/${productsId.category.slug}`
                    : null
                }
                loader={props.loader}
                toaster={props.toaster}
              />
            )}
          </div>
          <section className="hidden md:block bg-transparent w-full ">
            <div className="flex flex-wrap items-center text-gray-500 text-xs md:text-sm mt-2 mb-2 gap-1 md:ps-4">
              <p className="font-medium cursor-pointer" onClick={() => router.push('/')}>{t("Home")}</p>
              <SlArrowRight className="text-gray-400 w-3 h-3 md:w-4 md:h-4 cursor-pointer" onClick={() => router.push('/')} />

              {categoriesVisible && productsId?.category?.slug && productsId.category.isVisible !== false && (
                <>
                  <p className="font-medium cursor-pointer" onClick={() => router.push(`/categories/${productsId.category.slug}`)}>{productsId.category.name}</p>
                  <SlArrowRight className="text-gray-400 w-3 h-3 md:w-4 md:h-4 cursor-pointer" onClick={() => router.push(`/categories/${productsId.category.slug}`)} />
                </>
              )}

              <p className="font-semibold truncate max-w-xs md:max-w-sm">
                {lang === "en" ? productsId?.name : productsId?.vietnamiesName}
              </p>
            </div>

            <div className="w-full ">
              <div className="grid md:grid-cols-2 grid-cols-1 w-full gap-5">
                <div className="p-[10px] rounded-[15px]">
                  <div className="flex md:flex-row flex-col-reverse md:gap-4 gap-3">
                    {/* Thumbnail strip */}
                    {mediaItems.length > 1 && (
                      <div className="flex md:flex-col flex-row md:space-y-3 md:space-x-0 space-x-3 overflow-x-auto md:overflow-y-auto md:max-h-[500px] md:w-[80px] w-full md:pr-1 pb-1">
                        {mediaItems.map((media, i) => (
                          <div
                            key={`thumb-${i}`}
                            onClick={() => handleThumbnailClick(i)}
                            className={`flex-shrink-0 cursor-pointer rounded-lg overflow-hidden transition-all duration-200 bg-gray-50 ${
                              activeSlide === i
                                ? "ring-2 ring-custom-green"
                                : "ring-1 ring-gray-200 hover:ring-gray-300"
                            }`}
                          >
                            {media.type === "image" ? (
                              <img
                                className="w-16 h-16 md:w-[72px] md:h-[72px] object-cover"
                                src={media.src}
                                alt={
                                  productsId?.imageAltName ||
                                  "Product thumbnail"
                                }
                              />
                            ) : (
                              <div className="w-16 h-16 md:w-[72px] md:h-[72px] relative bg-black flex items-center justify-center">
                                <video
                                  src={media.src}
                                  className="w-full h-full object-cover"
                                  muted
                                  playsInline
                                />
                                <span className="absolute inset-0 flex items-center justify-center">
                                  <span className="bg-white/80 rounded-full w-6 h-6 flex items-center justify-center">
                                    <svg
                                      xmlns="http://www.w3.org/2000/svg"
                                      width="12"
                                      height="12"
                                      viewBox="0 0 24 24"
                                      fill="black"
                                    >
                                      <path d="M8 5v14l11-7z" />
                                    </svg>
                                  </span>
                                </span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Main swipeable carousel */}
                    <div className="flex-1 min-w-0">
                      <Carousel
                        key={productsId._id}
                        ref={carouselRef}
                        className="h-full w-full max-h-[650px]"
                        responsive={responsive}
                        autoPlay={false}
                        infinite={false}
                        arrows={true}
                        showDots={true}
                        afterChange={(previousSlide, { currentSlide }) =>
                          setActiveSlide(currentSlide)
                        }
                      >
                        {mediaItems.map((media, i) =>
                          media.type === "image" ? (
                            <div
                              key={i}
                              className="bg-transparent w-full md:h-full  relative flex justify-center"
                            >
                              <div className="">
                                <TransformWrapper
                                  initialScale={1}
                                  minScale={1}
                                  maxScale={8}
                                  wheel={{ step: 0.1 }}
                                  doubleClick={{ disabled: true }}
                                >
                                  {({ zoomIn, zoomOut, resetTransform }) => (
                                    <>
                                      <TransformComponent>
                                        <Image
                                          width={500}
                                          height={300}
                                          className="md:h-[500px] w-full object-contain cursor-move"
                                          src={media.src}
                                          objectFit="contain"
                                          alt={
                                            productsId?.imageAltName ||
                                            "Product image"
                                          }
                                        />
                                      </TransformComponent>
                                      <div className="absolute bottom-4 right-4 flex gap-2 z-10">
                                        <button
                                          onClick={() => zoomIn()}
                                          className="bg-white p-2 rounded-full shadow-lg text-black"
                                        >
                                          <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            width="16"
                                            height="16"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                          >
                                            <line x1="12" y1="5" x2="12" y2="19"></line>
                                            <line x1="5" y1="12" x2="19" y2="12"></line>
                                          </svg>
                                        </button>
                                        <button
                                          onClick={() => zoomOut()}
                                          className="bg-white p-2 rounded-full shadow-lg text-black"
                                        >
                                          <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            width="16"
                                            height="16"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                          >
                                            <line x1="5" y1="12" x2="19" y2="12"></line>
                                          </svg>
                                        </button>
                                        <button
                                          onClick={() => resetTransform()}
                                          className="bg-white p-2 rounded-full shadow-lg text-black"
                                        >
                                          <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            width="16"
                                            height="16"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                          >
                                            <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"></path>
                                            <path d="M21 3v5h-5"></path>
                                            <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"></path>
                                            <path d="M8 16H3v5"></path>
                                          </svg>
                                        </button>
                                      </div>
                                    </>
                                  )}
                                </TransformWrapper>
                              </div>
                            </div>
                          ) : (
                            <div
                              key={`video-${i}`}
                              className="bg-transparent w-full md:h-full relative flex justify-center items-center"
                            >
                              <video
                                src={media.src}
                                controls
                                playsInline
                                className="md:h-[500px] w-full max-h-[500px] object-contain bg-black rounded-[10px]"
                              />
                            </div>
                          )
                        )}
                      </Carousel>
                    </div>
                  </div>
                </div>
                <div className="flex justify-start items-start w-full">
                  <div className="flex flex-col justify-start items-start w-full">
                    <div className="flex justify-between items-center w-full">
                      <h1 className="text-black md:text-[32px] text-2xl font-medium">
                        {lang === "en"
                          ? productsId?.name
                          : productsId?.vietnamiesName}
                      </h1>

                      <div
                        className="p-2 border-[3px] border-black rounded-full flex justify-center items-center cursor-pointer"
                        onClick={addremovefavourite}
                      >
                        {!productsId?.favourite && (
                          <FaRegHeart className="text-black w-[23px] h-[23px]" />
                        )}
                        {productsId?.favourite && (
                          <FaHeart className="text-red-700 w-[23px] h-[23px]" />
                        )}
                      </div>
                    </div>

                    {isVendorClosed && (
                      <div className="mt-7 md:mt-10 w-full md:w-[400px] bg-orange-50 border border-orange-200 rounded-[10px] px-4 py-3">
                        <p className="text-orange-800 text-sm font-semibold">
                          {t("{{name}} is currently closed", { name: productsId?.vendor?.name || "This restaurant" })}
                        </p>
                        <p className="text-orange-700 text-xs mt-0.5">
                          {t("Ordering is unavailable right now")}
                        </p>
                      </div>
                    )}

                    <div
                      className={`pt-7 md:pt-20 w-full md:w-[400px] grid md:grid-cols-3 grid-cols-2 gap-5 ${
                        isVendorClosed ? "hidden" : ""
                      }`}
                    >
                      {priceSlot &&
                        priceSlot.map((data, i) => {
                          const otherprice = parseFloat(data?.other_price);
                          const ourPrice = parseFloat(data?.our_price);
                          const percentageDifference =
                            otherprice && ourPrice
                              ? ((otherprice - ourPrice) / otherprice) * 100
                              : 0;
                          return (
                            <div key={i}>
                              <div
                                onClick={() => {
                                  setSelectedPrice(data);
                                  setPriceIndex(i);
                                }}
                                className={`cursor-pointer w-full rounded-[8px] border border-custom-darkPurple p-[10px] relative
                                        ${priceIndex == i
                                    ? "bg-[#2E7D321A]"
                                    : "bg-white"
                                  }
                            `}
                              >
                                {hasOriginalPrice(data) && (
                                  <>
                                    <Image
                                      width={60}
                                      height={60}
                                      className="w-[70px] h-[60px] object-contain absolute -top-[20px] -right-[18px] "
                                      src="/star.png"
                                    />
                                    <p className="text-white text-center text-[9px] font-medium absolute -top-[2px] right-[2px]">
                                      {lang === "en" ? (
                                        <>{percentageDifference?.toFixed(2)}%<br />{t("off")}</>
                                      ) : (
                                        <>{t("off")}<br />{percentageDifference?.toFixed(2)}%</>
                                      )}
                                    </p>
                                  </>
                                )}
                                <p className="text-black font-normal text-base pt-1">
                                  {data.value} {data.unit}
                                </p>
                                <p className="text-black font-normal text-base pt-1">
                                  {constant.currency}
                                  {data?.our_price}
                                </p>
                                <p className="text-custom-black font-semibold text-sm pt-2">
                                  {hasOriginalPrice(data) && (
                                    <span className="text-black font-normal line-through">
                                      {constant.currency}
                                      {data?.other_price}
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                    </div>

                    {isVendorClosed ? null : isInCart ? (
                      <>
                        <div className="flex items-stretch mt-7 md:mt-20 w-[250px] h-12 rounded-md overflow-hidden border border-[#EBD9CC] bg-white">
                          <button
                            type="button"
                            className="flex-1 bg-[#FFF6EF] cursor-pointer flex justify-center items-center text-black active:opacity-80"
                            onClick={handleDecreaseQty}
                          >
                            <IoRemoveSharp className="text-2xl [&_path]:stroke-[60]" />
                          </button>
                          <p className="flex-1 bg-white text-black md:text-xl text-lg font-bold flex justify-center items-center">
                            {availableQty}
                          </p>
                          <button
                            type="button"
                            className="btn-add flex-1 cursor-pointer flex justify-center items-center active:opacity-80"
                            onClick={handleIncreaseQty}
                          >
                            <IoAddSharp className="text-2xl [&_path]:stroke-[60]" />
                          </button>
                        </div>
                      </>
                    ) : productsId.Quantity <= 0 ? (
                      <button className="bg-[#5CB447]/80 px-4 py-2 rounded-[8px] text-gray-200 font-semibold text-md md:mt-5 mt-4 cursor-not-allowed ">
                        {t("Out of Stock")}
                      </button>
                    ) : (
                      <button
                        className="bg-custom-green md:mt-20 px-4 py-2 w-[250px] rounded-[8px] text-white font-medium text-md  mt-4 cursor-pointer"
                        onClick={handleAddToCart}
                      >
                        {t("Add to Cart")}
                      </button>
                    )}
                    {productsId.isShipmentAvailable ? (
                      <p className="text-black font-normal text-[17px] md:mt-5 mt-2">
                        {t("Shipment Delivery is available")}
                      </p>
                    ) : (
                      <p className="text-black font-normal text-[17px] md:mt-5 mt-2">
                        {t("Shipment Delivery is not available")}
                      </p>
                    )}
                    <div className="w-full">
                      <ProductReviews
                        productReviews={productReviews}
                        slug={productsId.slug}
                        setVisible={setVisible}
                        setIndex={setIndex}
                        setImages={setImages}
                      />
                    </div>

                  </div>

                </div>
              </div>
            </div>
            <div className="md:my-6 my-3 py-4 ">
              <p className="text-black text-xl md:text-2xl font-bold mb-3">
                {t("About Product")}
              </p>

              <div className="grid md:grid-cols-2 grid-cols-1 gap-2">
                <div className="md:col-span-2">
                  <p className="text-black text-base md:text-[18px] font-bold">
                    {t(" Description")}:
                    <span className="text-custom-newGray font-normal ml-1">
                      {productsId?.short_description}
                    </span>
                  </p>
                </div>

                {/* Long Description */}
                <div className="md:col-span-2">
                  <p className="text-black text-base md:text-[18px] font-semibold mb-1">
                    {t("Long Description")}:{" "}
                    <span className="text-black text-base md:text-[18px] font-normal leading-relaxed">
                      {productsId?.long_description}
                    </span>
                  </p>
                </div>

                {productsId?.disclaimer && (
                  <div className="md:col-span-2">
                    <p className="text-black text-base md:text-[18px] font-semibold mb-1">
                      {t("Disclaimer")}:
                    </p>
                    <div
                      className="text-black text-base md:text-[18px] font-normal leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: productsId?.disclaimer }}
                    />
                  </div>
                )}

                {productsId?.Warning && (
                  <div className="md:col-span-2">
                    <p className="text-black text-base md:text-[18px] font-semibold mb-1">
                      {t("Warning")}:
                    </p>
                    <div
                      className="text-black text-base md:text-[18px] font-normal leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: productsId?.Warning }}
                    />
                  </div>
                )}

                {productsId?.ReturnPolicy && (
                  <div className="md:col-span-2">
                    <p className="text-black text-base md:text-[18px] font-semibold mb-1">
                      {t("Return Policy")}:
                    </p>
                    <div
                      className="text-black text-base md:text-[18px] font-normal leading-relaxed"
                      dangerouslySetInnerHTML={{
                        __html: productsId?.ReturnPolicy,
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
            {/* <ProductReviews
              productReviews={productReviews}
              slug={productsId.slug}
            /> */}

            <div className="bg-transparent max-w-7xl mx-auto">
              <p className="text-black text-xl font-bold md:mb-10 mb-5 md:mt-4 mt-4 ">
                {t("You might also like")}
              </p>
              <div className="grid lg:grid-cols-4 grid-cols-2 md:gap-2 gap-3  ">
                {productList.map((item, i) => (
                  <div key={i} className="w-full md:mb-5">
                    <GroceryCategories
                      loader={props.loader}
                      toaster={props.toaster}
                      item={item}
                      i={i}
                      url={`/product-details/${item?.slug}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>

    </>
  );
}

export default ProductDetails;

export async function getServerSideProps(context) {
  const { id } = context.params;

  console.log("h", context.params);

  const baseUrl = ConstantsUrl; // example: https://api.bachhoahouston.com

  try {
    // const productRes = await fetch(`${baseUrl}getProductByslug/${id}`);

    const productRes = await Api("get", `getProductByslug/${id}`, "", "");
    const product = productRes.data;

    const relatedRes = await fetch(
      `${baseUrl}getProductBycategoryId?category=${product.category.slug}&product_id=${product._id}`,
      {
        headers: {
          platform: APP_PLATFORM || "web",
          Platform: APP_PLATFORM || "web",
          "x-platform": APP_PLATFORM || "web",
          "app-version": APP_VERSION || "0.1.0",
          appversion: APP_VERSION || "0.1.0",
          "x-app-version": APP_VERSION || "0.1.0",
        },
      }
    );

    const relatedProducts = await relatedRes.json();
    const sameItem = relatedProducts?.data?.filter(
      (f) => f._id !== product._id
    );
    console.log("sameItem 123", sameItem);

    return {
      props: {
        product,
        relatedProducts: sameItem,
        notFoundProduct: false,
      },
    };
  } catch (err) {
    return {
      props: {
        product: null,
        relatedProducts: [],
        notFoundProduct: true,
      },
    };
  }
}
