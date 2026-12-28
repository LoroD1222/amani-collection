import { notFound } from "next/navigation";
import { socialMetadata } from "@/components/routes";
import { getArt } from "@/components/rebuild/StayArt";
import { properties } from "@/components/content";
import { StayPage } from "@/components/rebuild/StayPage";
import { canonical, indexable } from "@/app/site";
export const dynamicParams = false;
export function generateStaticParams() {
  return properties
    .filter((p) => p.id !== "eserian")
    .map(({ slug }) => ({ slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = properties.find((p) => p.slug === slug);
  if (!p) notFound();
  const title = p.name + " | Amani Collection";
  const description = p.intro + " " + p.features;
  const url = canonical + "properties/" + slug;
  const images = [
    "/media/collection/" + getArt(slug).desktop.photo + "-1440.webp",
  ];
  return {
    title,
    description,
    alternates: { canonical: url },
    ...socialMetadata(title, description, url, images),
    robots: { index: indexable, follow: indexable },
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return <StayPage slug={(await params).slug} />;
}
