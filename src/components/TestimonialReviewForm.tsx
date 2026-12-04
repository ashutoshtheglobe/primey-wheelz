"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { WebsiteTestimonial } from "@/types";
import {
  submitPublicWebsiteTestimonial,
  uploadBatchMediaFiles,
} from "@/services/backendApi";

interface TestimonialReviewFormProps {
  companyName: string;
  slug?: string;
  websiteId?: number;
  token?: string;
  initialReviewerName?: string;
  lockedVehicleTitle?: string | null;
  lockedVehicleImage?: string | null;
  onSuccess?: (created: WebsiteTestimonial) => void;
  onCancel?: () => void;
}

const SENTIMENT_LABELS = [
  "Select a rating",
  "1 / 5 — Poor",
  "2 / 5 — Fair",
  "3 / 5 — Good",
  "4 / 5 — Very Good",
  "5 / 5 — Outstanding!",
];

function InteractiveStarInput({
  value,
  onChange,
  size = "md",
  label,
}: {
  value: number;
  onChange: (val: number) => void;
  size?: "sm" | "md" | "lg";
  label?: string;
}) {
  const [hoverValue, setHoverValue] = useState<number | null>(null);
  const activeValue = hoverValue ?? value;
  const starSize =
    size === "lg" ? "w-8 h-8" : size === "sm" ? "w-5 h-5" : "w-6 h-6";

  return (
    <div
      className="inline-flex items-center gap-1"
      onMouseLeave={() => setHoverValue(null)}
      role="radiogroup"
      aria-label={label || "Star rating"}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= activeValue;
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            onMouseEnter={() => setHoverValue(star)}
            aria-label={`${star} star${star > 1 ? "s" : ""}`}
            className="p-0.5 transition-transform hover:scale-110 focus:outline-none cursor-pointer"
          >
            <svg
              viewBox="0 0 24 24"
              className={`${starSize} transition-colors ${
                filled ? "text-[#f5b301]" : "text-gray-300"
              }`}
              fill={filled ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth={1.7}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
              />
            </svg>
          </button>
        );
      })}
    </div>
  );
}

export default function TestimonialReviewForm({
  companyName,
  slug = "primey-wheelz",
  websiteId,
  token,
  initialReviewerName = "",
  lockedVehicleTitle = null,
  lockedVehicleImage = null,
  onSuccess,
  onCancel,
}: TestimonialReviewFormProps) {
  const [reviewerName, setReviewerName] = useState(initialReviewerName);
  const [rating, setRating] = useState<number>(5);
  const [wouldRecommend, setWouldRecommend] = useState<boolean>(true);
  const [vehiclePurchased, setVehiclePurchased] = useState(
    lockedVehicleTitle || ""
  );
  const [comment, setComment] = useState("");

  const [customerServiceRating, setCustomerServiceRating] = useState<number>(5);
  const [knowledgeRating, setKnowledgeRating] = useState<number>(5);
  const [facilitiesRating, setFacilitiesRating] = useState<number>(5);
  const [financeRating, setFinanceRating] = useState<number>(5);
  const [tradeInRating, setTradeInRating] = useState<number>(5);

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoWidth, setVideoWidth] = useState<number | null>(null);
  const [videoHeight, setVideoHeight] = useState<number | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedReview, setSubmittedReview] =
    useState<WebsiteTestimonial | null>(null);

  useEffect(() => {
    return () => {
      if (videoPreviewUrl) {
        URL.revokeObjectURL(videoPreviewUrl);
      }
    };
  }, [videoPreviewUrl]);

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const validExt = /\.(mp4|mov|webm|ogg|ogv|avi|mkv|m4v)$/i;
    if (!file.type.startsWith("video/") && !validExt.test(file.name)) {
      setErrorMsg(
        "Please select a valid video file (MP4, MOV, WEBM, OGG, AVI, MKV)."
      );
      e.target.value = "";
      return;
    }

    if (file.size > 150 * 1024 * 1024) {
      setErrorMsg("Video file size must be 150MB or less.");
      e.target.value = "";
      return;
    }

    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
    }

    setVideoFile(file);
    setVideoWidth(null);
    setVideoHeight(null);
    setVideoPreviewUrl(URL.createObjectURL(file));
  };

  const removeVideo = () => {
    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
    }
    setVideoFile(null);
    setVideoPreviewUrl(null);
    setVideoWidth(null);
    setVideoHeight(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (!comment.trim() && !videoFile) {
      setErrorMsg(
        "Please write a short review or upload a video testimonial."
      );
      return;
    }

    setIsSubmitting(true);

    let uploadedVideoPath: string | null = null;
    if (videoFile) {
      setStatusMsg("Uploading your video testimonial...");
      const uploaded = await uploadBatchMediaFiles(
        [videoFile],
        "external-website",
        (msg) => setStatusMsg(msg)
      );
      if (!uploaded || uploaded.length === 0 || !uploaded[0].filePath) {
        setIsSubmitting(false);
        setStatusMsg(null);
        setErrorMsg("Failed to upload video. Please try again.");
        return;
      }
      uploadedVideoPath = uploaded[0].filePath;
    }

    setStatusMsg("Publishing your review...");
    const result = await submitPublicWebsiteTestimonial({
      token: token || undefined,
      slug: token ? undefined : slug,
      websiteId: token ? undefined : websiteId,
      reviewerName: reviewerName.trim() || "Anonymous",
      rating,
      wouldRecommend,
      comment: comment.trim(),
      vehiclePurchased: lockedVehicleTitle || vehiclePurchased.trim() || undefined,
      customerServiceRating,
      knowledgeRating,
      facilitiesRating,
      financeRating,
      tradeInRating,
      videoUrl: uploadedVideoPath,
      videoWidth,
      videoHeight,
    });

    setIsSubmitting(false);
    setStatusMsg(null);

    if (!result.success || !result.testimonial) {
      setErrorMsg(
        result.message || "Could not submit your review. Please try again."
      );
      return;
    }

    setSubmittedReview(result.testimonial);
    if (onSuccess) {
      onSuccess(result.testimonial);
    }
  };

  if (submittedReview) {
    return (
      <div className="bg-white text-zinc-900 rounded-2xl border border-gray-200 shadow-2xl overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#C2410C] via-[#f5b301] to-emerald-500" />
        <div className="p-8 sm:p-10 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
            <svg
              className="w-8 h-8"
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
          <h3 className="text-2xl font-black text-zinc-900">
            Thank You for Your Review!
          </h3>
          <p className="text-sm text-gray-600 max-w-md mx-auto leading-relaxed">
            Your feedback for <strong>{companyName}</strong> has been published
            and is now live on our testimonials page.
          </p>
          <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
            {onCancel ? (
              <button
                type="button"
                onClick={onCancel}
                className="px-6 py-3 bg-[#C2410C] hover:bg-[#a33509] text-white text-xs font-bold uppercase tracking-wider font-mono rounded-lg transition cursor-pointer"
              >
                View Live Testimonials
              </button>
            ) : (
              <Link
                href="/testimonials"
                className="px-6 py-3 bg-[#C2410C] hover:bg-[#a33509] text-white text-xs font-bold uppercase tracking-wider font-mono rounded-lg transition"
              >
                View All Testimonials
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white text-zinc-900 rounded-2xl border border-gray-200 shadow-2xl overflow-hidden">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#C2410C] via-[#f5b301] to-[#105396]" />

      <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
        {/* Form Header */}
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-orange-50 text-[#C2410C] border border-orange-200 text-[11px] font-bold uppercase tracking-wider">
              Share Your Experience
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-zinc-900 mt-2">
              Rate Your Experience with {companyName}
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Your review helps fellow drivers and supports our dealership team.
            </p>
          </div>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Close review form"
              className="p-2 rounded-full text-gray-400 hover:text-zinc-900 hover:bg-gray-100 transition cursor-pointer"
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
          )}
        </div>

        {/* Linked Sold Listing Banner */}
        {lockedVehicleTitle && (
          <div className="rounded-xl bg-gradient-to-r from-orange-50 via-amber-50/50 to-slate-50 border border-orange-200/80 p-4 flex items-center gap-4">
            {lockedVehicleImage && (
              <img
                src={lockedVehicleImage}
                alt={lockedVehicleTitle}
                className="w-20 h-14 object-cover rounded-lg border border-orange-200 flex-shrink-0"
              />
            )}
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#C2410C]">
                Verified Vehicle Purchase
              </span>
              <p className="text-sm sm:text-base font-bold text-zinc-900">
                {lockedVehicleTitle}
              </p>
            </div>
          </div>
        )}

        {/* Overall Rating + Would Recommend */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-xl bg-slate-50 border border-slate-200/90 p-5 flex flex-col justify-center">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
              Overall Rating
            </label>
            <InteractiveStarInput
              value={rating}
              onChange={setRating}
              size="lg"
              label="Overall Rating"
            />
            <span className="text-xs font-semibold text-[#C2410C] mt-2">
              {SENTIMENT_LABELS[rating] || `${rating} / 5`}
            </span>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/90 p-5 flex flex-col justify-center">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2.5">
              Would you recommend {companyName} to friends &amp; family?
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setWouldRecommend(true)}
                className={`py-2.5 px-3 rounded-lg border text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  wouldRecommend
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                    : "bg-white text-gray-600 border-gray-200 hover:border-emerald-400"
                }`}
              >
                <span>👍</span> Yes
              </button>
              <button
                type="button"
                onClick={() => setWouldRecommend(false)}
                className={`py-2.5 px-3 rounded-lg border text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  !wouldRecommend
                    ? "bg-zinc-900 text-white border-zinc-900 shadow-sm"
                    : "bg-white text-gray-600 border-gray-200 hover:border-gray-400"
                }`}
              >
                <span>👎</span> No
              </button>
            </div>
          </div>
        </div>

        {/* 5 Category Ratings */}
        <div className="rounded-xl bg-slate-50/80 border border-slate-200/90 p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3.5">
            Rate Each Experience Area
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              {
                label: "Customer Service",
                val: customerServiceRating,
                set: setCustomerServiceRating,
              },
              {
                label: "Knowledge & Expertise",
                val: knowledgeRating,
                set: setKnowledgeRating,
              },
              {
                label: "Dealer Facilities",
                val: facilitiesRating,
                set: setFacilitiesRating,
              },
              {
                label: "Finance & Insurance",
                val: financeRating,
                set: setFinanceRating,
              },
              {
                label: "Trade-in Process",
                val: tradeInRating,
                set: setTradeInRating,
              },
            ].map((cat) => (
              <div
                key={cat.label}
                className="bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-2"
              >
                <span className="text-xs font-semibold text-[#1e68a8]">
                  {cat.label}
                </span>
                <InteractiveStarInput
                  value={cat.val}
                  onChange={cat.set}
                  size="sm"
                  label={cat.label}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Reviewer Name & Vehicle */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1.5">
              Your Name
            </label>
            <input
              type="text"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              placeholder="Your name (or leave blank for Anonymous)"
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#C2410C]/40 focus:border-[#C2410C]"
            />
          </div>

          {!lockedVehicleTitle && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1.5">
                Vehicle Purchased (Optional)
              </label>
              <input
                type="text"
                value={vehiclePurchased}
                onChange={(e) => setVehiclePurchased(e.target.value)}
                placeholder="e.g. 2021 Toyota Hilux SR5"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#C2410C]/40 focus:border-[#C2410C]"
              />
            </div>
          )}
        </div>

        {/* Written Review */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1.5">
            Your Review
          </label>
          <textarea
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Tell us about your vehicle buying, finance, or trade-in experience..."
            className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#C2410C]/40 focus:border-[#C2410C]"
          />
        </div>

        {/* Optional Video Testimonial Upload */}
        <div className="rounded-xl border border-dashed border-gray-300 bg-slate-50/70 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-zinc-800">
                Add a Video Testimonial (Optional)
              </p>
              <p className="text-xs text-gray-500 mt-0.5">
                Supports horizontal, vertical, or square videos (MP4, MOV, WEBM up to 150MB).
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-[#C2410C] text-white text-xs font-bold cursor-pointer transition">
                {videoPreviewUrl ? "Replace Video" : "Upload Video"}
                <input
                  type="file"
                  accept="video/mp4,video/quicktime,video/webm,video/ogg,video/x-msvideo,video/x-matroska,video/x-m4v"
                  onChange={handleVideoChange}
                  className="hidden"
                />
              </label>

              {videoPreviewUrl && (
                <button
                  type="button"
                  onClick={removeVideo}
                  className="px-3 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-semibold cursor-pointer transition"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          {videoPreviewUrl && (
            <div className="mt-4 w-full rounded-xl bg-zinc-950 p-3 flex items-center justify-center">
              <video
                src={videoPreviewUrl}
                controls
                playsInline
                preload="metadata"
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  if (v.videoWidth && v.videoHeight) {
                    setVideoWidth(v.videoWidth);
                    setVideoHeight(v.videoHeight);
                  }
                }}
                className="max-h-64 w-auto max-w-full rounded-lg object-contain mx-auto"
              />
            </div>
          )}
        </div>

        {/* Error / Status Messages */}
        {errorMsg && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-xs sm:text-sm text-red-700 font-medium">
            {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div className="rounded-lg bg-blue-50 border border-blue-200 px-4 py-3 text-xs sm:text-sm text-[#105396] font-medium">
            {statusMsg}
          </div>
        )}

        {/* Submit Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-gray-100">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="px-5 py-3 rounded-lg border border-gray-300 text-xs font-bold uppercase tracking-wider text-gray-700 hover:bg-gray-100 transition cursor-pointer"
            >
              Cancel
            </button>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="relative inline-flex items-center justify-center px-8 py-3.5 font-bold text-xs text-white uppercase tracking-wider font-mono transform hover:scale-[1.02] transition duration-200 disabled:opacity-60 cursor-pointer"
          >
            <span className="absolute inset-0 bg-[#C2410C] -skew-x-12 rounded-xs" />
            <span className="relative z-10 flex items-center gap-2">
              {isSubmitting ? "Submitting..." : "Submit Review ★"}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
