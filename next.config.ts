import type { NextConfig } from "next";
const config: NextConfig = {
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  // Keep previously published photo URLs working after moving them into assets.
  async rewrites() {
    return [
      { source: "/tea.jpg", destination: "/assets/images/tea-plantation.jpg" },
      {
        source: "/cinnamon.jpg",
        destination: "/assets/images/cinnamon-plantation.jpg",
      },
      {
        source: "/pepper.jpg",
        destination: "/assets/images/pepper-plantation.jpg",
      },
      {
        source: "/kitchen.jpg",
        destination: "/assets/images/whole-spices.jpg",
      },
      {
        source: "/spices.jpg",
        destination: "/assets/images/ground-spices.jpg",
      },
    ];
  },
  async redirects() {
    return [{ source: "/", destination: "/de", permanent: false }];
  },
};
export default config;
