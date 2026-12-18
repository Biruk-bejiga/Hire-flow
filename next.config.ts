import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Statically typed <Link href> values across the app.
  typedRoutes: true,
  // Keep the Postgres driver out of the bundler; it is a native/Node module.
  serverExternalPackages: ["postgres"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
