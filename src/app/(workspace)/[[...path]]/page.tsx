import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}): Promise<Metadata> {
  const { path } = await params;
  return path?.[0] === "roadmaps"
    ? { title: "Goals · Kynetic" }
    : ["resources", "profile"].includes(path?.[0] || "")
      ? { title: "Documents · Kynetic" }
      : {};
}

// The shared layout owns the workspace so navigation does not reset its state.
export default function Page() {
  return null;
}
