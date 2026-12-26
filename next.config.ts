import type { NextConfig } from "next";

if (process.env.VERCEL_ENV === 'production' || process.env.CHECK_PUBLICATION === '1') {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || '';
  if (!/^[^@ ]+@[^@ ]+\.[a-z]{2,}$/i.test(email) || /example|localhost|remplir/i.test(email) ||
      process.env.VERIFIED_CONTACT_EMAIL !== email) {
    throw new Error('Production suspendue : configurez une adresse de contact testée et confirmez-la dans VERIFIED_CONTACT_EMAIL.');
  }
}

const nextConfig: NextConfig = {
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