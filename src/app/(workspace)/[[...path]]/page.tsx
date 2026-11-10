import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}): Promise<Metadata> {
  const { path } = await params;
  return path?.[0] === "roadmaps" ? { title: "Roadmaps · Kynetic" } : {};
}

// The shared layout owns the workspace so navigation does not reset its state.
export default function Page() {
  return null;
}
