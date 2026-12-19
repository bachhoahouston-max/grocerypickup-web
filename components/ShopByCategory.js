import React, { useContext, useEffect, useState } from "react";
import Image from "next/image";
import { Api } from "@/services/service";
import { useRouter } from "next/router";
import { useTranslation } from "react-i18next";
import { ShoppingCart } from "lucide-react";
import { IoIosArrowForward } from "react-icons/io";
import Link from "next/link";
import { languageContext, userContext } from "@/pages/_app";
import { BUY_IT_AGAIN_SLUG } from "@/services/buyItAgain";

const CategoryCard = ({ item, url, router }) => {
  const { lang } = useContext(languageContext);
  const [user] = useContext(userContext);
  const isBuyItAgain = url === `/categories/${BUY_IT_AGAIN_SLUG}`;

  const handleClick = (event) => {
    if (isBuyItAgain && !user?.token) {
      event.preventDefault();
      router.push("/rewards");
    }
  };

  return (
    <Link
      className="flex flex-col items-center group cursor-pointer transition-transform hover:-translate-y-1 "
      onClick={handleClick}
      href={url}
    >
      <div className="relative mb-3">
        <div className="relative w-28 h-28 md:w-28 md:h-28 rounded-full group-hover:shadow-xl group-hover:scale-105 shadow-md transition-all duration-300">
          <Image
            src={item?.image}
            alt={item?.name || "Category"}
            fill
            className="object-cover rounded-full"
          />
        </div>
      </div>
      <p className="text-black text-[14px] md:text-[16px] font-medium text-center">
        {lang === "en" ? item?.name : item?.v_name || item?.name}
      </p>
    </Link>
  );
};

function ShopByCategory() {
  const [categorys, setCategory] = useState([]);
  const router = useRouter();
  const { t } = useTranslation();
  const { lang } = useContext(languageContext);
  const [user] = useContext(userContext);

  const [width, setWidth] = useState(360);
  // useEffect(() => {
  //   const handleResize = () => {
  //     console.log("window", window);
  //     setWidth(window.innerWidth);
  //   };
  //   // if (typeof window !== 'undefined') {

  //   window.addEventListener('resize', handleResize);
  //   // }

  //   return () => window.removeEventListener('resize', handleResize);
  // }
  //   , []);

  useEffect(() => {
    async function fetchData() {
      const cat = await Api("get", "getCategory", null, router);
      setCategory(cat.data);
    }
    fetchData();

    const handleResize = () => {
      console.log("window", window);
      setWidth(window.innerWidth);
    };
    if (typeof window !== "undefined") {
      handleResize();
    }
  }, [router]);

  return (
    <div className="bg-transparent mt-4 mb-0  ">
      <div className="hidden md:block md:w-full mx-auto">
        <h1 className="text-xl md:text-[28px] text-[#2E7D32] font-semibold  leading-[36px] tracking-[0]  md:mb-5 mb-2 py-2 hidden md:flex">
          {/* {t("Shop By Category")} */}
          <ShoppingCart className="text-[#2E7D32] h-8 w-8 mr-2" />{" "}
          {t("Browse by Category")}
        </h1>
        <div
          className="overflow-x-auto scrollbar-hide"
          style={{ maxWidth: width - 80 }}
        >
          <div className="sm:grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:flex gap-6 md:gap-8 ">
            <CategoryCard
              item={{ name: "Buy it again", v_name: "Mua lại", image: "/BuyItAgain.png" }}
              url={`/categories/${BUY_IT_AGAIN_SLUG}`}
              router={router}
            />
            <Link
              className="flex flex-col items-center group cursor-pointer transition-transform hover:-translate-y-1"
              // onClick={() =>
              //   router.push("/categories/all?category=all&sort_by=new")
              // }
              href="/categories/all?category=all&sort_by=new"
            >
              <div className="relative mb-2">
                <div className="relative w-28 h-28 md:w-28 md:h-28 rounded-full  group-hover:scale-105 transition-all duration-300">
                  <Image
                    src="/NewArrival.png"
                    alt="Category"
                    fill
                    className="object-contain"
                  />
                </div>
              </div>
              <p className="text-black text-[14px] sm:text-[16px] font-semibold text-center">
                {t("New Arrivals")}
              </p>
            </Link>

            {/* <div
            className="flex flex-col items-center group cursor-pointer transition-transform hover:-translate-y-1"
            onClick={() =>
              router.push("/categories/bulk-buy")
            }
          >
            <div className="relative mb-3">
              <div className="relative w-32 h-32 md:w-40 md:h-40 rounded-full group-hover:shadow-xl group-hover:scale-105 shadow-md transition-all duration-300">
                <Image
                  // src={item?.image}
                  alt="Category"
                  fill
                  className="object-cover rounded-full"
                  sizes="(max-width: 768px) 100px, 120px"
                />
              </div>

            </div>
            <p className="text-black text-[14px] sm:text-[16px] font-semibold text-center">
              Best Bulk Buys
            </p>
          </div> */}

            {categorys.map((category, index) => (
              <CategoryCard
                key={index}
                item={category}
                url={`/categories/${category?.slug}`}
                router={router}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Mobile Category Row */}
      <div className="md:hidden" style={{ maxWidth: width - 32 }}>
        <div className="flex items-center justify-between mb-2 px-1">
          <h2 className="text-lg font-bold text-custom-green">{t("Categories")}</h2>
          <Link
            href="/categories/all?category=all"
            className="flex items-center gap-1 text-custom-green text-sm font-semibold"
          >
            {t("View all")}
            <IoIosArrowForward className="w-4 h-4" />
          </Link>
        </div>
        <div className=" overflow-x-auto scrollbar-hide px-1 w-full">
          <div className="flex gap-1.5 w-full min-w-0">
            {/* Buy it again */}
            <div
              className="flex flex-col items-center bg-white rounded-[5px] shadow-sm p-2 min-w-[76px] flex-shrink-0 cursor-pointer transition-transform hover:-translate-y-1"
              onClick={() =>
                router.push(user?.token ? `/categories/${BUY_IT_AGAIN_SLUG}` : "/rewards")
              }
            >
              <div className="relative w-[54px] h-[54px] mb-2">
                <Image
                  src="/BuyItAgain.png"
                  alt={t("Buy it again")}
                  fill
                  className="object-contain"
                />
              </div>
              <p className="text-black text-[10px] font-semibold text-center leading-tight line-clamp-2 break-words">
                {t("Buy it again")}
              </p>
            </div>

            {/* New Arrival */}
            <div
              className="flex flex-col items-center bg-white rounded-[5px] shadow-sm p-2 min-w-[76px] flex-shrink-0 cursor-pointer transition-transform hover:-translate-y-1"
              onClick={() =>
                router.push("/categories/all?category=all&sort_by=new")
              }
            >
              <div className="relative w-[54px] h-[54px] mb-2">
                <Image
                  src="/NewArrival.png"
                  alt={t("New Arrivals")}
                  fill
                  className="object-contain"
                />
              </div>
              <p className="text-black text-[10px] font-semibold text-center leading-tight line-clamp-2 break-words">
                {t("New Arrivals")}
              </p>
            </div>

            {/* Category Items */}
            {categorys.map((category, index) => (
              <div
                key={index}
                className="flex flex-col items-center bg-white rounded-[5px] shadow-sm p-2 min-w-[76px] flex-shrink-0 cursor-pointer transition-transform hover:-translate-y-1"
                onClick={() => router.push(`/categories/${category?.slug}`)}
              >
                <div className="relative w-[54px] h-[54px] mb-2">
                  <Image
                    src={category?.image}
                    alt={category?.name || "Category"}
                    fill
                    className="object-contain"
                  />
                </div>
                <p className="text-black text-[10px] font-semibold text-center leading-tight line-clamp-2 break-words">
                  {lang === "en" ? category?.name : category?.v_name || category?.name}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ShopByCategory;
