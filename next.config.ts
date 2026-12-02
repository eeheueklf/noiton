import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // 프로필 이미지를 서버 액션으로 업로드 (기본 1MB)
    serverActions: { bodySizeLimit: "5mb" },
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'ffljxuocyfwspbvkjlvy.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
};

export default nextConfig;
