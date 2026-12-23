import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The apps ship plain files (out/) and have no server. A folder per page (play/uno/index.html) works in every wrapper.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
