import { Suspense, useEffect, useState, useRef } from "react";
import MainHeader from "@/components/MainHeader";
import { Api } from "@/services/service";
import { useRouter } from "next/router";
import { FaChevronDown } from "react-icons/fa";
import GroceryCatories from "@/components/GroceryCatories";
import SellProduct from "@/components/SellProduct";
import { useTranslation } from "react-i18next";
import "react-multi-carousel/lib/styles.css";
import Head from "next/head";
import { useContext } from "react";
import { favoriteProductContext, userContext } from "./_app";
import ShopByCategory from "@/components/ShopByCategory";
import BestSeller from "@/components/BestSellers";
import { FaTag } from "react-icons/fa";
import { Loader2, Store, Truck, Package } from "lucide-react";
import NewArrival from "@/components/NewArrival";
import { usePathname } from "next/navigation";
import ComboOfferCards from "@/components/ComboOffer";
import CommunityModules from "@/components/CommunityModules";
import { useCategoryVisibility } from "@/components/CategoryVisibility";

export default function Home(props) {
  const { t } = useTranslation();
  const categoriesVisible = useCategoryVisibility();
  const [user] = useContext(userContext);
  const router = useRouter();
  const [setFavorite] = useContext(favoriteProductContext);
  const pathname = usePathname();


  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    fetchFavorite();
  }, []);

  // useEffect(() => {
  //   window.scrollTo(0, 0);
  // }, [pathname]);

  const fetchFavorite = async () => {
    // props.loader(true);
    try {
      const res = await Api("get", "getFavourite", null, router, {
        id: user._id,
      });
      const favs = Array.isArray(res?.data) ? res.data : [];
      setFavorite(favs);
      localStorage.setItem("Favorite", JSON.stringify(favs));
    } catch (err) {
      props.loader(false);
    }
  };

  return (
    <>
      <Head>
        <title>Bách Hóa Houston | Vietnamese & Asian Grocery Store in Houston, TX</title>
        <meta
          name="description"
          content="Shop authentic Vietnamese & Asian groceries at Bach Hoa Houston, TX. Fresh produce, pantry staples, frozen foods & more. Curbside pickup, same-day delivery & shipping available!"
        />
        <link rel="canonical" href="https://www.bachhoahouston.com/" />
      </Head>
      <div className="bg-[var(--theme-var)] md:bg-[var(--theme-dek)]">
        <div className="mx-auto px-2 mt-1">
          <Suspense fallback={<div>Loading.....</div>}>
            <MainHeader />
          </Suspense>
          <div className="-mt-2 mb-0 flex justify-center -mx-2 md:mx-0">
            <div className="grid grid-cols-3 w-full bg-[#fdfcf8] border-2 border-[#e0d8cc] rounded-2xl overflow-hidden divide-x-2 divide-[#e0d8cc]">
              {[
                { label: "Pickup at Store", Icon: Store },
                { label: "Home Delivery", Icon: Truck },
                { label: "Ship It", Icon: Package },
              ].map(({ label, Icon }) => (
                <div
                  key={label}
                  className="flex flex-col items-center justify-center gap-2 py-3 md:py-4 px-1 text-center"
                >
                  <Icon className="w-7 h-7 md:w-9 md:h-9 text-[#464428]" strokeWidth={1.8} />
                  <p className="text-[12px] md:text-[20px] font-bold text-[#464428]">
                    {t(label)}
                  </p>
                </div>
              ))}
            </div>
          </div>
          {categoriesVisible && (
            <div className="mb-2">
              <Suspense fallback={<div>Loading.....</div>}>
                <ShopByCategory loader={props.loader} toaster={props.toaster} />
              </Suspense>
            </div>
          )}
          <CommunityModules />
          <div className="">
            <Suspense fallback={<div>Loading.....</div>}>
              <ComboOfferCards loader={props.loader} toaster={props.toaster} />
            </Suspense>
          </div>
          {/* <div className="flex md:hidden ">
            <Suspense fallback={<div>Loading.....</div>}>
              <ShopByCategory loader={props.loader} toaster={props.toaster} />
            </Suspense>
          </div> */}
          <Suspense fallback={<div>Loading.....</div>}>
            <SellProduct loader={props.loader} toaster={props.toaster} />
          </Suspense>

          <div className="bg-transparent w-full md:block hidden">
            <section className="bg-transparent w-full relative flex flex-col justify-center items-center">
              <div className=" mx-auto px-0">
                <Suspense fallback={<div>Loading.....</div>}>
                  <BestSeller loader={props.loader} toaster={props.toaster} />
                </Suspense>
              </div>
            </section>
          </div>

          <div className="bg-transparent w-full md:block hidden">
            <section className="bg-transparent w-full relative flex flex-col justify-center items-center">
              <div className=" mx-auto px-0">
                <Suspense fallback={<div>Loading.....</div>}>
                  <NewArrival loader={props.loader} toaster={props.toaster} />
                </Suspense>
              </div>
            </section>
          </div>

          <div className="bg-transparent w-full ">
            <section className="bg-transparent w-full relative flex flex-col justify-center items-center">
              <div className=" mx-auto px-0">
                <Suspense fallback={<div>Loading.....</div>}>
                  <AllProducts loader={props.loader} toaster={props.toaster} />
                </Suspense>
              </div>
            </section>
          </div>
        </div>
      </div>

    </>
  );
}


function AllProducts(props) {
  const categoriesVisible = useCategoryVisibility();
  const router = useRouter();
  const { t } = useTranslation();

  const [category, setCategory] = useState([]);
  const [productList, setProductList] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true); // ✅ New state
  const observerRef = useRef(null);
  const restoredRef = useRef(false);
  const dataLimit = 18;

  useEffect(() => {
    const key = "bhh_home_products";
    const saved = sessionStorage.getItem(key);

    async function fetchData() {
      const cat = await Api("get", "getCategory", null, router);
      setCategory(cat.data || []);
    }
    fetchData();

    if (saved) {
      try {
        const { scrollY, page: savedPage } = JSON.parse(saved);
        sessionStorage.removeItem(key);
        restoredRef.current = true;

        // One API call with larger limit to reload all pages at once
        const bulkLimit = (savedPage || 1) * dataLimit;
        setLoadingMore(true);
        Api("get", `getTopSoldProduct?page=1&limit=${bulkLimit}`, null, router).then(
          (res) => {
            if (res?.data) {
              setProductList(res.data);
              setPage(savedPage || 1);
              setHasMore(res.data.length >= bulkLimit);
            }
            setLoadingMore(false);
            restoredRef.current = false;
            setTimeout(() => window.scrollTo(0, scrollY || 0), 500);
          },
          () => { setLoadingMore(false); restoredRef.current = false; }
        );
      } catch {
        sessionStorage.removeItem(key);
        fetchProducts(1, true);
      }
    } else {
      fetchProducts(1, true);
    }
  }, []);

  const fetchProducts = async (pageNum, reset = false) => {
    try {
      setLoadingMore(true);
      const res = await Api(
        "get",
        `getTopSoldProduct?page=${pageNum}&limit=${dataLimit}`,
        null,
        router
      );

      if (res?.data) {
        if (res.data.length === 0 || res.data.length < dataLimit) {
          setHasMore(false);
        }
        setPage(pageNum);
        setProductList((prev) => (reset ? res.data : [...prev, ...res.data]));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMore(false);
    }
  };

  const fetchProductsByCategory = async (
    categoryId,
    pageNum = 1,
    limit = dataLimit
  ) => {
    try {
      setLoadingMore(true);
      const res = await Api(
        "get",
        `getProductbycategory/${categoryId}?page=${pageNum}&limit=${limit}`,
        "",
        router
      );

      if (res?.data && Array.isArray(res.data)) {
        if (res.data.length === 0 || res.data.length < limit) {
          setHasMore(false);
        }

        setProductList((prev) =>
          pageNum === 1 ? res.data : [...prev, ...res.data]
        );
      }
    } catch (err) {
      console.error(err);
      props.toaster({ type: "error", message: err?.message });
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !loadingMore && hasMore) {
        setPage((prev) => prev + 1);
      }
    });

    const loader = document.querySelector("#infinite-loader");
    if (loader) observer.observe(loader);

    return () => observer.disconnect();
  }, [hasMore, loadingMore]);

  useEffect(() => {
    if (page > 1 && !restoredRef.current) {
      if (selectedCategory === "all") {
        fetchProducts(page);
      } else {
        fetchProductsByCategory(selectedCategory, page);
      }
    }
  }, [page]);

  useEffect(() => {
    const handleRouteChangeStart = () => {
      try {
        sessionStorage.setItem(
          "bhh_home_products",
          JSON.stringify({ scrollY: window.scrollY, page })
        );
      } catch { /* sessionStorage full */ }
    };
    router.events.on("routeChangeStart", handleRouteChangeStart);
    return () => router.events.off("routeChangeStart", handleRouteChangeStart);
  }, [page]);

  const handleCategoryClickAll = () => {
    setSelectedCategory("all");
    setPage(1);
    setHasMore(true);
    fetchProducts(1, true);
  };

  const handleCategoryClick = (id) => {
    setSelectedCategory(id);
    setPage(1);
    setHasMore(true);
    fetchProductsByCategory(id, 1);
  };

  const CategoryDropdown = () => {
    const [open, setOpen] = useState(false);
    const selectedName =
      selectedCategory === "all"
        ? t("View All")
        : category?.find((cat) => cat._id === selectedCategory)?.name ||
        t("View All");

    const handleSelect = (value) => {
      setOpen(false);
      value === "all" ? handleCategoryClickAll() : handleCategoryClick(value);
    };

    return (
      <div className="relative w-full md:w-full mb-4 bg-transparent">
        <button
          onClick={() => setOpen(!open)}
          className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 border border-gray-300 rounded-lg shadow-sm transition font-semibold text-gray-800 min-w-80"
        >
          <span className="flex items-center gap-2">
            <FaTag className="text-custom-green" />
            {t("Filter")} : {selectedName}
          </span>
          <FaChevronDown
            className={`text-custom-green transition-transform duration-300 ${open ? "rotate-180" : ""
              }`}
          />
        </button>

        {open && (
          <ul className="absolute left-0 right-0 mt-2 bg-white rounded-lg border border-gray-200 shadow-xl max-h-64 overflow-y-auto z-30">
            <li
              onClick={() => handleSelect("all")}
              className={`flex items-center gap-3 px-4 py-2 cursor-pointer text-sm font-semibold hover:bg-gray-100 transition ${selectedCategory === "all"
                ? "text-custom-green bg-gray-50"
                : "text-gray-800"
                }`}
            >
              <FaTag />
              {t("View All")}
            </li>
            {category.slice(0, 13).map((cat) => (
              <li
                key={cat._id}
                onClick={() => handleSelect(cat._id)}
                className={`flex items-center gap-3 px-4 py-2 cursor-pointer text-sm font-semibold hover:bg-gray-100 transition ${selectedCategory === cat._id
                  ? "text-custom-green bg-gray-50"
                  : "text-gray-800"
                  }`}
              >
                <FaTag />
                {cat.name}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col relative">
      {/* <div className="md:hidden sticky top-0 z-40 bg-white px-2 py-2 shadow-sm">
        <CategoryDropdown />
      </div> */}
      <div className="md:flex justify-between hidden">
        <h1 className=" text-[20px] md:text-2xl font-bold pt-5 text-[#2E7D32]">
          ⭐ {t("BHH Picks")}
        </h1>
        {categoriesVisible && (
          <div className="hidden md:block">
            <CategoryDropdown />
          </div>
        )}
      </div>


      <div className="grid md:grid-cols-6 lg:grid-cols-6 grid-cols-2 gap-2 mx-auto w-full">
        {productList.length > 0 ? (
          productList.map((item, i) => (
            <GroceryCatories
              loader={props.loader}
              toaster={props.toaster}
              key={i}
              item={item}
              i={i}
              url={`/product-details/${item?.slug}`}
            />
          ))
        ) : (
          <div className="col-span-6 flex justify-center text-[16px] text-gray-500 min-h-[200px]">
            {t("No products available")}.
          </div>
        )}
      </div>

      <div
        id="infinite-loader"
        className="text-center py-6 flex justify-center"
      >
        {loadingMore && (
          <Loader2 className="text-custom-green animate-spin w-8 h-8" />
        )}
      </div>
    </div>
  );
}



// import { Suspense, useEffect, useState, useRef } from "react";
// import MainHeader from "@/components/MainHeader";
// import { Api } from "@/services/service";
// import { useRouter } from "next/router";
// import { FaChevronDown } from "react-icons/fa";
// import GroceryCatories from "@/components/GroceryCatories";
// import SellProduct from "@/components/SellProduct";
// import { useTranslation } from "react-i18next";
// import "react-multi-carousel/lib/styles.css";
// import Head from "next/head";
// import { useContext } from "react";
// import { favoriteProductContext, userContext } from "./_app";
// import ShopByCategory from "@/components/ShopByCategory";
// import BestSeller from "@/components/BestSellers";
// import { FaTag } from "react-icons/fa";
// import { Loader2 } from "lucide-react";
// import NewArrival from "@/components/NewArrival";

// export default function Home(props) {
//   const { t } = useTranslation();
//   const [user] = useContext(userContext);
//   const router = useRouter();
//   const [setFavorite] = useContext(favoriteProductContext);
//   const [isSticky, setIsSticky] = useState(false);
//   const categoryRef = useRef(null);
//   const sentinelRef = useRef(null);

//   useEffect(() => {
//     const token = localStorage.getItem("token");
//     if (!token) return;
//     fetchFavorite();
//   }, []);

//   useEffect(() => {
//     const sentinel = sentinelRef.current;
//     if (!sentinel) return;

//     const observer = new IntersectionObserver(
//       ([entry]) => {
//         setIsSticky(!entry.isIntersecting);
//       },
//       { threshold: 0, rootMargin: "0px" }
//     );

//     observer.observe(sentinel);
//     return () => observer.disconnect();
//   }, []);

//   const fetchFavorite = async () => {
//     try {
//       const res = await Api("get", "getFavourite", null, router, {
//         id: user._id,
//       });
//       const favs = Array.isArray(res?.data) ? res.data : [];
//       setFavorite(favs);
//       localStorage.setItem("Favorite", JSON.stringify(favs));
//     } catch (err) {
//       props.loader(false);
//     }
//   };

//   return (
//     <>
//       <Head>
//         <title>Shop Everyday Essentials at Bachhoahouston Today</title>
//         <meta
//           name="description"
//           content="Bachhoahouston offers top-quality groceries, beauty & more with fast home delivery, curbside pickup & shipping. Shop daily essentials now!"
//         />
//         <link rel="canonical" href="https://www.bachhoahouston.com/" />
//       </Head>
//       <div className="bg-[var(--theme-var)] md:bg-[var(--theme-dek)]">
//         <div className="mx-auto md:w-full md:px-10 mt-1">
//           <Suspense fallback={<div>Loading.....</div>}>
//             <MainHeader />
//           </Suspense>

//           {/* Sentinel element to detect when ShopByCategory leaves viewport */}
//           <div ref={sentinelRef} className="h-0" />

//           {/* Sticky wrapper */}
//           <div
//             ref={categoryRef}
//             className={`w-full z-50 transition-shadow duration-300 ${isSticky
//                 ? "sticky top-0 bg-white shadow-md"
//                 : "bg-transparent"
//               }`}
//           >
//             <Suspense fallback={<div>Loading.....</div>}>
//               <ShopByCategory loader={props.loader} toaster={props.toaster} />
//             </Suspense>
//           </div>

//           <Suspense fallback={<div>Loading.....</div>}>
//             <SellProduct loader={props.loader} toaster={props.toaster} />
//           </Suspense>

//           <div className="bg-transparent w-full md:block hidden">
//             <section className="bg-transparent w-full relative flex flex-col justify-center items-center">
//               <div className="mx-auto px-2 md:px-0">
//                 <Suspense fallback={<div>Loading.....</div>}>
//                   <BestSeller loader={props.loader} toaster={props.toaster} />
//                 </Suspense>
//               </div>
//             </section>
//           </div>

//           <div className="bg-transparent w-full md:block hidden">
//             <section className="bg-transparent w-full relative flex flex-col justify-center items-center">
//               <div className="mx-auto px-2 md:px-0">
//                 <Suspense fallback={<div>Loading.....</div>}>
//                   <NewArrival loader={props.loader} toaster={props.toaster} />
//                 </Suspense>
//               </div>
//             </section>
//           </div>

//           <div className="bg-transparent w-full">
//             <section className="bg-transparent w-full relative flex flex-col justify-center items-center">
//               <div className="mx-auto px-2 md:px-0">
//                 <Suspense fallback={<div>Loading.....</div>}>
//                   <AllProducts loader={props.loader} toaster={props.toaster} />
//                 </Suspense>
//               </div>
//             </section>
//           </div>
//         </div>
//       </div>
//     </>
//   );
// }


// function AllProducts(props) {
//   const router = useRouter();
//   const { t } = useTranslation();

//   const [category, setCategory] = useState([]);
//   const [productList, setProductList] = useState([]);
//   const [selectedCategory, setSelectedCategory] = useState("all");
//   const [page, setPage] = useState(1);
//   const [loadingMore, setLoadingMore] = useState(false);
//   const [hasMore, setHasMore] = useState(true);
//   const observerRef = useRef(null);
//   const dataLimit = 21;

//   useEffect(() => {
//     async function fetchData() {
//       const cat = await Api("get", "getCategory", null, router);
//       setCategory(cat.data || []);
//       fetchProducts(1, true);
//     }
//     fetchData();
//   }, []);

//   const fetchProducts = async (pageNum, reset = false) => {
//     try {
//       setLoadingMore(true);
//       const res = await Api(
//         "get",
//         `getTopSoldProduct?page=${pageNum}&limit=${dataLimit}`,
//         null,
//         router
//       );

//       if (res?.data) {
//         if (res.data.length === 0 || res.data.length < dataLimit) {
//           setHasMore(false);
//         }
//         setPage(pageNum);
//         setProductList((prev) => (reset ? res.data : [...prev, ...res.data]));
//       }
//     } catch (err) {
//       console.error(err);
//     } finally {
//       setLoadingMore(false);
//     }
//   };

//   const fetchProductsByCategory = async (
//     categoryId,
//     pageNum = 1,
//     limit = dataLimit
//   ) => {
//     try {
//       setLoadingMore(true);
//       const res = await Api(
//         "get",
//         `getProductbycategory/${categoryId}?page=${pageNum}&limit=${limit}`,
//         "",
//         router
//       );

//       if (res?.data && Array.isArray(res.data)) {
//         if (res.data.length === 0 || res.data.length < limit) {
//           setHasMore(false);
//         }
//         setProductList((prev) =>
//           pageNum === 1 ? res.data : [...prev, ...res.data]
//         );
//       }
//     } catch (err) {
//       console.error(err);
//       props.toaster({ type: "error", message: err?.message });
//     } finally {
//       setLoadingMore(false);
//     }
//   };

//   useEffect(() => {
//     const observer = new IntersectionObserver((entries) => {
//       if (entries[0].isIntersecting && !loadingMore && hasMore) {
//         setPage((prev) => prev + 1);
//       }
//     });

//     const loader = document.querySelector("#infinite-loader");
//     if (loader) observer.observe(loader);

//     return () => observer.disconnect();
//   }, [hasMore, loadingMore]);

//   useEffect(() => {
//     if (page > 1) {
//       if (selectedCategory === "all") {
//         fetchProducts(page);
//       } else {
//         fetchProductsByCategory(selectedCategory, page);
//       }
//     }
//   }, [page]);

//   const handleCategoryClickAll = () => {
//     setSelectedCategory("all");
//     setPage(1);
//     setHasMore(true);
//     fetchProducts(1, true);
//   };

//   const handleCategoryClick = (id) => {
//     setSelectedCategory(id);
//     setPage(1);
//     setHasMore(true);
//     fetchProductsByCategory(id, 1);
//   };

//   const CategoryDropdown = () => {
//     const [open, setOpen] = useState(false);
//     const selectedName =
//       selectedCategory === "all"
//         ? t("View All")
//         : category?.find((cat) => cat._id === selectedCategory)?.name ||
//         t("View All");

//     const handleSelect = (value) => {
//       setOpen(false);
//       value === "all" ? handleCategoryClickAll() : handleCategoryClick(value);
//     };

//     return (
//       <div className="relative w-full md:w-full mb-4 bg-transparent">
//         <button
//           onClick={() => setOpen(!open)}
//           className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 border border-gray-300 rounded-lg shadow-sm transition font-semibold text-gray-800 min-w-80"
//         >
//           <span className="flex items-center gap-2">
//             <FaTag className="text-custom-green" />
//             {t("Filter")} : {selectedName}
//           </span>
//           <FaChevronDown
//             className={`text-custom-green transition-transform duration-300 ${open ? "rotate-180" : ""
//               }`}
//           />
//         </button>

//         {open && (
//           <ul className="absolute left-0 right-0 mt-2 bg-white rounded-lg border border-gray-200 shadow-xl max-h-64 overflow-y-auto z-30">
//             <li
//               onClick={() => handleSelect("all")}
//               className={`flex items-center gap-3 px-4 py-2 cursor-pointer text-sm font-semibold hover:bg-gray-100 transition ${selectedCategory === "all"
//                   ? "text-custom-green bg-gray-50"
//                   : "text-gray-800"
//                 }`}
//             >
//               <FaTag />
//               {t("View All")}
//             </li>
//             {category.slice(0, 13).map((cat) => (
//               <li
//                 key={cat._id}
//                 onClick={() => handleSelect(cat._id)}
//                 className={`flex items-center gap-3 px-4 py-2 cursor-pointer text-sm font-semibold hover:bg-gray-100 transition ${selectedCategory === cat._id
//                     ? "text-custom-green bg-gray-50"
//                     : "text-gray-800"
//                   }`}
//               >
//                 <FaTag />
//                 {cat.name}
//               </li>
//             ))}
//           </ul>
//         )}
//       </div>
//     );
//   };

//   return (
//     <div className="flex flex-col relative">
//       <div className="md:flex justify-between md:mt-5 hidden">
//         <h1 className="text-[20px] md:text-2xl font-bold pt-5 text-[#2E7D32]">
//           ⭐ {t("BHH Picks")}
//         </h1>
//         <div className="hidden md:block">
//           <CategoryDropdown />
//         </div>
//       </div>

//       <div className="grid md:grid-cols-7 lg:grid-cols-7 grid-cols-2 gap-2 mx-auto w-full">
//         {productList.length > 0 ? (
//           productList.map((item, i) => (
//             <GroceryCatories
//               loader={props.loader}
//               toaster={props.toaster}
//               key={i}
//               item={item}
//               i={i}
//               url={`/product-details/${item?.slug}`}
//             />
//           ))
//         ) : (
//           <div className="col-span-6 flex justify-center text-[16px] text-gray-500 min-h-[200px]">
//             {t("No products available")}.
//           </div>
//         )}
//       </div>

//       <div
//         id="infinite-loader"
//         className="text-center py-6 flex justify-center"
//       >
//         {loadingMore && (
//           <Loader2 className="text-custom-green animate-spin w-8 h-8" />
//         )}
//       </div>
//     </div>
//   );
// }
