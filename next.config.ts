import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['@libsql/client', 'pg', 'mammoth'],
};

export default nextConfig;
