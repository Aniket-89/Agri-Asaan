import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { getDictionary } from "@/lib/i18n/dictionary";
import { DemoExperience } from "@/modules/smart-crop-doctor-demo/components/demo-experience";

export const instant = false;

export const viewport: Viewport = {
  themeColor: "#414d3e",
};

export async function generateMetadata(): Promise<Metadata> {
  await getDictionary();
  return {
    title: { absolute: "Smart Crop Doctor" },
    description: "Manage your farms, crop scans and field services.",
    manifest: "/smart-crop-doctor.webmanifest",
    icons: {
      apple: "/smart-crop-doctor-icon-192.png",
    },
  };
}

async function RequestTimeMarker() {
  await connection();
  return null;
}

export default async function FarmerPage({ params }: PageProps<"/[lang]/farmer">) {
  const { lang } = await params;
  if (lang !== "en") {
    redirect("/en/farmer");
  }

  return (
    <>
      <DemoExperience />
      <Suspense>
        <RequestTimeMarker />
      </Suspense>
    </>
  );
}
