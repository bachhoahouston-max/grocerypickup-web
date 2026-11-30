export function getProductDetailMedia(product) {
  const variants = product?.varients || [];
  const images = (variants[0]?.image || []).map((src) => ({ type: "image", src }));
  const videos = (variants[0]?.video || []).map((src) => ({ type: "video", src }));
  const firstVideo = product?.firstDetailVideo;

  if (!firstVideo || !variants.some((variant) => variant?.video?.includes(firstVideo))) {
    return [...images, ...videos];
  }

  const videoIndex = videos.findIndex((video) => video.src === firstVideo);
  if (videoIndex !== -1) videos.splice(videoIndex, 1);
  return [{ type: "video", src: firstVideo }, ...images, ...videos];
}
