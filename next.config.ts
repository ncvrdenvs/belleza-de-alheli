/** @type {import('next').NextConfig} */
const nextConfig = {
  // Ignorar errores de TypeScript durante el build de producción
  typescript: {
    ignoreBuildErrors: true,
  },

  // Ignorar errores de ESLint durante el build de producción
  eslint: {
    ignoreDuringBuilds: true,
  },

  // Configuración de imágenes
  images: {
    remotePatterns: [
      {

        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;