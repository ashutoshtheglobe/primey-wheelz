"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { subscribeToNewsletter } from "@/services/backendApi";
import { useWebsite } from "@/context/WebsiteContext";
import {
  dismissAlertsPopup,
  getOrCreateVisitorId,
  hasVisitorEmailCaptured,
  isAlertsPopupDismissed,
} from "@/utils/visitor";

export function FooterAlertsSignup() {
  const { site } = useWebsite();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || submitting) return;

    setSubmitting(true);
    setStatus(null);
    const res = await subscribeToNewsletter({
      email,
      source: site?.slug ? `${site.slug}_footer` : "primey-wheelz_footer",
    });
    setSubmitting(false);

    if (res.success) {
      setEmail("");
      setStatus({
        type: "success",
        text: "You're subscribed! Watch your inbox for matching vehicles & price drops.",
      });
    } else {
      setStatus({
        type: "error",
        text: res.message || "Could not subscribe. Please try again.",
      });
    }
  };

  return (
    <div className="w-full p-5 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-3">
      <div>
        <span className="text-[10px] text-[#C2410C] font-mono font-bold uppercase tracking-widest">
          VEHICLE ALERTS
        </span>
        <h4 className="text-sm font-black uppercase tracking-wider font-mono text-white mt-1">
          Get New Stock &amp; Price Drop Alerts
        </h4>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email address"
          className="flex-1 px-3.5 py-2.5 rounded-lg bg-black border border-zinc-800 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#C2410C] transition"
        />
        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2.5 rounded-lg bg-[#C2410C] hover:bg-[#ea580c] disabled:opacity-50 text-white text-xs font-mono font-bold uppercase tracking-wider transition cursor-pointer whitespace-nowrap"
        >
          {submitting ? "Saving..." : "Notify Me"}
        </button>
      </form>

      {status && (
        <p
          className={`text-xs font-mono ${
            status.type === "success" ? "text-emerald-400" : "text-red-400"
          }`}
        >
          {status.text}
        </p>
      )}
    </div>
  );
}

export function VehicleAlertsPopup() {
  const pathname = usePathname();
  const { site } = useWebsite();
  const [visible, setVisible] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    // Ensure every visitor gets a stable visitorId as soon as they browse
    getOrCreateVisitorId();
  }, []);

  useEffect(() => {
    const isVehicleRoute =
      pathname?.startsWith("/vehicles") || pathname?.startsWith("/listing");
    if (!isVehicleRoute) return;
    if (hasVisitorEmailCaptured() || isAlertsPopupDismissed()) return;

    const timer = window.setTimeout(() => {
      if (!hasVisitorEmailCaptured() && !isAlertsPopupDismissed()) {
        setVisible(true);
      }
    }, 15000);

    const handleCaptured = () => setVisible(false);
    window.addEventListener("primeyEmailCaptured", handleCaptured);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("primeyEmailCaptured", handleCaptured);
    };
  }, [pathname]);

  const handleClose = () => {
    dismissAlertsPopup();
    setVisible(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || submitting) return;

    setSubmitting(true);
    setErrorMsg(null);
    const res = await subscribeToNewsletter({
      email,
      name,
      source: site?.slug ? `${site.slug}_popup` : "primey-wheelz_popup",
    });
    setSubmitting(false);

    if (res.success) {
      setSubmitted(true);
      window.setTimeout(() => setVisible(false), 1800);
    } else {
      setErrorMsg(res.message || "Could not subscribe. Please try again.");
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 w-[calc(100%-2.5rem)] max-w-sm bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl p-5 text-white font-sans">
      <button
        type="button"
        onClick={handleClose}
        aria-label="Close vehicle alerts popup"
        className="absolute top-3 right-3 text-gray-400 hover:text-white text-sm px-2 py-1 rounded-lg hover:bg-zinc-900 transition cursor-pointer"
      >
        ✕
      </button>

      {submitted ? (
        <div className="py-3 text-center space-y-2">
          <div className="text-2xl">✅</div>
          <h4 className="text-sm font-black uppercase tracking-wider font-mono text-white">
            Alerts Enabled!
          </h4>
          <p className="text-xs text-gray-400">
            We&apos;ll email you reminders and similar vehicles from {site?.companyName || "Primey Wheelz"}.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <span className="text-[10px] text-[#C2410C] font-mono font-bold uppercase tracking-widest">
              STAY UPDATED
            </span>
            <h4 className="text-base font-black uppercase tracking-wide font-mono text-white mt-0.5 pr-6">
              Save Your Search &amp; Get Similar Vehicles
            </h4>
            <p className="text-xs text-gray-400 mt-1 leading-relaxed">
              Get notified about vehicles you&apos;ve viewed and similar stock from {site?.companyName || "our dealership"}.
            </p>
          </div>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name (optional)"
            className="w-full px-3.5 py-2 rounded-lg bg-black border border-zinc-800 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#C2410C] transition"
          />

          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email address"
            className="w-full px-3.5 py-2 rounded-lg bg-black border border-zinc-800 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#C2410C] transition"
          />

          {errorMsg && (
            <p className="text-xs text-red-400 font-mono">{errorMsg}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-[#C2410C] hover:bg-[#ea580c] disabled:opacity-50 text-white text-xs font-mono font-bold uppercase tracking-wider transition cursor-pointer"
          >
            {submitting ? "Subscribing..." : "Send Me Vehicle Alerts"}
          </button>
        </form>
      )}
    </div>
  );
}
