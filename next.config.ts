import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // CLAUDE.md holds this project's rules, so Next.js shouldn't write its own AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
