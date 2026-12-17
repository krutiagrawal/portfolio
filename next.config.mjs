/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false, // R3F: avoid double-invoked effects disrupting the imperative GSAP timeline
  transpilePackages: ['three'],
  webpack: (config) => {
    // Allow importing GLSL as raw strings if ever needed.
    config.module.rules.push({
      test: /\.(glsl|vs|fs|vert|frag)$/,
      type: 'asset/source',
    });
    return config;
  },
  // The big, rarely-changing static files (3D models, pre-rendered room pictures, audio): let browsers keep them
  // for a week and refresh quietly in the background, instead of re-checking every one on every visit. Slow
  // connections pay for the ~12 MB of room assets once, not on each return.
  async headers() {
    const cache = [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }];
    return ['/models/:path*', '/lite/:path*', '/audio/:path*'].map((source) => ({ source, headers: cache }));
  },
};

export default nextConfig;
