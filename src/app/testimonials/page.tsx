import type { Metadata } from "next";
import { fetchWebsiteConfig, fetchWebsiteTestimonials } from "@/services/backendApi";
import TestimonialsClient from "./TestimonialsClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const site = await fetchWebsiteConfig("primey-wheelz");
  const siteName = site?.companyName || "Primey Wheelz";
  const domain = site?.customDomain || "primeywheelz.co.nz";

  const title = `Testimonials | ${siteName}`;
  const description = `Read verified customer reviews and watch video testimonials from ${siteName} customers.`;
  const bannerOrLogo =
    site?.aboutBanner ||
    site?.heroBanner ||
    site?.logo ||
    "https://img.theglobe.nz/assets/images/theglobe-logo.svg";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `https://${domain}/testimonials`,
      siteName,
      images: [{ url: bannerOrLogo, alt: siteName }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [bannerOrLogo],
    },
  };
}

export default async function TestimonialsPage() {
  const site = await fetchWebsiteConfig("primey-wheelz");
  const slug = site?.slug || "primey-wheelz";
  const initialTestimonials = await fetchWebsiteTestimonials(slug);

  return <TestimonialsClient initialTestimonials={initialTestimonials} />;
}
