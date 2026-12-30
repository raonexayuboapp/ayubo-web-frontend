import "server-only";
export const mobileApi =
  process.env.AYUBO_API_PROFILE === "mobile" ||
  /^https:\/\/ayubo\.eu(?::443)?\/api\/?$/i.test(
    process.env.AYUBO_API_URL ?? "",
  );
