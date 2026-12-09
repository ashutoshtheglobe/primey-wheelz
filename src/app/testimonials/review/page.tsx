import type { Metadata } from "next";
import {
  fetchReviewInviteByToken,
  fetchWebsiteConfig,
} from "@/services/backendApi";
import ReviewInviteClient from "./ReviewInviteClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const site = await fetchWebsiteConfig("primey-wheelz");
  const siteName = site?.companyName || "Primey Wheelz";

  return {
    title: `Leave a Review | ${siteName}`,
    description: `Share your customer experience and review with ${siteName}.`,
  };
}

export default async function ReviewInvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const resolvedParams = await searchParams;
  const token = resolvedParams?.token || "";
  const initialInvite = token ? await fetchReviewInviteByToken(token) : null;

  return <ReviewInviteClient token={token} initialInvite={initialInvite} />;
}
