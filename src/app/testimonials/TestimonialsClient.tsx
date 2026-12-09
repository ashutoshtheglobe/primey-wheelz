"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { WebsiteTestimonial } from "@/types";
import { useWebsite } from "@/context/WebsiteContext";
import {
  fetchWebsiteTestimonials,
  submitPublicWebsiteTestimonial,
} from "@/services/backendApi";
import TestimonialReviewForm, {
  QueuedBackgroundReviewSubmit,
} from "@/components/TestimonialReviewForm";

interface TestimonialsClientProps {
  initialTestimonials?: WebsiteTestimonial[];
}

function StarRating({
  rating,
  size = "md",
}: {
  rating: number;
  size?: "sm" | "md" | "lg";
}) {
  const clamped = Math.max(0, Math.min(5, Number(rating || 0)));
  const sizeClass =
    size === "lg" ? "w-5 h-5" : size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4";

  return (
    <div
      className="inline-flex items-center gap-0.5"
      aria-label={`${clamped.toFixed(2)} out of 5 stars`}
    >
      {[0, 1, 2, 3, 4].map((idx) => {
        const fillPercent = Math.max(0, Math.min(1, clamped - idx)) * 100;
        return (
          <span key={idx} className={`relative inline-block ${sizeClass}`}>
            <svg
              viewBox="0 0 24 24"
              className="w-full h-full text-[#f5b301]"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
              />
            </svg>
            {fillPercent > 0 && (
              <span
                className="absolute inset-0 overflow-hidden"
                style={{ width: `${fillPercent}%` }}
              >
                <svg
                  viewBox="0 0 24 24"
                  className={`${sizeClass} text-[#f5b301]`}
                  fill="currentColor"
                >
                  <path d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
                </svg>
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

function AdaptiveVideoPlayer({
  src,
  initialWidth,
  initialHeight,
  compact = false,
  onExpand,
}: {
  src: string;
  initialWidth?: number | null;
  initialHeight?: number | null;
  compact?: boolean;
  onExpand?: () => void;
}) {
  const [dimensions, setDimensions] = useState<{
    width: number;
    height: number;
  } | null>(
    initialWidth && initialHeight
      ? { width: initialWidth, height: initialHeight }
      : null
  );

  const handleLoadedMetadata = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e.currentTarget;
    if (video.videoWidth && video.videoHeight) {
      setDimensions({ width: video.videoWidth, height: video.videoHeight });
    }
  };

  let containerWidthClass = compact ? "w-full" : "w-full max-w-3xl";
  let maxHeightPx = compact ? 260 : 480;

  if (dimensions) {
    const ratio = dimensions.width / dimensions.height;
    if (ratio < 0.85) {
      containerWidthClass = compact ? "w-auto max-w-[220px]" : "w-full max-w-[320px]";
      maxHeightPx = compact ? 340 : 540;
    } else if (ratio <= 1.15) {
      containerWidthClass = compact ? "w-full max-w-[260px]" : "w-full max-w-[420px]";
      maxHeightPx = compact ? 260 : 440;
    } else {
      containerWidthClass = compact ? "w-full" : "w-full max-w-3xl";
      maxHeightPx = compact ? 260 : 480;
    }
  }

  return (
    <div className="mt-4 relative w-full rounded-xl bg-gradient-to-b from-zinc-900 via-zinc-950 to-black p-2.5 sm:p-3.5 border border-zinc-800/90 shadow-inner flex items-center justify-center group/video">
      {onExpand && (
        <button
          type="button"
          onClick={onExpand}
          title="Watch in Theater Mode"
          className="absolute top-3 right-3 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 hover:bg-[#C2410C] text-white/90 hover:text-white text-[10px] font-mono uppercase tracking-wider border border-white/15 backdrop-blur-md transition cursor-pointer"
        >
          <svg
            className="w-3 h-3"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
            />
          </svg>
          <span>Theater</span>
        </button>
      )}

      <div
        className={`${containerWidthClass} mx-auto bg-black rounded-lg overflow-hidden shadow-2xl ring-1 ring-white/10`}
        style={
          dimensions
            ? {
                aspectRatio: `${dimensions.width} / ${dimensions.height}`,
                maxHeight: `${maxHeightPx}px`,
              }
            : { maxHeight: `${maxHeightPx}px` }
        }
      >
        <video
          src={src}
          controls
          playsInline
          preload="metadata"
          onLoadedMetadata={handleLoadedMetadata}
          className="w-full h-full object-contain block"
        />
      </div>
    </div>
  );
}

function formatReviewDate(dateStr?: string | null): string {
  if (!dateStr) return "";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) {
    return dateStr;
  }
  return parsed.toLocaleDateString("en-NZ", {
    month: "short",
    year: "numeric",
  });
}

function getInitials(name?: string | null): string {
  const clean = (name || "Anonymous").trim();
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export default function TestimonialsClient({
  initialTestimonials = [],
}: TestimonialsClientProps) {
  const { site } = useWebsite();
  const [testimonials, setTestimonials] =
    useState<WebsiteTestimonial[]>(initialTestimonials);
  const [loading, setLoading] = useState<boolean>(
    initialTestimonials.length === 0
  );
  const [filterType, setFilterType] = useState<"all" | "video" | "written">(
    "all"
  );
  const [showAll, setShowAll] = useState<boolean>(false);
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [theaterTestimonial, setTheaterTestimonial] =
    useState<WebsiteTestimonial | null>(null);
  const [showReviewModal, setShowReviewModal] = useState<boolean>(false);
  const [bgUploadJob, setBgUploadJob] = useState<{
    fileName: string;
    reviewerName: string;
    progress: number;
    status: "uploading" | "saving" | "completed" | "error";
    errorMsg?: string;
  } | null>(null);

  const handleQueueBackgroundSubmit = async (
    job: QueuedBackgroundReviewSubmit
  ) => {
    setShowReviewModal(false);
    setBgUploadJob({
      fileName: job.fileName,
      reviewerName: job.reviewerName,
      progress: job.initialProgress,
      status: "uploading",
    });

    const unsub = job.subscribeProgress((pct) => {
      setBgUploadJob((prev) =>
        prev ? { ...prev, progress: pct } : prev
      );
    });

    try {
      const videoPath = await job.uploadPromise;
      unsub();
      setBgUploadJob((prev) =>
        prev ? { ...prev, progress: 100, status: "saving" } : prev
      );

      const res = await submitPublicWebsiteTestimonial({
        ...job.payloadWithoutVideo,
        videoUrl: videoPath,
      });

      if (!res.success || !res.testimonial) {
        setBgUploadJob((prev) =>
          prev
            ? {
                ...prev,
                status: "error",
                errorMsg: res.message || "Could not publish review",
              }
            : prev
        );
        return;
      }

      setTestimonials((prev) => [res.testimonial!, ...prev]);
      setBgUploadJob((prev) =>
        prev ? { ...prev, progress: 100, status: "completed" } : prev
      );
      setTimeout(() => {
        setBgUploadJob(null);
      }, 4000);
    } catch {
      unsub();
      setBgUploadJob((prev) =>
        prev
          ? {
              ...prev,
              status: "error",
              errorMsg: "Video upload failed. Please try again.",
            }
          : prev
      );
    }
  };

  useEffect(() => {
    let active = true;
    async function load() {
      const slug = site?.slug || "primey-wheelz";
      const data = await fetchWebsiteTestimonials(slug);
      if (active) {
        if (data.length > 0 || initialTestimonials.length === 0) {
          setTestimonials(data);
        }
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [site?.slug, initialTestimonials.length]);

  useEffect(() => {
    if (!theaterTestimonial) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setTheaterTestimonial(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [theaterTestimonial]);

  const companyName = site?.companyName || "Primey Wheelz";

  const stats = useMemo(() => {
    const total = testimonials.length;
    if (total === 0) {
      return {
        total: 0,
        averageRating: 0,
        recommendPercentage: 0,
        customerService: 0,
        knowledge: 0,
        facilities: 0,
        finance: 0,
        tradeIn: 0,
        videoCount: 0,
        writtenCount: 0,
      };
    }

    const avgRating =
      testimonials.reduce((acc, t) => acc + Number(t.rating || 0), 0) / total;

    const recommendCount = testimonials.filter(
      (t) => t.wouldRecommend !== false
    ).length;
    const recommendPercentage = Math.round((recommendCount / total) * 100);

    const calcCatAvg = (
      getter: (t: WebsiteTestimonial) => number | null | undefined
    ) => {
      const vals = testimonials
        .map(getter)
        .filter((v): v is number => v !== null && v !== undefined && v > 0);
      if (vals.length === 0) return avgRating;
      return vals.reduce((a, b) => a + b, 0) / vals.length;
    };

    const videoCount = testimonials.filter((t) => Boolean(t.videoUrl)).length;
    const writtenCount = testimonials.filter((t) => !t.videoUrl).length;

    return {
      total,
      averageRating: avgRating,
      recommendPercentage,
      customerService: calcCatAvg((t) => t.customerServiceRating),
      knowledge: calcCatAvg((t) => t.knowledgeRating),
      facilities: calcCatAvg((t) => t.facilitiesRating),
      finance: calcCatAvg((t) => t.financeRating),
      tradeIn: calcCatAvg((t) => t.tradeInRating),
      videoCount,
      writtenCount,
    };
  }, [testimonials]);

  const categoryRows = [
    { label: "Customer Service", score: stats.customerService },
    { label: "Knowledge & Expertise", score: stats.knowledge },
    { label: "Dealer Facilities", score: stats.facilities },
    { label: "Finance & Insurance", score: stats.finance },
    { label: "Trade-in Process", score: stats.tradeIn },
  ];

  const filteredTestimonials = useMemo(() => {
    if (filterType === "video") {
      return testimonials.filter((t) => Boolean(t.videoUrl));
    }
    if (filterType === "written") {
      return testimonials.filter((t) => !t.videoUrl);
    }
    return testimonials;
  }, [testimonials, filterType]);

  const visibleTestimonials = showAll
    ? filteredTestimonials
    : filteredTestimonials.slice(0, 9);

  const gridClass =
    visibleTestimonials.length === 1
      ? "grid-cols-1 max-w-3xl mx-auto"
      : visibleTestimonials.length === 2
      ? "grid-cols-1 md:grid-cols-2"
      : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";

  const toggleDetails = (id: number) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="bg-zinc-950 text-white w-full pb-24 font-sans min-h-screen">
      {/* Hero Banner */}
      <section className="relative w-full min-h-[380px] md:min-h-[430px] flex items-center justify-center overflow-hidden pt-28 pb-20">
        <div className="absolute inset-0">
          <img
            src={
              site?.aboutBanner ||
              site?.heroBanner ||
              "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1600&q=80"
            }
            alt="Customer Testimonials"
            className="w-full h-full object-cover opacity-25 scale-105 filter blur-xs"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-zinc-950/85 to-zinc-950" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[240px] bg-[#C2410C]/20 blur-3xl rounded-full pointer-events-none" />
        </div>

        <div className="relative z-10 text-center px-4 max-w-4xl mx-auto">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#C2410C]/15 border border-[#C2410C]/35 text-[#fb923c] text-[11px] font-mono font-bold uppercase tracking-widest mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C2410C] animate-pulse" />
            Verified Customer Stories
          </span>

          <p className="text-3xl sm:text-4xl md:text-5xl font-cursive text-transparent bg-clip-text bg-gradient-to-r from-white via-amber-100 to-[#C2410C] drop-shadow-md">
            &ldquo;Driven by trust, proven by drivers&rdquo;
          </p>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black uppercase tracking-widest font-mono drop-shadow-lg text-white mt-2">
            Testimonials
          </h1>
          <div className="w-16 h-0.5 bg-gradient-to-r from-transparent via-[#C2410C] to-transparent mx-auto mt-4" />
          <p className="text-gray-300 text-sm md:text-base mt-4 max-w-xl mx-auto leading-relaxed">
            Real reviews and video testimonials from {companyName} drivers across New Zealand.
          </p>

          {/* Hero Trust Stat Pills */}
          {stats.total > 0 && (
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/15 backdrop-blur-md text-xs font-mono">
                <span className="text-[#f5b301] text-sm">★</span>
                <span className="font-bold text-white">
                  {stats.averageRating.toFixed(2)} / 5.00
                </span>
                <span className="text-gray-400">Rating</span>
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/15 backdrop-blur-md text-xs font-mono">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="font-bold text-white">
                  {stats.recommendPercentage}%
                </span>
                <span className="text-gray-400">Would Recommend</span>
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/15 backdrop-blur-md text-xs font-mono">
                <span className="font-bold text-white">{stats.total}</span>
                <span className="text-gray-400">
                  Verified {stats.total === 1 ? "Review" : "Reviews"}
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Content Container */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-8 relative z-10 space-y-8">
        {/* Card 1: Dealership Rating Summary Card */}
        <div className="bg-white text-zinc-900 border border-gray-200/90 rounded-2xl shadow-2xl overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#C2410C] via-[#f5b301] to-[#105396]" />

          <div className="p-6 sm:p-8">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-gray-200">
              <div className="flex items-center gap-4 sm:gap-5">
                {/* Dealership Avatar */}
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-zinc-950 border border-zinc-800 text-white flex items-center justify-center flex-shrink-0 overflow-hidden shadow-lg">
                  {site?.logo ? (
                    <img
                      src={site.logo}
                      alt={companyName}
                      className="w-full h-full object-contain p-2.5"
                    />
                  ) : (
                    <svg
                      className="w-9 h-9 text-[#C2410C]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.7}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-4h6v4M9 10h.01M15 10h.01M9 14h.01M15 14h.01"
                      />
                    </svg>
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-xl sm:text-2xl font-extrabold text-zinc-900 tracking-tight">
                      {companyName}
                    </h2>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <svg className="w-3 h-3 fill-current" viewBox="0 0 20 20">
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          clipRule="evenodd"
                        />
                      </svg>
                      Verified Dealer
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 mt-2">
                    <span className="text-2xl sm:text-3xl font-black text-zinc-900 leading-none">
                      {stats.total > 0 ? stats.averageRating.toFixed(2) : "0.00"}
                    </span>
                    <StarRating rating={stats.averageRating} size="lg" />
                    <span className="text-gray-300">|</span>
                    <span className="text-sm font-medium text-gray-600">
                      {stats.total} {stats.total === 1 ? "review" : "reviews"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Attribution + Quick Action */}
              <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2">
                  <span className="text-xs text-gray-500">Powered by</span>
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#105396] text-sm">
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-xs bg-[#f59e0b] text-white text-[10px] leading-none">
                      ★
                    </span>
                    <span>{site?.poweredBy || "VerifiedScore"}</span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowReviewModal(true)}
                  className="px-4 py-2 rounded-xl bg-[#C2410C] hover:bg-[#a33509] text-white text-xs font-bold uppercase tracking-wider transition shadow-sm cursor-pointer"
                >
                  Write a Review ★
                </button>

                <Link
                  href="/contact"
                  className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold uppercase tracking-wider transition"
                >
                  Contact Dealer
                </Link>
              </div>
            </div>

            {/* Recommendation Highlight Strip */}
            <div className="my-6 rounded-xl bg-gradient-to-r from-[#eff6fc] via-[#f4f8fc] to-[#f8fafc] border border-[#dce9f5] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm sm:text-base text-[#105396]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#105396]/10 flex items-center justify-center flex-shrink-0">
                  <svg
                    className="w-4 h-4 text-[#105396]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3H14zM7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3"
                    />
                  </svg>
                </div>
                <p>
                  <strong className="font-extrabold text-zinc-900">
                    {stats.total > 0 ? `${stats.recommendPercentage}%` : "0%"}
                  </strong>{" "}
                  of reviewers would recommend this dealer to friends &amp; family
                </p>
              </div>

              {stats.total > 0 && (
                <div className="w-full sm:w-44 bg-white/90 rounded-full h-2 border border-[#dce9f5] overflow-hidden flex-shrink-0">
                  <div
                    className="h-full bg-gradient-to-r from-[#105396] to-emerald-500 rounded-full transition-all duration-700"
                    style={{ width: `${stats.recommendPercentage}%` }}
                  />
                </div>
              )}
            </div>

            {/* 5 Category Ratings Grid with Visual Progress Bars */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {categoryRows.map((cat) => {
                const pct = stats.total > 0 ? Math.min(100, (cat.score / 5) * 100) : 0;
                return (
                  <div
                    key={cat.label}
                    className="rounded-xl bg-slate-50/80 border border-slate-200/80 px-4 py-3 space-y-2 hover:border-[#1e68a8]/30 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs sm:text-sm font-semibold text-[#1e68a8]">
                        {cat.label}
                      </span>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <StarRating rating={cat.score} size="sm" />
                        <span className="text-xs font-bold text-zinc-800 w-7 text-right">
                          {stats.total > 0 ? cat.score.toFixed(1) : "0.0"}
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#f5b301] to-[#C2410C] rounded-full transition-all duration-700"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Card 2: Comment Highlights & Videos */}
        <div className="bg-white text-zinc-900 border border-gray-200/90 rounded-2xl shadow-2xl overflow-hidden">
          {/* Header Row */}
          <div className="px-6 py-4 bg-slate-50/80 flex flex-wrap items-center justify-between gap-3 border-b border-gray-200">
            <div className="flex items-center gap-2.5">
              <h3 className="text-base sm:text-lg font-extrabold text-zinc-900">
                Comment Highlights
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-zinc-900 text-white">
                {filteredTestimonials.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {stats.videoCount > 0 && stats.writtenCount > 0 && (
                <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5 text-xs shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setFilterType("all")}
                    className={`px-3 py-1 rounded-md transition cursor-pointer ${
                      filterType === "all"
                        ? "bg-zinc-900 text-white font-semibold"
                        : "text-gray-600 hover:text-zinc-900"
                    }`}
                  >
                    All ({stats.total})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterType("video")}
                    className={`px-3 py-1 rounded-md transition cursor-pointer ${
                      filterType === "video"
                        ? "bg-zinc-900 text-white font-semibold"
                        : "text-gray-600 hover:text-zinc-900"
                    }`}
                  >
                    Video ({stats.videoCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterType("written")}
                    className={`px-3 py-1 rounded-md transition cursor-pointer ${
                      filterType === "written"
                        ? "bg-zinc-900 text-white font-semibold"
                        : "text-gray-600 hover:text-zinc-900"
                    }`}
                  >
                    Written ({stats.writtenCount})
                  </button>
                </div>
              )}

              {filteredTestimonials.length > 9 ? (
                <button
                  type="button"
                  onClick={() => setShowAll(!showAll)}
                  className="text-xs sm:text-sm text-[#1e68a8] hover:underline font-semibold transition cursor-pointer"
                >
                  {showAll
                    ? "Show top 9"
                    : `View all (${filteredTestimonials.length})`}
                </button>
              ) : (
                filteredTestimonials.length > 0 && (
                  <span className="text-xs sm:text-sm text-gray-500 font-medium">
                    View all ({filteredTestimonials.length})
                  </span>
                )
              )}
            </div>
          </div>

          {/* Loading Skeleton */}
          {loading && testimonials.length === 0 && (
            <div className="p-8 grid grid-cols-1 md:grid-cols-3 gap-5">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="animate-pulse space-y-3 p-5 border border-gray-200 rounded-xl"
                >
                  <div className="h-4 w-32 bg-gray-200 rounded" />
                  <div className="h-4 w-3/4 bg-gray-200 rounded" />
                  <div className="h-36 w-full bg-gray-100 rounded-lg" />
                  <div className="h-3 w-48 bg-gray-100 rounded" />
                </div>
              ))}
            </div>
          )}

          {/* Empty State */}
          {!loading && filteredTestimonials.length === 0 && (
            <div className="p-12 text-center">
              <p className="text-gray-600 font-medium">
                {filterType === "all"
                  ? "No customer testimonials available yet."
                  : `No ${filterType} testimonials available yet.`}
              </p>
              <p className="text-gray-400 text-sm mt-1">
                {filterType === "all"
                  ? "Be the first to share your experience with our dealership."
                  : "Switch back to All to view all customer reviews."}
              </p>
              {filterType === "all" ? (
                <button
                  type="button"
                  onClick={() => setShowReviewModal(true)}
                  className="inline-block mt-5 px-5 py-2.5 bg-[#C2410C] hover:bg-[#a33509] text-white text-xs font-bold uppercase tracking-wider rounded transition cursor-pointer"
                >
                  Write the First Review ★
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setFilterType("all")}
                  className="inline-block mt-5 px-5 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold uppercase tracking-wider rounded transition cursor-pointer"
                >
                  Show All Reviews
                </button>
              )}
            </div>
          )}

          {/* Testimonials Grid (1 -> 1 col, 2 -> 2 cols, 3+ -> max 3 cols per row) */}
          {visibleTestimonials.length > 0 && (
            <div className="p-5 sm:p-6 bg-slate-50/60">
              <div className={`grid ${gridClass} gap-5 items-stretch`}>
                {visibleTestimonials.map((item) => {
                  const isExpanded = Boolean(expandedIds[item.id]);
                  const formattedDate = formatReviewDate(
                    item.reviewDate || item.createdAt
                  );
                  const reviewerLabel = item.reviewerName?.trim() || "Anonymous";
                  const isCompactCard = visibleTestimonials.length > 1;

                  return (
                    <article
                      key={item.id}
                      className="group flex flex-col justify-between bg-white border border-gray-200 rounded-xl p-5 sm:p-6 shadow-xs hover:shadow-xl hover:-translate-y-0.5 hover:border-[#C2410C]/35 transition-all duration-300"
                    >
                      <div>
                        {/* Top Row: Reviewer Avatar + Stars + Recommend + Vehicle */}
                        <div className="flex flex-wrap items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2.5">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-zinc-900 to-zinc-700 ring-2 ring-[#C2410C]/20 text-white text-xs font-bold flex items-center justify-center flex-shrink-0 shadow-xs">
                              {getInitials(reviewerLabel)}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <StarRating rating={item.rating} size="sm" />
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  item.wouldRecommend !== false
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-gray-100 text-gray-500"
                                }`}
                              >
                                <svg
                                  className="w-3 h-3"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth={2}
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3H14zM7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3"
                                  />
                                </svg>
                                {item.wouldRecommend !== false ? "Yes" : "No"}
                              </span>
                            </div>
                          </div>

                          {item.vehiclePurchased && (
                            <span className="inline-flex items-center gap-1 text-[11px] bg-orange-50 text-[#C2410C] border border-orange-200/80 px-2.5 py-0.5 rounded-full font-semibold">
                              <svg
                                className="w-3 h-3"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={2}
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M5 13l4 4L19 7"
                                />
                              </svg>
                              {item.vehiclePurchased}
                            </span>
                          )}
                        </div>

                        {/* Quote + Comment */}
                        {item.comment && (
                          <div className="mt-4 relative pl-3.5 border-l-2 border-[#C2410C]/40">
                            <p className="text-sm sm:text-[15px] text-zinc-800 leading-relaxed whitespace-pre-line">
                              &ldquo;{item.comment}&rdquo;
                            </p>
                          </div>
                        )}

                        {/* Centered Adaptive Video Cinema Stage */}
                        {item.videoUrl && (
                          <AdaptiveVideoPlayer
                            src={item.videoUrl}
                            initialWidth={item.videoWidth}
                            initialHeight={item.videoHeight}
                            compact={isCompactCard}
                            onExpand={() => setTheaterTestimonial(item)}
                          />
                        )}
                      </div>

                      <div>
                        {/* Bottom Metadata Row + Details Button */}
                        <div className="mt-4 pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2.5">
                          <div className="text-xs text-gray-500 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                            <span>
                              Reviewed by{" "}
                              <strong className="font-semibold text-zinc-800">
                                {reviewerLabel}
                              </strong>
                            </span>
                            {formattedDate && (
                              <>
                                <span>&bull;</span>
                                <span>{formattedDate}</span>
                              </>
                            )}
                            <span>&bull;</span>
                            <span className="text-[#1e68a8] font-medium">
                              Answered by {companyName}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleDetails(item.id)}
                            aria-expanded={isExpanded}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#eff6fc] hover:bg-[#dcebfa] text-[#1e68a8] border border-[#dce9f5] text-xs font-semibold transition cursor-pointer"
                          >
                            <span>Details</span>
                            <svg
                              className={`w-3.5 h-3.5 transition-transform ${
                                isExpanded ? "rotate-180" : ""
                              }`}
                              fill="none"
                              stroke="currentColor"
                              strokeWidth={2}
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M19 9l-7 7-7-7"
                              />
                            </svg>
                          </button>
                        </div>

                        {/* Expandable Details Drawer */}
                        {isExpanded && (
                          <div className="mt-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                            <div className="grid grid-cols-1 gap-2">
                              <div className="flex items-center justify-between gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-100">
                                <span className="text-gray-600 font-medium">
                                  Customer Service
                                </span>
                                <StarRating
                                  rating={item.customerServiceRating ?? item.rating}
                                  size="sm"
                                />
                              </div>
                              <div className="flex items-center justify-between gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-100">
                                <span className="text-gray-600 font-medium">
                                  Knowledge &amp; Expertise
                                </span>
                                <StarRating
                                  rating={item.knowledgeRating ?? item.rating}
                                  size="sm"
                                />
                              </div>
                              <div className="flex items-center justify-between gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-100">
                                <span className="text-gray-600 font-medium">
                                  Dealer Facilities
                                </span>
                                <StarRating
                                  rating={item.facilitiesRating ?? item.rating}
                                  size="sm"
                                />
                              </div>
                              <div className="flex items-center justify-between gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-100">
                                <span className="text-gray-600 font-medium">
                                  Finance &amp; Insurance
                                </span>
                                <StarRating
                                  rating={item.financeRating ?? item.rating}
                                  size="sm"
                                />
                              </div>
                              <div className="flex items-center justify-between gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-100">
                                <span className="text-gray-600 font-medium">
                                  Trade-in Process
                                </span>
                                <StarRating
                                  rating={item.tradeInRating ?? item.rating}
                                  size="sm"
                                />
                              </div>
                            </div>

                            {item.dealerReply && (
                              <div className="pt-2 border-t border-slate-200">
                                <p className="font-semibold text-[#1e68a8] mb-1">
                                  Response from {companyName}:
                                </p>
                                <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                                  {item.dealerReply}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Bottom CTA Card */}
        <div className="relative rounded-2xl bg-gradient-to-r from-zinc-900 via-zinc-900 to-zinc-800 border border-white/10 p-7 sm:p-9 flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl overflow-hidden">
          <div className="absolute -right-16 -top-16 w-56 h-56 bg-[#C2410C]/15 blur-3xl rounded-full pointer-events-none" />
          <div className="relative z-10">
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#fb923c] font-bold">
              Experience {companyName}
            </span>
            <h3 className="text-xl sm:text-2xl font-black uppercase tracking-wider font-mono text-white mt-1">
              Ready to find your next vehicle?
            </h3>
            <p className="text-sm text-gray-400 mt-1.5">
              Browse our handpicked stock or apply online for fast, flexible finance.
            </p>
          </div>
          <div className="relative z-10 flex flex-wrap items-center gap-4 flex-shrink-0">
            <Link
              href="/vehicles"
              className="relative inline-flex items-center justify-center px-8 py-3.5 font-bold text-xs text-white uppercase tracking-wider font-mono transform hover:scale-105 transition duration-300"
            >
              <span className="absolute inset-0 bg-[#C2410C] -skew-x-12 rounded-xs" />
              <span className="relative z-10 flex items-center gap-2">
                Explore Vehicles
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M14 5l7 7m0 0l-7 7m7-7H3"
                  />
                </svg>
              </span>
            </Link>
            <Link
              href="/finance"
              className="px-6 py-3.5 bg-white/5 hover:bg-white/10 text-white border border-white/20 text-xs font-bold uppercase tracking-wider font-mono rounded-lg transition"
            >
              Apply For Finance
            </Link>
          </div>
        </div>
      </section>

      {/* Theater Mode Modal for Video Testimonials */}
      {theaterTestimonial?.videoUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
          onClick={() => setTheaterTestimonial(null)}
        >
          <div
            className="relative w-full max-w-4xl bg-zinc-950 border border-white/15 rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#C2410C] text-white text-xs font-bold flex items-center justify-center">
                  {getInitials(theaterTestimonial.reviewerName)}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">
                    {theaterTestimonial.reviewerName?.trim() || "Anonymous"}
                  </h4>
                  <div className="flex items-center gap-2 mt-0.5">
                    <StarRating rating={theaterTestimonial.rating} size="sm" />
                    {theaterTestimonial.vehiclePurchased && (
                      <span className="text-[11px] text-[#fb923c] font-medium">
                        &bull; {theaterTestimonial.vehiclePurchased}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setTheaterTestimonial(null)}
                aria-label="Close theater mode"
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <div className="bg-black p-4 sm:p-6 flex items-center justify-center">
              <video
                src={theaterTestimonial.videoUrl}
                controls
                autoPlay
                playsInline
                className="max-h-[70vh] w-auto max-w-full rounded-lg object-contain mx-auto"
              />
            </div>

            {theaterTestimonial.comment && (
              <div className="px-6 py-4 border-t border-white/10 bg-zinc-900/70">
                <p className="text-sm text-gray-200 leading-relaxed">
                  &ldquo;{theaterTestimonial.comment}&rdquo;
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Write a Review Modal */}
      {showReviewModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm overflow-y-auto p-4 sm:p-6 flex items-start justify-center"
          onClick={() => setShowReviewModal(false)}
        >
          <div
            className="w-full max-w-3xl my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <TestimonialReviewForm
              companyName={companyName}
              slug={site?.slug || "primey-wheelz"}
              websiteId={site?.id}
              onSuccess={(created) => {
                setTestimonials((prev) => [created, ...prev]);
              }}
              onQueueBackgroundSubmit={handleQueueBackgroundSubmit}
              onCancel={() => setShowReviewModal(false)}
            />
          </div>
        </div>
      )}

      {/* Background Video Upload Floating Toast */}
      {bgUploadJob && (
        <div className="fixed bottom-5 right-5 z-50 w-80 max-w-[92vw] bg-white text-zinc-900 border border-gray-200 rounded-xl shadow-2xl p-4 text-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-bold text-zinc-900 truncate">
                {bgUploadJob.status === "completed"
                  ? "Review Published!"
                  : bgUploadJob.status === "error"
                  ? "Upload Failed"
                  : "Uploading Review Video..."}
              </p>
              <p className="text-[11px] text-gray-500 truncate mt-0.5">
                {bgUploadJob.reviewerName} &bull; {bgUploadJob.fileName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBgUploadJob(null)}
              className="text-gray-400 hover:text-zinc-900 cursor-pointer"
              aria-label="Dismiss"
            >
              ✕
            </button>
          </div>

          {(bgUploadJob.status === "uploading" ||
            bgUploadJob.status === "saving") && (
            <div className="mt-2.5">
              <div className="flex justify-between text-[11px] font-semibold mb-1">
                <span className="text-[#105396]">
                  {bgUploadJob.status === "saving"
                    ? "Publishing review..."
                    : "Uploading in background..."}
                </span>
                <span>{bgUploadJob.progress}%</span>
              </div>
              <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#C2410C] transition-all duration-200"
                  style={{ width: `${bgUploadJob.progress}%` }}
                />
              </div>
            </div>
          )}

          {bgUploadJob.status === "completed" && (
            <p className="text-emerald-700 font-semibold mt-2">
              Your review &amp; video are now live!
            </p>
          )}
          {bgUploadJob.status === "error" && (
            <p className="text-red-600 font-semibold mt-2">
              {bgUploadJob.errorMsg}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
