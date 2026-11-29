/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return {
      // Fallback rewrites run after public files and app routes, so real
      // static assets under /demos/marketroom/ (JS, fonts, images) still serve
      // normally; any other path there is a client-side route of the MarketRoom
      // Expo SPA and gets its index.html. Asset-looking paths (_expo/, assets/,
      // anything with a file extension) are excluded so a missing file 404s
      // instead of silently returning HTML.
      fallback: [
        { source: "/demos/marketroom", destination: "/demos/marketroom/index.html" },
        {
          source: "/demos/marketroom/:path((?!_expo/|assets/|.*\\.\\w+$).*)",
          destination: "/demos/marketroom/index.html",
        },
      ],
    };
  },
};

export default nextConfig;
