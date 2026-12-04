"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ReviewInvitePublicInfo } from "@/types";
import { useWebsite } from "@/context/WebsiteContext";
import { fetchReviewInviteByToken } from "@/services/backendApi";
import TestimonialReviewForm from "@/components/TestimonialReviewForm";

interface ReviewInviteClientProps {
  token?: string;
  initialInvite?: ReviewInvitePublicInfo | null;
}

export default function ReviewInviteClient({
  token = "",
  initialInvite = null,
}: ReviewInviteClientProps) {
  const { site } = useWebsite();
  const [invite, setInvite] = useState<ReviewInvitePublicInfo | null>(
    initialInvite
  );
  const [loading, setLoading] = useState<boolean>(
    Boolean(token && !initialInvite)
  );

  useEffect(() => {
    if (!token || initialInvite) return;
    let active = true;
    fetchReviewInviteByToken(token).then((res) => {
      if (active) {
        setInvite(res);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [token, initialInvite]);

  const companyName =
    invite?.website?.companyName || site?.companyName || "Primey Wheelz";

  return (
    <div className="bg-zinc-950 text-white w-full pb-24 font-sans min-h-screen">
      {/* Hero Header */}
      <section className="relative w-full min-h-[290px] flex items-center justify-center overflow-hidden pt-24 pb-14">
        <div className="absolute inset-0">
          <img
            src={
              site?.aboutBanner ||
              site?.heroBanner ||
              "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1600&q=80"
            }
            alt="Leave a Review"
            className="w-full h-full object-cover opacity-20 scale-105 filter blur-xs"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-zinc-950/85 to-zinc-950" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[200px] bg-[#C2410C]/15 blur-3xl rounded-full pointer-events-none" />
        </div>

        <div className="relative z-10 text-center px-4 max-w-3xl mx-auto">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#C2410C]/15 border border-[#C2410C]/35 text-[#fb923c] text-[11px] font-mono font-bold uppercase tracking-widest mb-3">
            Customer Feedback
          </span>
          <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-widest font-mono text-white">
            Leave a Review
          </h1>
          <div className="w-16 h-0.5 bg-[#C2410C] mx-auto mt-4" />
          <p className="text-gray-300 text-sm sm:text-base mt-3">
            Tell us about your experience with {companyName}.
          </p>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 -mt-4 relative z-10">
        {loading ? (
          <div className="bg-white text-zinc-900 rounded-2xl p-10 text-center shadow-2xl">
            <p className="text-sm text-gray-500 animate-pulse">
              Loading your review invitation...
            </p>
          </div>
        ) : token && (!invite || !invite.valid) ? (
          <div className="bg-white text-zinc-900 rounded-2xl border border-gray-200 p-10 text-center shadow-2xl space-y-4">
            <h2 className="text-xl font-extrabold text-zinc-900">
              Review Link Invalid or Expired
            </h2>
            <p className="text-sm text-gray-600 max-w-md mx-auto">
              This review invitation link is no longer valid, or you can still
              submit a general review directly on our testimonials page.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <Link
                href="/testimonials"
                className="px-6 py-3 bg-[#C2410C] hover:bg-[#a33509] text-white text-xs font-bold uppercase tracking-wider rounded-lg transition"
              >
                Go to Testimonials
              </Link>
            </div>
          </div>
        ) : token && invite?.alreadySubmitted ? (
          <div className="bg-white text-zinc-900 rounded-2xl border border-gray-200 p-10 text-center shadow-2xl space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <svg
                className="w-7 h-7"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h2 className="text-xl font-extrabold text-zinc-900">
              Review Already Submitted
            </h2>
            <p className="text-sm text-gray-600 max-w-md mx-auto">
              Thank you! You have already submitted your review for{" "}
              <strong>{companyName}</strong> using this invitation.
            </p>
            <div className="pt-2">
              <Link
                href="/testimonials"
                className="inline-block px-6 py-3 bg-[#C2410C] hover:bg-[#a33509] text-white text-xs font-bold uppercase tracking-wider rounded-lg transition"
              >
                View Testimonials
              </Link>
            </div>
          </div>
        ) : (
          <TestimonialReviewForm
            companyName={companyName}
            slug={invite?.website?.slug || site?.slug || "primey-wheelz"}
            websiteId={invite?.website?.id || site?.id}
            token={token || undefined}
            initialReviewerName={invite?.recipientName || ""}
            lockedVehicleTitle={invite?.vehicleTitle || null}
            lockedVehicleImage={invite?.vehicleImage || null}
          />
        )}
      </section>
    </div>
  );
}
