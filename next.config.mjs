/** @type {import('next').NextConfig} */
// Static export for GitHub Pages. The Pages workflow sets NEXT_PUBLIC_BASE_PATH=/kishan-portfolio;
// locally it is empty, so `npm run dev` still serves from /.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''

const nextConfig = {
  output: 'export',
  trailingSlash: true,
  basePath,
  images: {
    unoptimized: true,
  },
}

export default nextConfig
