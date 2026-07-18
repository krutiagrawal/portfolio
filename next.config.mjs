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
};

export default nextConfig;
