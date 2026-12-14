"use client";

import React, { use, useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  fetchListingById,
  getListingImageUrls,
  fetchDealerListings,
  sendMotorEnquiry,
  trackAnalyticsEvent,
} from "@/services/backendApi";
import { DetailedListing, Vehicle, ListingContact, GetListingResult } from "@/types";
import { useWebsite } from "@/context/WebsiteContext";
import { isFavourite, toggleFavourite, getFavourites } from "@/utils/favourites";
import { determineSaleMethod } from "@/utils/saleMethod";

export default function ListingDetailPage({
  params,
  initialListingData = null,
  initialSimilarVehicles = [],
}: {
  params: Promise<{ id: string }>;
  initialListingData?: GetListingResult | null;
  initialSimilarVehicles?: Vehicle[];
}) {
  const { site } = useWebsite();
  const resolvedParams = use(params);
  const listingId = resolvedParams.id;

  const [listing, setListing] = useState<DetailedListing | null>(initialListingData?.listing || null);
  const [userListings, setUserListings] = useState<Vehicle[]>(initialListingData?.userListing || []);
  const [totalUserListings, setTotalUserListings] = useState<number>(initialListingData?.totalUserListing || 0);
  const [loading, setLoading] = useState<boolean>(!initialListingData?.listing);
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [showLightbox, setShowLightbox] = useState<boolean>(false);
  const [showStickyHeader, setShowStickyHeader] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [similarVehicles, setSimilarVehicles] = useState<Vehicle[]>(initialSimilarVehicles);

  // Modals state
  const [activeModal, setActiveModal] = useState<"enquire" | "testdrive" | "question" | "tradein" | null>(null);
  const [modalSubmitted, setModalSubmitted] = useState<boolean>(false);
  const [isSubmittingEnquiry, setIsSubmittingEnquiry] = useState<boolean>(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
    preferredDate: "",
  });

  // Expand description toggle
  const [isDescExpanded, setIsDescExpanded] = useState<boolean>(false);

  // Finance Calculator state
  const [deposit, setDeposit] = useState<number>(200);
  const [loanTermMonths, setLoanTermMonths] = useState<number>(36);
  const [favIds, setFavIds] = useState<string[]>([]);

  const heroRef = useRef<HTMLDivElement>(null);
  const lastTrackedListingIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!listing?.id) return;
    const currentId = String(listing.id);
    if (lastTrackedListingIdRef.current === currentId) return;
    lastTrackedListingIdRef.current = currentId;

    trackAnalyticsEvent({
      eventType: "page_view",
      listingId: listing.id,
      vendorId: listing.user?.id || site?.userId,
      websiteSlug: site?.slug || "primey-wheelz",
      payload: {
        page_type: "listing_detail",
        listing_title: listing.title,
      },
    });
  }, [listing?.id, listing?.title, listing?.user?.id, site?.userId, site?.slug]);

  useEffect(() => {
    if (initialListingData?.listing && String(initialListingData.listing.id) === String(listingId)) {
      setIsSaved(isFavourite(String(initialListingData.listing.id)));
      return;
    }
    async function loadData() {
      setLoading(true);
      const resData = await fetchListingById(listingId);
      if (resData && resData.listing) {
        setListing(resData.listing);
        setUserListings(resData.userListing || []);
        setTotalUserListings(resData.totalUserListing || 0);
        setIsSaved(isFavourite(String(resData.listing.id)));
      }

      // Fetch fallback recommended listings if seller listings are empty
      const recentRes = await fetchDealerListings(site?.userId || undefined, 1, 4);
      setSimilarVehicles(recentRes.listings.filter((v) => String(v.id) !== String(listingId)));

      setLoading(false);
    }
    loadData();
  }, [listingId, initialListingData]);

  useEffect(() => {
    const syncFavs = () => {
      const favs = getFavourites();
      const ids = favs.map((f: Vehicle) => String(f.id));
      setFavIds(ids);
      if (listing) {
        setIsSaved(ids.includes(String(listing.id)));
      }
    };
    syncFavs();
    window.addEventListener("favouritesUpdated", syncFavs);
    return () => window.removeEventListener("favouritesUpdated", syncFavs);
  }, [listing]);

  // Scroll listener for sticky top bar
  useEffect(() => {
    const handleScroll = () => {
      if (heroRef.current) {
        const rect = heroRef.current.getBoundingClientRect();
        setShowStickyHeader(rect.bottom < 80);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Keyboard navigation listener for Lightbox gallery modal
  useEffect(() => {
    if (!showLightbox || !listing) return;
    const galleryImages = getListingImageUrls(listing);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowLightbox(false);
      } else if (e.key === "ArrowLeft") {
        setActiveImageIndex((prev) => (prev > 0 ? prev - 1 : galleryImages.length - 1));
      } else if (e.key === "ArrowRight") {
        setActiveImageIndex((prev) => (prev < galleryImages.length - 1 ? prev + 1 : 0));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showLightbox, listing]);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleToggleOtherFav = (e: React.MouseEvent, item: Vehicle) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavourite(item);
    const nextState = isFavourite(String(item.id));
    if (nextState) {
      trackAnalyticsEvent({
        eventType: "favorite_added",
        listingId: item.id,
        vendorId: site?.userId,
        websiteSlug: site?.slug || "primey-wheelz",
      });
    }
    triggerToast(nextState ? "Saved to your Garage! ❤️" : "Removed from Garage");
  };

  const handleToggleFav = () => {
    if (!listing) return;
    const images = getListingImageUrls(listing);
    const vehicleObj: Vehicle = {
      id: String(listing.id),
      title: listing.title,
      make: getAttr("Make") || listing.title.split(" ")[0] || "Vehicle",
      model: getAttr("Model") || listing.title.split(" ").slice(1).join(" ") || "",
      year: parseInt(getAttr("Year")) || undefined,
      price: listing.salePrice || listing.listPrice || listing.basePrice || 0,
      weeklyEstimate: Math.round(((listing.listPrice || 1500) * 0.1095) / 52),
      location: `${listing.location?.city || ""}, ${listing.location?.state || ""}`,
      images: images,
      description: listing.description || "",
      features: [],
    };
    toggleFavourite(vehicleObj);
    const nextSavedState = isFavourite(String(listing.id));
    setIsSaved(nextSavedState);
    if (nextSavedState) {
      trackAnalyticsEvent({
        eventType: "favorite_added",
        listingId: listing.id,
        vendorId: listing.user?.id || site?.userId,
        websiteSlug: site?.slug || "primey-wheelz",
      });
    }
    triggerToast(nextSavedState ? "Saved to your Garage! ❤️" : "Removed from Garage");
  };

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      if (listing?.id) {
        trackAnalyticsEvent({
          eventType: "share",
          listingId: listing.id,
          vendorId: listing.user?.id || site?.userId,
          websiteSlug: site?.slug || "primey-wheelz",
        });
      }
      triggerToast("Listing link copied to clipboard! 📋");
    }
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listing) return;
    setIsSubmittingEnquiry(true);

    // Collect recipient seller/agent emails
    const toEmails: string[] = [];
    if (listing.contacts && listing.contacts.length > 0) {
      listing.contacts.forEach((c) => {
        if (c.email) toEmails.push(c.email);
      });
    }
    if (toEmails.length === 0 && listing.user?.email) {
      toEmails.push(listing.user.email);
    }
    if (toEmails.length === 0) {
      toEmails.push("ashup8998+321@gmail.com");
    }

    const currentUrl =
      typeof window !== "undefined"
        ? window.location.href
        : `https://primewheels.co.nz/vehicles/${listing.id}`;

    let enquiryMsg = formData.message.trim();
    if (!enquiryMsg) {
      enquiryMsg = `Hi, I am interested in ${listing.title} (Ref #${listing.id}). Please contact me.`;
    }
    if (activeModal === "testdrive" && formData.preferredDate) {
      enquiryMsg += `\n\n[Preferred Test Drive Date: ${formData.preferredDate}]`;
    }

    const result = await sendMotorEnquiry({
      name: formData.name,
      phone: formData.phone,
      email: formData.email,
      message: enquiryMsg,
      listingTitle: listing.title,
      toEmails: toEmails,
      vehicleUrl: currentUrl,
      agents: listing.contacts && listing.contacts.length > 0 ? listing.contacts : undefined,
      listingId: listing.id,
      preferredDate: formData.preferredDate,
      type: activeModal || "enquire",
      websiteSlug: site?.slug || "primey-wheelz",
    });

    setIsSubmittingEnquiry(false);

    if (result.success) {
      setModalSubmitted(true);
      setTimeout(() => {
        setModalSubmitted(false);
        setActiveModal(null);
        setFormData({ name: "", email: "", phone: "", message: "", preferredDate: "" });
        triggerToast(result.message || "Thank you! Your query has been sent to the seller.");
      }, 1500);
    } else {
      triggerToast(result.message || "Failed to submit request to seller.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white pt-32 pb-24 px-4 max-w-7xl mx-auto animate-pulse font-sans">
        <div className="h-8 w-48 bg-zinc-800 rounded mb-6"></div>
        <div className="grid lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 h-96 bg-zinc-900 rounded-2xl border border-zinc-800"></div>
          <div className="h-96 bg-zinc-900 rounded-2xl border border-zinc-800"></div>
        </div>
        <div className="h-64 bg-zinc-900 rounded-2xl border border-zinc-800"></div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="min-h-screen bg-black text-white pt-36 pb-24 px-4 text-center max-w-xl mx-auto font-sans">
        <div className="w-16 h-16 mx-auto mb-4 bg-zinc-900 rounded-full flex items-center justify-center text-zinc-500">
          🔍
        </div>
        <h1 className="text-3xl font-black font-mono uppercase mb-2">Listing Not Found</h1>
        <p className="text-gray-400 text-sm mb-6">
          The requested listing #{listingId} could not be found or has been removed.
        </p>
        <Link
          href="/vehicles"
          className="inline-block px-6 py-3 bg-[#C2410C] text-white font-bold font-mono text-xs uppercase tracking-wider rounded-lg hover:bg-[#a33509] transition"
        >
          Browse All Vehicles
        </Link>
      </div>
    );
  }

  // Extract listing attribute helper (checks both listingAttributeOptions and additionalAttributeInfo)
  const getAttr = (...names: string[]): string => {
    if (listing.listingAttributeOptions) {
      for (const name of names) {
        const found = listing.listingAttributeOptions.find(
          (o) => o.listingAttribute?.name?.toLowerCase() === name.toLowerCase()
        );
        if (found?.value && found.value.trim()) return found.value.trim();
      }
    }
    if (listing.additionalAttributeInfo) {
      for (const name of names) {
        const found = listing.additionalAttributeInfo.find(
          (a) => a.name?.toLowerCase() === name.toLowerCase()
        );
        if (found?.value && found.value.trim()) return found.value.trim();
      }
    }
    return "";
  };

  const images = getListingImageUrls(listing);
  const currentImage = images[activeImageIndex] || images[0];

  const bodyType = getAttr("Body Type", "Body Style") || "Vehicle";

  // Format engine size (handles "Cc Rating" like 2500 -> 2,500cc, "Engine Size", "Engine", "cc")
  const rawEngine = getAttr("Cc Rating", "CC Rating", "cc rating", "Engine Size", "Engine", "cc");
  let engineSize = "N/A";
  if (rawEngine) {
    const trimmed = rawEngine.trim();
    if (/^\d+$/.test(trimmed)) {
      engineSize = `${parseInt(trimmed, 10).toLocaleString("en-NZ")}cc`;
    } else {
      engineSize = trimmed;
    }
  }

  // Format odometer (handles "kms", "Kms", "Kilometres", "Odometer", "Km" like 97000 -> 97,000 km)
  const rawOdometer = getAttr("Kilometres", "Odometer", "Km", "Kms", "kms", "Mileage");
  let odometer = "N/A";
  if (rawOdometer) {
    const num = parseInt(rawOdometer.replace(/[^0-9]/g, ""), 10);
    if (!isNaN(num) && num > 0) {
      odometer = `${num.toLocaleString("en-NZ")} km`;
    } else if (rawOdometer.trim()) {
      odometer = rawOdometer.trim();
    }
  }

  const crashStars = getAttr("Crash Avoidance Stars", "Safety Stars", "Driver Safety Stars") || "N/A";
  const transmission = getAttr("Transmission") || "Automatic";
  const fuelType = getAttr("Fuel Type", "Fuel") || "Petrol";
  const yearStr = getAttr("Year Of Manufacture", "Year") || "";
  const regoNo = getAttr("Registration Number", "Plate", "Plate / Rego", "Rego");
  const wofExpiry = getAttr("Wof Expiry", "WOF Expiry");
  const regoExpiry = getAttr("Registration Expiry", "Rego Expiry");
  const seats = getAttr("No Of Seats", "Seats");
  const displayTitle = yearStr && !listing.title.trim().startsWith(yearStr)
    ? `${yearStr} ${listing.title}`
    : listing.title;

  const price = listing.salePrice || listing.listPrice || listing.basePrice || 0;
  const wasPrice = listing.basePrice && listing.basePrice > price ? listing.basePrice : null;

  // Dealer Business & Finance Details
  const businessDetail = listing.user?.userBusinessDetails?.[0];
  const financeRates = businessDetail?.finance || {
    annualInterestRate: 10.95,
    loanEstablishmentFee: 375,
    securityFee: 10.35,
    monthlyMaintenanceFee: 8.23,
  };

  // Finance calculation logic
  const annualRate = (financeRates.annualInterestRate || 10) / 100;
  const principal = Math.max(0, price - deposit + (financeRates.loanEstablishmentFee || 0));
  const weeklyRate = annualRate / 52;
  const totalWeeks = (loanTermMonths / 12) * 52;
  const estimatedWeekly =
    weeklyRate > 0
      ? Math.round(
          (principal * (weeklyRate * Math.pow(1 + weeklyRate, totalWeeks))) /
            (Math.pow(1 + weeklyRate, totalWeeks) - 1) +
            (financeRates.monthlyMaintenanceFee || 0) / 4
        )
      : Math.round(principal / totalWeeks);
  const totalRepayment = Math.round(estimatedWeekly * totalWeeks);

  // Contacts from getListing query
  const contactsList: ListingContact[] =
    listing.contacts && listing.contacts.length > 0
      ? listing.contacts
      : [
          {
            name: `${listing.user?.firstName || ""} ${listing.user?.lastName || ""}`.trim() || "Ashutosh sharma",
            role: "agent",
            phone: listing.contact || listing.user?.phone || "+647404506321",
            email: listing.user?.email || "ashup8998+321@gmail.com",
            isPrimary: true,
          },
        ];

  const saleMethodDetails = determineSaleMethod(listing);

  const locationStr = [
    listing.location?.address,
    listing.location?.city,
    listing.location?.state,
  ]
    .filter(Boolean)
    .join(", ") || "Allen Bell Drive, Dargaville, Northland";

  return (
    <div className="min-h-screen bg-black text-white font-sans pb-28 pt-24 md:pt-28">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-[#C2410C] text-white px-5 py-3 rounded-xl shadow-2xl font-mono text-xs font-bold uppercase tracking-wider animate-bounce">
          {toastMessage}
        </div>
      )}

      {/* Sticky Top Header Bar (Appears when scrolled past hero) */}
      <div
        className={`fixed top-0 left-0 right-0 z-40 bg-zinc-950/95 border-b border-zinc-800 backdrop-blur-md transition-all duration-300 transform ${
          showStickyHeader ? "translate-y-0 opacity-100 py-3" : "-translate-y-full opacity-0 py-0 pointer-events-none"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 md:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <img
              src={currentImage}
              alt={listing.title}
              className="w-12 h-12 object-cover rounded-lg border border-zinc-800 flex-shrink-0"
            />
            <div className="truncate">
              <h2 className="text-sm font-bold font-mono text-white uppercase truncate">
                {displayTitle}
              </h2>
              <div className="text-xs text-[#C2410C] font-mono font-extrabold">
                {saleMethodDetails.isPBN ? "Price By Negotiation" : `$${price.toLocaleString("en-NZ")}`}
                {wasPrice && !saleMethodDetails.isPBN && (
                  <span className="text-gray-500 line-through text-[10px] ml-2">
                    Was ${wasPrice.toLocaleString("en-NZ")}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleToggleFav}
              className={`p-2 rounded-lg border transition ${
                isSaved
                  ? "bg-red-600 border-red-500 text-white"
                  : "bg-zinc-800 border-zinc-700 text-gray-300 hover:bg-zinc-700 hover:text-white"
              }`}
              title={isSaved ? "Remove from Garage" : "Save to Garage"}
            >
              <svg className={`w-4 h-4 ${isSaved ? "fill-current" : "fill-none stroke-current stroke-2"}`} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5m0 0h4m-4 0V11h4v10" />
              </svg>
            </button>
            <button
              onClick={() => setActiveModal("enquire")}
              className="px-4 py-2 bg-[#C2410C] text-white text-xs font-mono font-bold uppercase rounded-lg hover:bg-[#a33509] transition"
            >
              Enquire
            </button>
            <button
              onClick={() => setActiveModal("testdrive")}
              className="hidden sm:inline-flex px-4 py-2 bg-zinc-800 text-white text-xs font-mono font-bold uppercase rounded-lg border border-zinc-700 hover:bg-zinc-700 transition"
            >
              Book Test Drive
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-6">
        {/* Top Quick Actions & Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <Link
            href="/vehicles"
            className="inline-flex items-center gap-2 text-xs font-mono text-gray-400 hover:text-white uppercase tracking-wider transition"
          >
            <span>&larr;</span> Back to vehicles
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/finance"
              className="inline-flex items-center gap-1.5 bg-white text-black text-xs font-mono font-bold px-4 py-2.5 rounded-lg hover:bg-gray-200 transition shadow"
            >
              <span>$</span> APPLY FOR FINANCE
            </Link>
            <button
              onClick={() => setActiveModal("testdrive")}
              className="inline-flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 text-white text-xs font-mono font-bold px-4 py-2.5 rounded-lg hover:bg-zinc-800 transition"
            >
              <span>🚘</span> BOOK A TEST DRIVE
            </button>
            <Link
              href="/price-my-trade"
              className="inline-flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 text-white text-xs font-mono font-bold px-4 py-2.5 rounded-lg hover:bg-zinc-800 transition"
            >
              <span>⇄</span> PRICE MY TRADE
            </Link>
          </div>
        </div>

        {/* Hero Gallery Section */}
        <div ref={heroRef} className="mb-8 select-none">
          {/* Desktop/Laptop 3-Column Layout & Mobile Container */}
          <div className="grid lg:grid-cols-3 gap-4 mb-2 lg:mb-8">
            {/* Main Hero Photo Container (Spans 2 columns on desktop/laptop) */}
            <div className="lg:col-span-2 relative aspect-[16/10] bg-zinc-900 rounded-2xl overflow-hidden border border-zinc-800 group cursor-pointer">
              <img
                src={currentImage}
                alt={listing.title}
                fetchPriority="high"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                onClick={() => setShowLightbox(true)}
              />

              {/* Badges Overlay (Top Left) */}
              <div className="absolute top-4 left-4 flex flex-wrap gap-2 z-10 pointer-events-none">
                <span className="bg-[#C2410C] text-white text-xs font-mono font-extrabold uppercase px-3 py-1 rounded-full shadow-lg">
                  {listing.status || "Active"}
                </span>
                <span className="bg-zinc-900/90 text-zinc-300 border border-zinc-700 text-xs font-mono font-semibold uppercase px-3 py-1 rounded-full backdrop-blur-md">
                  {saleMethodDetails.label}
                </span>
                {crashStars !== "N/A" && (
                  <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-mono font-bold px-3 py-1 rounded-full backdrop-blur-md">
                    ★ {crashStars} Stars Safety
                  </span>
                )}
              </div>

              {/* Photo Count Pill Badge (Top Right) */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowLightbox(true);
                }}
                className="absolute top-4 right-4 bg-black/75 hover:bg-black text-white text-xs md:text-sm font-sans font-bold px-3.5 py-1.5 rounded-2xl backdrop-blur-md border border-white/20 shadow-2xl transition-all duration-300 transform hover:scale-105 flex items-center gap-2 z-10 cursor-pointer"
              >
                <svg className="w-4 h-4 fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>{images.length}</span>
              </button>
            </div>

            {/* Desktop / Laptop Right Side-Stacked Thumbnails (Visible on lg/big screen) */}
            <div className="hidden lg:grid grid-rows-2 gap-4 h-full">
              {images.slice(1, 3).map((imgUrl, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    setActiveImageIndex(idx + 1);
                    setShowLightbox(true);
                  }}
                  className={`relative aspect-[16/10] lg:aspect-auto h-full bg-zinc-900 rounded-2xl overflow-hidden border transition cursor-pointer group ${
                    activeImageIndex === idx + 1 ? "border-[#C2410C] ring-2 ring-[#C2410C]/50" : "border-zinc-800 hover:border-zinc-700"
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`Thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
              ))}
              {images.length <= 1 && (
                <div className="relative h-full bg-zinc-900/50 rounded-2xl border border-zinc-800/80 flex items-center justify-center text-zinc-600 font-mono text-xs uppercase p-6 text-center">
                  High Quality Vehicle Gallery
                </div>
              )}
            </div>
          </div>

          {/* Mobile Only: 2 Side-by-Side Images Below Main Photo (Hidden on lg/big screen) */}
          {images.length > 1 && (
            <div className="grid grid-cols-2 gap-2 lg:hidden mb-6">
              {images.slice(1, 3).map((imgUrl, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    setActiveImageIndex(idx + 1);
                    setShowLightbox(true);
                  }}
                  className="relative aspect-[16/10] bg-zinc-900 rounded-xl overflow-hidden border border-zinc-800 cursor-pointer group"
                >
                  <img
                    src={imgUrl}
                    alt={`Detail view ${idx + 1}`}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
                </div>
              ))}
            </div>
          )}


        </div>

        {/* Main Content Layout (Left Details + Right Sticky Card) */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* LEFT COLUMN (65%) */}
          <div className="lg:col-span-2 space-y-8">
            {/* Breadcrumb path */}
            <div className="text-xs font-mono text-gray-400 uppercase tracking-wider flex items-center gap-2">
              <Link href="/vehicles" className="hover:text-white transition">Vehicles</Link>
              <span>&rsaquo;</span>
              <span className="text-zinc-300">{bodyType}</span>
              <span>&rsaquo;</span>
              <span className="text-[#C2410C] font-bold">Ref #{listing.id}</span>
            </div>

            {/* Vehicle Main Title & Share/Fav Row */}
            <div>
              <div className="flex items-start justify-between gap-4">
                <h1 className="text-3xl md:text-5xl font-black text-white uppercase tracking-tight font-mono leading-none">
                  {displayTitle}
                </h1>
                
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={handleShare}
                    className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl hover:bg-zinc-800 hover:border-zinc-700 text-gray-300 hover:text-white transition"
                    title="Share listing"
                  >
                    <svg className="w-5 h-5 stroke-current stroke-2 fill-none" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                    </svg>
                  </button>
                  <button
                    onClick={handleToggleFav}
                    className={`p-3 rounded-xl border transition ${
                      isSaved
                        ? "bg-red-600 border-red-500 text-white"
                        : "bg-zinc-900 border-zinc-800 text-gray-300 hover:bg-zinc-800 hover:text-white"
                    }`}
                    title={isSaved ? "Remove from Garage" : "Save to Garage"}
                  >
                    <svg className={`w-5 h-5 ${isSaved ? "fill-current" : "fill-none stroke-current stroke-2"}`} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5m0 0h4m-4 0V11h4v10" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Highlight Specs Summary Line */}
              <p className="mt-3 text-sm md:text-base text-zinc-400 font-sans">
                {[
                  locationStr,
                  bodyType,
                  engineSize !== "N/A" ? engineSize : null,
                  odometer !== "N/A" ? odometer : null,
                ].filter(Boolean).join(" · ")}
              </p>
            </div>

            <hr className="border-zinc-800" />

            {/* DESCRIPTION SECTION */}
            <div>
              <h2 className="text-xl font-black font-mono uppercase tracking-tight text-white mb-4">
                DESCRIPTION
              </h2>
              <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6 text-zinc-300 leading-relaxed text-sm md:text-base">
                <p className={!isDescExpanded && (listing.description?.length || 0) > 300 ? "line-clamp-4" : ""}>
                  {listing.description || listing.shortDescription || "No detailed description provided."}
                </p>
                {(listing.description?.length || 0) > 300 && (
                  <button
                    onClick={() => setIsDescExpanded(!isDescExpanded)}
                    className="mt-3 text-xs font-mono font-bold text-[#C2410C] hover:underline uppercase tracking-wider"
                  >
                    {isDescExpanded ? "Show Less ▲" : "Read More ▼"}
                  </button>
                )}
              </div>
            </div>

            {/* DETAILS SECTION */}
            <div>
              <h2 className="text-xl font-black font-mono uppercase tracking-tight text-white mb-4">
                DETAILS
              </h2>
              <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-8 text-sm">
                  <div className="flex justify-between border-b border-zinc-800/60 pb-3">
                    <span className="text-gray-400 font-sans">Stock No / Listing ID</span>
                    <span className="font-mono font-bold text-white">{listing.id}</span>
                  </div>

                  <div className="flex justify-between border-b border-zinc-800/60 pb-3">
                    <span className="text-gray-400 font-sans">Body Style</span>
                    <span className="font-mono font-bold text-white">{bodyType}</span>
                  </div>

                  <div className="flex justify-between border-b border-zinc-800/60 pb-3">
                    <span className="text-gray-400 font-sans">Engine Size</span>
                    <span className="font-mono font-bold text-white">{engineSize}</span>
                  </div>

                  <div className="flex justify-between border-b border-zinc-800/60 pb-3">
                    <span className="text-gray-400 font-sans">Odometer</span>
                    <span className="font-mono font-bold text-white">{odometer}</span>
                  </div>

                  <div className="flex justify-between border-b border-zinc-800/60 pb-3">
                    <span className="text-gray-400 font-sans">Transmission</span>
                    <span className="font-mono font-bold text-white">{transmission}</span>
                  </div>

                  <div className="flex justify-between border-b border-zinc-800/60 pb-3">
                    <span className="text-gray-400 font-sans">Fuel Type</span>
                    <span className="font-mono font-bold text-white">{fuelType}</span>
                  </div>

                  {seats && (
                    <div className="flex justify-between border-b border-zinc-800/60 pb-3">
                      <span className="text-gray-400 font-sans">Seats</span>
                      <span className="font-mono font-bold text-white">{seats}</span>
                    </div>
                  )}

                  {regoNo && (
                    <div className="flex justify-between border-b border-zinc-800/60 pb-3">
                      <span className="text-gray-400 font-sans">Registration / Plate</span>
                      <span className="font-mono font-bold text-white uppercase">{regoNo}</span>
                    </div>
                  )}

                  {wofExpiry && (
                    <div className="flex justify-between border-b border-zinc-800/60 pb-3">
                      <span className="text-gray-400 font-sans">WOF Expiry</span>
                      <span className="font-mono font-bold text-white">{wofExpiry}</span>
                    </div>
                  )}

                  {regoExpiry && (
                    <div className="flex justify-between border-b border-zinc-800/60 pb-3">
                      <span className="text-gray-400 font-sans">Rego Expiry</span>
                      <span className="font-mono font-bold text-white">{regoExpiry}</span>
                    </div>
                  )}

                  <div className="flex justify-between border-b border-zinc-800/60 pb-3">
                    <span className="text-gray-400 font-sans">Crash Avoidance</span>
                    <span className="font-mono font-bold text-amber-400">
                      {crashStars !== "N/A" ? `${crashStars} Stars` : "N/A"}
                    </span>
                  </div>

                  <div className="flex justify-between border-b border-zinc-800/60 pb-3">
                    <span className="text-gray-400 font-sans">Location</span>
                    <span className="font-mono font-bold text-white">{listing.location?.city || "Dargaville"}</span>
                  </div>

                  <div className="flex justify-between border-b border-zinc-800/60 pb-3">
                    <span className="text-gray-400 font-sans">Sale Method</span>
                    <span className="font-mono font-bold text-white uppercase">{saleMethodDetails.label}</span>
                  </div>

                  <div className="flex justify-between border-b border-zinc-800/60 pb-3">
                    <span className="text-gray-400 font-sans">Listed Date</span>
                    <span className="font-mono font-bold text-white">
                      {listing.createdAt ? new Date(listing.createdAt).toLocaleDateString("en-NZ", { month: "short", day: "numeric", year: "numeric" }) : "N/A"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* FEATURES SECTION */}
            <div>
              <h2 className="text-xl font-black font-mono uppercase tracking-tight text-white mb-4">
                FEATURES & HIGHLIGHTS
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex items-center gap-3">
                  <span className="text-xl">⚡</span>
                  <div>
                    <div className="text-[11px] text-gray-400 uppercase font-mono">Engine</div>
                    <div className="text-sm font-mono font-bold text-white">{engineSize}</div>
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex items-center gap-3">
                  <span className="text-xl">⏱️</span>
                  <div>
                    <div className="text-[11px] text-gray-400 uppercase font-mono">Odometer</div>
                    <div className="text-sm font-mono font-bold text-white">{odometer}</div>
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex items-center gap-3">
                  <span className="text-xl">🚗</span>
                  <div>
                    <div className="text-[11px] text-gray-400 uppercase font-mono">Body</div>
                    <div className="text-sm font-mono font-bold text-white">{bodyType}</div>
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex items-center gap-3">
                  <span className="text-xl">🛡️</span>
                  <div>
                    <div className="text-[11px] text-gray-400 uppercase font-mono">Safety Rating</div>
                    <div className="text-sm font-mono font-bold text-amber-400">
                      {crashStars !== "N/A" ? `${crashStars} Stars` : "N/A"}
                    </div>
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex items-center gap-3">
                  <span className="text-xl">📍</span>
                  <div>
                    <div className="text-[11px] text-gray-400 uppercase font-mono">Location</div>
                    <div className="text-sm font-mono font-bold text-white">{listing.location?.city || "Dargaville"}</div>
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex items-center gap-3">
                  <span className="text-xl">✅</span>
                  <div>
                    <div className="text-[11px] text-gray-400 uppercase font-mono">Condition</div>
                    <div className="text-sm font-mono font-bold text-emerald-400">Clear Title</div>
                  </div>
                </div>
              </div>
            </div>

            {/* RATINGS SECTION */}
            <div>
              <h2 className="text-xl font-black font-mono uppercase tracking-tight text-white mb-4">
                SAFETY & RATINGS
              </h2>
              <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6 grid md:grid-cols-3 gap-6">
                <div>
                  <div className="text-xs font-mono uppercase text-gray-400 mb-2">Safety Rating</div>
                  <div className="flex items-center gap-1 text-amber-400 text-xl font-bold mb-1">
                    {"★".repeat(parseInt(crashStars) || 2)}
                    {"☆".repeat(Math.max(0, 5 - (parseInt(crashStars) || 2)))}
                  </div>
                  <p className="text-xs text-gray-400">Based on Crash Avoidance tests & safety specs</p>
                </div>

                <div className="border-t md:border-t-0 md:border-l border-zinc-800 pt-4 md:pt-0 md:pl-6">
                  <div className="text-xs font-mono uppercase text-gray-400 mb-2">Energy Economy</div>
                  <div className="text-lg font-mono font-bold text-white mb-1">2 Stars out of 6</div>
                  <p className="text-xs text-gray-400">Standard annual fuel economy estimate</p>
                </div>

                <div className="border-t md:border-t-0 md:border-l border-zinc-800 pt-4 md:pt-0 md:pl-6">
                  <div className="text-xs font-mono uppercase text-gray-400 mb-2">Carbon Emissions</div>
                  <div className="text-lg font-mono font-bold text-white mb-1">226 g/km</div>
                  <p className="text-xs text-gray-400">Estimated carbon footprint</p>
                </div>
              </div>
            </div>

            {/* FINANCE OPTIONS SECTION */}
            <div id="finance-calculator-section">
              <h2 className="text-xl font-black font-mono uppercase tracking-tight text-white mb-2">
                FINANCE OPTIONS
              </h2>
              <p className="text-sm text-gray-400 mb-4">
                We offer quick, easy, and competitive vehicle finance tailored to your financial situation.
              </p>

              <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                  <div>
                    <div className="text-xs font-mono text-gray-400 uppercase">Estimated Repayment</div>
                    <div className="text-3xl font-black font-mono text-[#C2410C]">
                      ${estimatedWeekly} <span className="text-sm text-gray-400 font-sans font-normal">/ weekly</span>
                    </div>
                  </div>

                  <div className="bg-zinc-800/80 px-4 py-2 rounded-xl text-right">
                    <div className="text-[11px] text-gray-400 uppercase font-mono">Interest Rate</div>
                    <div className="text-sm font-mono font-bold text-white">{financeRates.annualInterestRate}% p.a.</div>
                  </div>
                </div>

                {/* Calculator Controls */}
                <div className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-zinc-800">
                  <div>
                    <label className="block text-xs font-mono text-gray-300 uppercase mb-2">
                      Cash Deposit: <span className="font-bold text-white">${deposit}</span>
                    </label>
                    <input
                      type="range"
                      min="0"
                      max={Math.min(price, 1000)}
                      step="50"
                      value={deposit}
                      onChange={(e) => setDeposit(Number(e.target.value))}
                      className="w-full accent-[#C2410C] bg-zinc-800 rounded-lg cursor-pointer h-2"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-300 uppercase mb-2">
                      Loan Term: <span className="font-bold text-white">{loanTermMonths} Months</span>
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {[12, 24, 36, 48].map((term) => (
                        <button
                          key={term}
                          onClick={() => setLoanTermMonths(term)}
                          className={`py-1.5 text-xs font-mono font-bold rounded-lg border transition ${
                            loanTermMonths === term
                              ? "bg-[#C2410C] text-white border-[#C2410C]"
                              : "bg-zinc-800 text-gray-300 border-zinc-700 hover:bg-zinc-700"
                          }`}
                        >
                          {term}m
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-zinc-800/60 flex items-center justify-between text-xs text-gray-400 font-mono">
                  <span>Total Loan Repayments: ~${totalRepayment.toLocaleString("en-NZ")}</span>
                  <Link href="/finance" className="text-[#C2410C] font-bold hover:underline">
                    Apply Now &rarr;
                  </Link>
                </div>
              </div>
            </div>

            {/* OTHER LISTINGS BY THIS SELLER (userListing from GraphQL) */}
            {userListings.length > 0 && (
              <div className="mt-12 bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6 md:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
                  <div>
                    <h2 className="text-xl md:text-2xl font-black font-mono uppercase tracking-tight text-white">
                      OTHER LISTINGS FROM THIS SELLER
                    </h2>
                    <p className="text-xs font-mono text-gray-400 mt-1">
                      Explore {totalUserListings} vehicles available from this seller
                    </p>
                  </div>

                  <Link
                    href="/vehicles"
                    className="px-5 py-2.5 bg-[#C2410C] hover:bg-[#a33509] text-white font-mono font-extrabold text-xs uppercase tracking-wider rounded-xl transition shadow-lg flex items-center gap-2"
                  >
                    <span>VIEW ALL LISTINGS ({totalUserListings || userListings.length})</span>
                    <span>&rarr;</span>
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {userListings.map((item) => (
                    <Link
                      key={item.id}
                      href={`/vehicles/${item.id}`}
                      className="bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden hover:border-[#C2410C] transition group flex flex-col"
                    >
                      <div className="relative aspect-[16/10] bg-zinc-900 overflow-hidden">
                        <img
                          src={item.images[0]}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <button
                          onClick={(e) => handleToggleOtherFav(e, item)}
                          className={`absolute top-2 left-2 w-8 h-8 rounded-full backdrop-blur-md flex items-center justify-center shadow-lg transition transform hover:scale-110 z-10 ${
                            favIds.includes(String(item.id)) ? "bg-red-600 text-white" : "bg-white/90 text-zinc-900 hover:bg-white"
                          }`}
                          title={favIds.includes(String(item.id)) ? "Remove from Garage" : "Save to Garage"}
                        >
                          <svg className={`w-3.5 h-3.5 ${favIds.includes(String(item.id)) ? "fill-current" : "fill-none stroke-current stroke-2"}`} viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5m0 0h4m-4 0V11h4v10" />
                          </svg>
                        </button>
                        <span className="absolute top-2 right-2 bg-black/80 text-white font-mono text-[10px] font-bold px-2 py-0.5 rounded border border-zinc-700">
                          Ref #{item.id}
                        </span>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                        <div>
                          <h3 className="font-mono font-bold text-sm text-white group-hover:text-[#C2410C] transition-colors line-clamp-1 mb-1">
                            {item.title}
                          </h3>
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className="text-[#C2410C] font-bold">
                              {item.formattedSaleMethod || determineSaleMethod(item).label}
                            </span>
                            {item.location && (
                              <span className="text-gray-500 text-[11px] truncate max-w-[110px]">
                                {item.location}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-zinc-900">
                          <span className="font-mono font-black text-sm text-white">
                            {item.price > 0 ? `$${item.price.toLocaleString("en-NZ")}` : "Price By Negotiation"}
                          </span>
                          <span className="text-[10px] font-mono text-gray-400 group-hover:text-[#C2410C] uppercase font-bold">
                            View Detail &rsaquo;
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN (35% STICKY SIDEBAR) */}
          <div className="space-y-6">
            {/* Sticky Pricing & CTA Card */}
            <div className="sticky top-28 bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-2xl space-y-6">
              {/* Purchase Price / Repayments Header */}
              <div>
                <div className="text-xs font-mono text-gray-400 uppercase tracking-wider mb-1">
                  {saleMethodDetails.code === "auction"
                    ? "Auction"
                    : saleMethodDetails.isPBN
                    ? "Sale Method"
                    : "Vehicle Price"}
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl md:text-4xl font-black font-mono text-white">
                    {saleMethodDetails.isPBN
                      ? "Price By Negotiation"
                      : saleMethodDetails.code === "enquiries_over"
                      ? saleMethodDetails.label
                      : `$${price.toLocaleString("en-NZ")}`}
                  </span>
                  {wasPrice && !saleMethodDetails.isPBN && (
                    <span className="text-sm font-mono text-gray-500 line-through">
                      ${wasPrice.toLocaleString("en-NZ")}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-1 text-xs text-emerald-400 font-mono">
                  <span>✓ On road costs: Included</span>
                </div>
              </div>

              {/* Primary Action Buttons */}
              <div className="space-y-3">
                <button
                  onClick={() => setActiveModal("enquire")}
                  className="w-full py-4 bg-[#C2410C] text-white font-mono font-extrabold text-sm uppercase tracking-wider rounded-xl hover:bg-[#a33509] transition shadow-lg transform hover:-translate-y-0.5"
                >
                  ENQUIRE
                </button>

                <button
                  onClick={() => {
                    const el = document.getElementById("finance-calculator-section");
                    if (el) el.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="w-full py-3.5 bg-zinc-800 border border-zinc-700 text-white font-mono font-bold text-xs uppercase tracking-wider rounded-xl hover:bg-zinc-700 transition"
                >
                  FINANCE CALCULATOR
                </button>
              </div>

              <hr className="border-zinc-800" />

              {/* Quick Action Button Stack (Matching reference UI: media_1790656353445.png) */}
              <div className="space-y-3">
                {/* ASK A QUESTION button */}
                <button
                  onClick={() => setActiveModal("question")}
                  className="w-full py-3.5 px-5 bg-black border border-zinc-800 rounded-xl text-white font-mono font-extrabold text-xs uppercase tracking-wider hover:border-zinc-600 transition flex items-center justify-between group shadow-md"
                >
                  <span>ASK A QUESTION</span>
                  <span className="font-mono text-gray-300 text-sm group-hover:translate-x-1 transition-transform">
                    &rsaquo;
                  </span>
                </button>

                {/* BOOK A TEST DRIVE button */}
                <button
                  onClick={() => setActiveModal("testdrive")}
                  className="w-full py-3.5 px-5 bg-black border border-zinc-800 rounded-xl text-white font-mono font-extrabold text-xs uppercase tracking-wider hover:border-zinc-600 transition flex items-center justify-between group shadow-md"
                >
                  <span>BOOK A TEST DRIVE</span>
                  <span className="font-mono text-gray-300 text-sm group-hover:translate-x-1 transition-transform">
                    &rsaquo;
                  </span>
                </button>

                {/* TRADE IN ESTIMATE button */}
                <Link
                  href="/price-my-trade"
                  className="w-full py-3.5 px-5 bg-black border border-zinc-800 rounded-xl text-white font-mono font-extrabold text-xs uppercase tracking-wider hover:border-zinc-600 transition flex items-center justify-between group shadow-md block"
                >
                  <span>TRADE IN ESTIMATE</span>
                  <span className="font-mono text-gray-300 text-sm group-hover:translate-x-1 transition-transform">
                    &rsaquo;
                  </span>
                </Link>

                {/* APPLY FOR FINANCE button */}
                <Link
                  href="/finance"
                  className="w-full py-3.5 px-5 bg-black border border-zinc-800 rounded-xl text-white font-mono font-extrabold text-xs uppercase tracking-wider hover:border-zinc-600 transition flex items-center justify-between group shadow-md block"
                >
                  <span>APPLY FOR FINANCE</span>
                  <span className="font-mono text-gray-300 text-sm group-hover:translate-x-1 transition-transform">
                    &rsaquo;
                  </span>
                </Link>
              </div>

              <hr className="border-zinc-800" />

              {/* Seller / Agent Contacts Info Box */}
              <div className="space-y-4">
                <div className="text-xs font-mono uppercase text-gray-400 tracking-wider">
                  Contact Seller / Agent
                </div>

                <div className="space-y-3">
                  {contactsList.map((c, idx) => (
                    <div key={idx} className="bg-zinc-950 rounded-xl p-4 border border-zinc-800 space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="font-mono font-black text-white text-sm">
                          {c.name || "Ashutosh sharma"}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {c.role && (
                            <span className="px-2 py-0.5 bg-[#C2410C]/20 text-[#C2410C] border border-[#C2410C]/40 rounded text-[10px] font-mono font-extrabold uppercase">
                              {c.role}
                            </span>
                          )}
                          {c.isPrimary && (
                            <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 rounded text-[10px] font-mono font-extrabold uppercase">
                              Primary
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-xs text-gray-400 space-y-1 font-mono">
                        {c.phone && (
                          <div>
                            <span className="text-gray-500">Ph: </span>
                            <a
                              href={`tel:${c.phone}`}
                              onClick={() => {
                                trackAnalyticsEvent({
                                  eventType: "agent_call_click",
                                  listingId: listing.id,
                                  vendorId: listing.user?.id || site?.userId,
                                  websiteSlug: site?.slug || "primey-wheelz",
                                });
                              }}
                              className="text-white hover:text-[#C2410C] transition font-bold"
                            >
                              {c.phone}
                            </a>
                          </div>
                        )}
                        {c.email && (
                          <div>
                            <span className="text-gray-500">Email: </span>
                            <a href={`mailto:${c.email}`} className="text-white hover:text-[#C2410C] transition font-bold truncate block">
                              {c.email}
                            </a>
                          </div>
                        )}
                        {c.preferredContactMethod && (
                          <div className="text-[10px] text-gray-500 uppercase pt-0.5">
                            Preferred Method: <span className="text-zinc-300 font-bold">{c.preferredContactMethod}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}

                  <div className="bg-zinc-950 rounded-xl p-3 border border-zinc-800 flex items-center justify-between text-xs">
                    <span className="text-gray-400 font-mono text-[11px]">Location</span>
                    <span className="font-mono font-bold text-white text-right">{locationStr.split(",")[0]}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Recently Viewed / Similar Listings */}
            {similarVehicles.length > 0 && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
                <h3 className="text-sm font-mono font-black uppercase text-white mb-4">
                  RECOMMENDED VEHICLES
                </h3>

                <div className="space-y-4">
                  {similarVehicles.map((v) => (
                    <Link
                      key={v.id}
                      href={`/vehicles/${v.id}`}
                      className="flex items-center gap-3 p-2 rounded-xl hover:bg-zinc-800/80 transition group"
                    >
                      <img
                        src={v.images[0]}
                        alt={v.title}
                        className="w-16 h-12 object-cover rounded-lg border border-zinc-800 flex-shrink-0"
                      />
                      <div className="truncate flex-1">
                        <div className="text-xs font-mono font-bold text-white truncate group-hover:text-[#C2410C]">
                          {v.title}
                        </div>
                        <div className="text-[11px] font-mono text-gray-400">
                          ${v.price.toLocaleString("en-NZ")}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* LIGHTBOX GALLERY MODAL (Matching Image 2: Dark full-screen, top bar with 1/18 counter, fullscreen/download/close icons, side arrows, bottom thumbnail strip) */}
      {showLightbox && (
        <div className="fixed inset-0 bg-black z-50 flex flex-col justify-between select-none animate-fadeIn">
          {/* Top Bar Controls */}
          <div className="flex items-center justify-between px-6 py-4 bg-black/80 backdrop-blur-md z-50 border-b border-white/10">
            {/* Left side counter (e.g. 1 / 18) */}
            <div className="text-white text-sm font-sans font-medium tracking-wide">
              {activeImageIndex + 1} / {images.length}
            </div>

            {/* Right side icon action buttons */}
            <div className="flex items-center gap-4 text-gray-300">
              {/* Fullscreen toggle icon */}
              <button
                onClick={() => {
                  if (!document.fullscreenElement) {
                    document.documentElement.requestFullscreen().catch(() => {});
                  } else {
                    document.exitFullscreen().catch(() => {});
                  }
                }}
                className="p-2 hover:text-white transition rounded-lg hover:bg-white/10"
                title="Toggle Fullscreen"
              >
                <svg className="w-5 h-5 stroke-current stroke-2 fill-none" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-5h-4m4 0v4m0-4l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                </svg>
              </button>

              {/* Download image button */}
              <a
                href={currentImage}
                download={`vehicle-${listing.id}-photo-${activeImageIndex + 1}.jpg`}
                target="_blank"
                rel="noreferrer"
                className="p-2 hover:text-white transition rounded-lg hover:bg-white/10"
                title="Download Image"
              >
                <svg className="w-5 h-5 stroke-current stroke-2 fill-none" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
              </a>

              {/* Close button (X) */}
              <button
                onClick={() => setShowLightbox(false)}
                className="p-2 hover:text-white transition rounded-lg hover:bg-white/10 text-xl font-bold leading-none"
                title="Close"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Center Image View with Side Nav Arrows */}
          <div className="relative flex-1 flex items-center justify-center p-4 min-h-0 overflow-hidden">
            {/* Left Arrow Button */}
            <button
              onClick={() =>
                setActiveImageIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1))
              }
              className="absolute left-4 z-20 p-3.5 rounded-md bg-white/20 hover:bg-white/40 backdrop-blur-md text-white transition transform hover:scale-110 shadow-2xl"
              title="Previous Photo"
            >
              <svg className="w-6 h-6 stroke-current stroke-2 fill-none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            {/* Active Image */}
            <img
              src={currentImage}
              alt={`Vehicle photo ${activeImageIndex + 1}`}
              className="max-h-full max-w-full object-contain transition-all duration-300 shadow-2xl rounded"
            />

            {/* Right Arrow Button */}
            <button
              onClick={() =>
                setActiveImageIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0))
              }
              className="absolute right-4 z-20 p-3.5 rounded-md bg-white/20 hover:bg-white/40 backdrop-blur-md text-white transition transform hover:scale-110 shadow-2xl"
              title="Next Photo"
            >
              <svg className="w-6 h-6 stroke-current stroke-2 fill-none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          {/* Bottom Thumbnail Selector Strip (Matching Image 2 bottom row) */}
          <div className="bg-black/90 px-4 py-3 border-t border-white/10 overflow-x-auto flex items-center justify-center gap-2 scrollbar-none z-50">
            <div className="flex items-center gap-2 mx-auto max-w-full">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImageIndex(idx)}
                  className={`flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded border-2 overflow-hidden transition-all duration-200 ${
                    activeImageIndex === idx
                      ? "border-white opacity-100 scale-105 ring-2 ring-white/50"
                      : "border-transparent opacity-50 hover:opacity-80"
                  }`}
                >
                  <img src={img} alt={`Thumb ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* INTERACTIVE ACTION MODALS (Enquire / Test Drive / Ask Question) */}
      {activeModal && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn font-sans">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-md w-full p-6 relative">
            <button
              onClick={() => setActiveModal(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white text-2xl font-mono"
            >
              &times;
            </button>

            <h3 className="text-xl font-black font-mono uppercase text-white mb-1">
              {activeModal === "enquire" && "Enquire About Vehicle"}
              {activeModal === "testdrive" && "Book a Test Drive"}
              {activeModal === "question" && "Ask a Question"}
            </h3>
            <p className="text-xs text-gray-400 font-mono mb-4">
              Ref #{listing.id} - {listing.title} (${price.toLocaleString("en-NZ")})
            </p>

            {modalSubmitted ? (
              <div className="py-8 text-center text-emerald-400 font-mono text-sm space-y-2">
                <div className="text-3xl">✓</div>
                <div className="font-bold">Query Submitted to Seller!</div>
                <div className="text-xs text-gray-400">The seller will get back to you shortly.</div>
              </div>
            ) : (
              <form onSubmit={handleModalSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono uppercase text-gray-300 mb-1">Your Name</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#C2410C]"
                    placeholder="John Doe"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-mono uppercase text-gray-300 mb-1">Email</label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#C2410C]"
                      placeholder="john@example.com"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono uppercase text-gray-300 mb-1">Phone</label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#C2410C]"
                      placeholder="021 123 4567"
                    />
                  </div>
                </div>

                {activeModal === "testdrive" && (
                  <div>
                    <label className="block text-xs font-mono uppercase text-gray-300 mb-1">Preferred Date</label>
                    <input
                      type="date"
                      required
                      value={formData.preferredDate}
                      onChange={(e) => setFormData({ ...formData, preferredDate: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#C2410C]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-mono uppercase text-gray-300 mb-1">Message</label>
                  <textarea
                    rows={3}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#C2410C]"
                    placeholder="Hi, I'm interested in this vehicle..."
                  ></textarea>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingEnquiry}
                  className="w-full py-3 bg-[#C2410C] text-white font-mono font-bold text-xs uppercase tracking-wider rounded-lg hover:bg-[#a33509] transition disabled:opacity-50"
                >
                  {isSubmittingEnquiry ? "Sending Query..." : "Submit Request"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
