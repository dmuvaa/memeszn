/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    // Old category URLs from before templates were split into format categories.
    return [
      { source: "/memes/category/classic-memes", destination: "/memes", permanent: true },
      { source: "/memes/category/anime-memes", destination: "/memes", permanent: true },
    ]
  },
  typescript: {
    ignoreBuildErrors: true,
  },
}

export default nextConfig
