import { notFound } from "next/navigation";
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
  return {
    title: p.name + " | Amani Collection",
    description: p.intro + " " + p.features,
    alternates: { canonical: canonical + "properties/" + slug },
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
