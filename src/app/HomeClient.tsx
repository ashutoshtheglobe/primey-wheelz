"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { Vehicle, WebsiteTestimonial } from "@/types";
import { fetchDealerListings, fetchWebsiteTestimonials } from "@/services/backendApi";
import { useWebsite } from "@/context/WebsiteContext";
import { toggleFavourite, getFavourites } from "@/utils/favourites";
import { determineSaleMethod } from "@/utils/saleMethod";

interface HomeClientProps {
  initialFeaturedVehicles?: Vehicle[];
  initialTotalVehicles?: number;
  initialTestimonials?: WebsiteTestimonial[];
}

function HomeStarRating({ rating }: { rating: number }) {
  const clamped = Math.max(0, Math.min(5, Number(rating || 0)));
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${clamped.toFixed(1)} out of 5 stars`}>
      {[0, 1, 2, 3, 4].map((idx) => {
        const fillPercent = Math.max(0, Math.min(1, clamped - idx)) * 100;
        return (
          <span key={idx} className="relative inline-block w-4 h-4">
            <svg viewBox="0 0 24 24" className="w-full h-full text-[#f5b301]" fill="none" stroke="currentColor" strokeWidth={1.8}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
              />
            </svg>
            {fillPercent > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fillPercent}%` }}>
                <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#f5b301]" fill="currentColor">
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

function HomeAdaptiveVideo({
  src,
  initialWidth,
  initialHeight,
  onExpand,
}: {
  src: string;
  initialWidth?: number | null;
  initialHeight?: number | null;
  onExpand?: () => void;
}) {
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(
    initialWidth && initialHeight ? { width: initialWidth, height: initialHeight } : null
  );

  let widthClass = "w-full";
  let maxHeightPx = 230;
  if (dimensions) {
    const ratio = dimensions.width / dimensions.height;
    if (ratio < 0.85) {
      widthClass = "w-auto max-w-[200px]";
      maxHeightPx = 300;
    } else if (ratio <= 1.15) {
      widthClass = "w-full max-w-[240px]";
      maxHeightPx = 240;
    }
  }

  return (
    <div className="mt-4 relative w-full rounded-xl bg-black/90 border border-white/10 p-2.5 flex items-center justify-center">
      {onExpand && (
        <button
          type="button"
          onClick={onExpand}
          title="Watch in Theater Mode"
          className="absolute top-2.5 right-2.5 z-10 px-2 py-0.5 rounded-full bg-black/75 hover:bg-[#C2410C] text-white/90 text-[10px] font-mono uppercase tracking-wider border border-white/15 backdrop-blur-md transition cursor-pointer"
        >
          Theater
        </button>
      )}
      <div
        className={`${widthClass} mx-auto rounded-lg overflow-hidden bg-black`}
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
          onLoadedMetadata={(e) => {
            const v = e.currentTarget;
            if (v.videoWidth && v.videoHeight) {
              setDimensions({ width: v.videoWidth, height: v.videoHeight });
            }
          }}
          className="w-full h-full object-contain block"
        />
      </div>
    </div>
  );
}

export default function Home({
  initialFeaturedVehicles = [],
  initialTotalVehicles = 0,
  initialTestimonials = [],
}: HomeClientProps) {
  const { site } = useWebsite();
  const [featuredVehicles, setFeaturedVehicles] = useState<Vehicle[]>(initialFeaturedVehicles);
  const [totalVehicles, setTotalVehicles] = useState<number>(initialTotalVehicles);
  const [loadingListings, setLoadingListings] = useState<boolean>(initialFeaturedVehicles.length === 0);
  const [favIds, setFavIds] = useState<string[]>([]);
  const [testimonials, setTestimonials] = useState<WebsiteTestimonial[]>(initialTestimonials);
  const [theaterItem, setTheaterItem] = useState<WebsiteTestimonial | null>(null);

  useEffect(() => {
    const syncFavs = () => {
      setFavIds(getFavourites().map((f) => String(f.id)));
    };
    syncFavs();
    window.addEventListener("favouritesUpdated", syncFavs);
    return () => window.removeEventListener("favouritesUpdated", syncFavs);
  }, []);

  // Scroll reveal observer state for Latest Vehicles
  const [sectionVisible, setSectionVisible] = useState(false);
  const latestSectionRef = useRef<HTMLDivElement>(null);

  // Scroll reveal observer state for Finance Services
  const [financeVisible, setFinanceVisible] = useState(false);
  const financeSectionRef = useRef<HTMLDivElement>(null);

  // Scroll reveal observer state for Body Style Categories ("How car buying should be")
  const [categoriesVisible, setCategoriesVisible] = useState(false);
  const categoriesSectionRef = useRef<HTMLDivElement>(null);

  // Scroll reveal observer state for Testimonials Showcase
  const [testimonialsVisible, setTestimonialsVisible] = useState(false);
  const testimonialsSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetchWebsiteTestimonials(site?.slug || "primey-wheelz").then((items) => {
      if (active && items.length > 0) {
        setTestimonials(items);
      }
    });
    return () => {
      active = false;
    };
  }, [site?.slug]);

  useEffect(() => {
    if (!theaterItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTheaterItem(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [theaterItem]);

  const testimonialStats = useMemo(() => {
    const total = testimonials.length;
    if (total === 0) return { total: 0, avg: "0.00", recommendPct: 0 };
    const avg = (
      testimonials.reduce((acc, t) => acc + Number(t.rating || 0), 0) / total
    ).toFixed(2);
    const rec = testimonials.filter((t) => t.wouldRecommend !== false).length;
    return {
      total,
      avg,
      recommendPct: Math.round((rec / total) * 100),
    };
  }, [testimonials]);

  useEffect(() => {
    if (initialFeaturedVehicles.length > 0 && (!site?.featuredListings || site.featuredListings.length === 0)) {
      return;
    }
    async function loadBackendData() {
      if (site?.featuredListings && site.featuredListings.length > 0) {
        setFeaturedVehicles(site.featuredListings.slice(0, 3));
        setLoadingListings(false);
      } else if (featuredVehicles.length === 0) {
        setLoadingListings(true);
        const listingsData = await fetchDealerListings(site?.userId || undefined, 1, 3);
        setFeaturedVehicles(listingsData.listings);
        setTotalVehicles(listingsData.total);
        setLoadingListings(false);
      }
    }
    loadBackendData();
  }, [site, initialFeaturedVehicles]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setCategoriesVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    if (categoriesSectionRef.current) {
      observer.observe(categoriesSectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (loadingListings) return;

    let timer: NodeJS.Timeout;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          timer = setTimeout(() => {
            setSectionVisible(true);
          }, 50);
        }
      },
      { threshold: 0.1 }
    );

    if (latestSectionRef.current) {
      observer.observe(latestSectionRef.current);
    }

    return () => {
      observer.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [loadingListings]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setFinanceVisible(true);
        }
      },
      { threshold: 0.15 }
    );

    if (financeSectionRef.current) {
      observer.observe(financeSectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTestimonialsVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    if (testimonialsSectionRef.current) {
      observer.observe(testimonialsSectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div className="bg-black text-white font-sans">
      {/* HERO SECTION */}
      <section className="relative min-h-[85vh] flex items-center justify-center bg-zinc-950 overflow-hidden">
        {/* Background Video/Image Overlay */}
        <div className="absolute inset-0">
          {site?.heroVideo ? (
            <video
              src={site.heroVideo}
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover opacity-50"
            />
          ) : (
            <div
              className="w-full h-full bg-cover bg-center opacity-30"
              style={{
                backgroundImage: site?.heroBanner
                  ? `linear-gradient(to bottom, rgba(0,0,0,0.8), rgba(0,0,0,0.9)), url('${site.heroBanner}')`
                  : "linear-gradient(to bottom, rgba(0,0,0,0.8), rgba(0,0,0,0.9)), url('https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1600&q=80')",
              }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black" />
        </div>

        <div className="relative z-10 text-center max-w-4xl mx-auto px-6 py-20">
          <span className="text-[#C2410C] font-mono text-xs md:text-sm uppercase tracking-widest font-extrabold bg-[#C2410C]/10 px-4 py-2 rounded-full border border-[#C2410C]/30 inline-block mb-6">
            Welcome to Auckland&apos;s Premium Dealership
          </span>

          <h1 className="text-4xl md:text-7xl font-black text-white uppercase tracking-tight font-mono drop-shadow-2xl leading-tight">
            Welcome to <span className="text-[#C2410C]">{site?.companyName || "Primey Wheelz"} NZ</span>
          </h1>

          <p className="mt-6 text-xl md:text-2xl text-gray-300 font-light max-w-2xl mx-auto leading-relaxed">
            High quality handpicked vehicles with low interest finance & instant trade-in appraisals.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-5">
            <Link
              href="/vehicles"
              className="relative inline-flex items-center justify-center px-10 py-4 font-bold text-white uppercase tracking-wider transform hover:scale-105 transition duration-300"
            >
              <span className="absolute inset-0 bg-[#C2410C] -skew-x-12" />
              <span className="relative z-10 block skew-x-12 flex items-center gap-2">
                Explore Vehicles
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </span>
            </Link>

            <Link
              href="/finance"
              className="relative inline-flex items-center justify-center px-10 py-4 font-bold text-white uppercase tracking-wider border border-white/20 hover:border-white rounded bg-white/5 backdrop-blur-md transition duration-300"
            >
              Apply For Finance
            </Link>
          </div>
        </div>
      </section>

      {/* "HOW CAR BUYING SHOULD BE" - BODY STYLE CATEGORIES SECTION */}
      <section ref={categoriesSectionRef} className="py-24 bg-black border-t border-white/10 overflow-hidden relative">
        {/* Ambient Light Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-40 bg-[#C2410C]/15 blur-3xl rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div
            className={`text-center mb-16 transition-all duration-700 ease-out transform ${
              categoriesVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 -translate-y-6 pointer-events-none"
            }`}
          >
            <span className="text-[#C2410C] font-mono text-xs uppercase tracking-widest font-extrabold bg-[#C2410C]/10 px-4 py-1.5 rounded-full border border-[#C2410C]/30 inline-block mb-4 shadow-sm">
              ✨ The Primey Experience
            </span>
            <h2 className="text-5xl md:text-7xl lg:text-8xl font-cursive font-normal text-transparent bg-clip-text bg-gradient-to-r from-white via-amber-100 to-[#C2410C] tracking-wide drop-shadow-2xl py-1">
              &ldquo;How car buying should be&rdquo;
            </h2>
            <p className="mt-3 text-gray-300 font-sans text-sm md:text-base font-light italic max-w-xl mx-auto leading-relaxed">
              Transparent pricing, handpicked vehicles & effortless finance — tailored around you.
            </p>
            <div className="w-20 h-0.5 bg-gradient-to-r from-transparent via-[#C2410C] to-transparent mx-auto mt-5" />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {[
              {
                title: "SUV",
                image: "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=800&q=80",
                href: "/vehicles?bodyStyle=SUV",
                span: "col-span-1",
              },
              {
                title: "Station Wagon",
                image: "https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?auto=format&fit=crop&w=800&q=80",
                href: "/vehicles?bodyStyle=Station%20Wagon",
                span: "col-span-1",
              },
              {
                title: "Sedan",
                image: "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=800&q=80",
                href: "/vehicles?bodyStyle=Sedan",
                span: "col-span-1",
              },
              {
                title: "Hatchback",
                image: "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=800&q=80",
                href: "/vehicles?bodyStyle=Hatchback",
                span: "col-span-1",
              },
              {
                title: "View all",
                image: "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1000&q=80",
                href: "/vehicles",
                span: "col-span-2",
                isMonochrome: true,
              },
            ].map((cat, idx) => (
              <Link
                key={cat.title}
                href={cat.href}
                className={`group relative rounded-xl overflow-hidden bg-zinc-900 border border-white/10 aspect-[4/3] ${cat.span} transition-all duration-700 ease-out transform ${
                  categoriesVisible
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-10 pointer-events-none"
                }`}
                style={{ transitionDelay: `${idx * 100}ms` }}
              >
                <img
                  src={cat.image}
                  loading="lazy"
                  decoding="async"
                  alt={cat.title}
                  className={`w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 ${
                    cat.isMonochrome ? "grayscale contrast-125 opacity-70 group-hover:opacity-90" : "opacity-85"
                  }`}
                />

                {/* Dark Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                {/* Label Text */}
                <div className="absolute bottom-4 left-4 md:bottom-5 md:left-5 text-white font-bold text-lg md:text-xl font-sans flex items-center gap-1.5 z-10 group-hover:text-[#C2410C] transition-colors">
                  <span>{cat.title}</span>
                  <span className="text-base font-normal opacity-90 transition-transform duration-300 group-hover:translate-x-1">&rsaquo;</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* LATEST VEHICLES SECTION (Matching uploaded image & staggered scroll reveal) */}
      <section ref={latestSectionRef} className="py-24 bg-black border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-16 gap-6">
            <div>
              <span className="text-[#C2410C] font-mono text-xs uppercase tracking-widest font-bold">
                Featured Inventory
              </span>
              <h2 className="text-3xl md:text-5xl font-black uppercase tracking-wider font-mono text-white mt-2">
                Latest Vehicles
              </h2>
              <div className="w-12 h-0.5 bg-[#C2410C] mt-4" />
            </div>

            <Link
              href="/vehicles"
              className="text-[#C2410C] hover:text-white font-mono text-sm uppercase tracking-wider font-extrabold flex items-center gap-2 transition"
            >
              View All Showroom Vehicles ({totalVehicles}) &rarr;
            </Link>
          </div>

          {loadingListings ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[1, 2, 3].map((idx) => (
                <div key={idx} className="bg-zinc-900 rounded-2xl overflow-hidden border border-white/10 animate-pulse h-96" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {featuredVehicles.slice(0, 3).map((vehicle, index) => {
                const specParts = [
                  vehicle.kilometers ? `${vehicle.kilometers.toLocaleString("en-NZ")}km` : "",
                  vehicle.transmission,
                  vehicle.fuelType,
                  vehicle.engineSize,
                  vehicle.bodyStyle,
                  vehicle.location
                ].filter(Boolean);

                const saleMethodInfo = determineSaleMethod(vehicle);

                return (
                  <Link
                    key={vehicle.id}
                    href={`/vehicles/${vehicle.id}`}
                    className={`group flex flex-col transition-all duration-700 ease-out transform cursor-pointer ${
                      sectionVisible
                        ? "opacity-100 translate-x-0"
                        : "opacity-0 -translate-x-16 pointer-events-none"
                    }`}
                    style={{ transitionDelay: `${index * 200}ms` }}
                  >
                    {/* Image Container */}
                    <div className="relative h-64 md:h-72 w-full rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-800 select-none">
                      <img
                        src={vehicle.images[0]}
                        loading="lazy"
                        decoding="async"
                        alt={vehicle.title}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />

                      {/* Dynamic Pill Badge */}
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-10">
                        {vehicle.isListedToday && (
                          <div className="bg-[#10B981] text-white text-[11px] font-bold px-3 py-1 rounded-full flex items-center gap-1.5 shadow-md">
                            <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                            Listed Today
                          </div>
                        )}
                        {saleMethodInfo.isAuction && (
                          <div className="bg-purple-600 text-white text-[11px] font-bold px-3 py-1 rounded-full flex items-center gap-1.5 shadow-md">
                            Auction
                          </div>
                        )}
                        {saleMethodInfo.isPBN && (
                          <div className="bg-amber-600 text-white text-[11px] font-bold px-3 py-1 rounded-full flex items-center gap-1.5 shadow-md">
                            By Negotiation
                          </div>
                        )}
                        {vehicle.isSale && !saleMethodInfo.isPBN && (
                          <div className="bg-[#A855F7] text-white text-[11px] font-bold px-3 py-1 rounded-full flex items-center gap-1.5 shadow-md">
                            On Sale
                          </div>
                        )}
                      </div>

                      {/* Top-Right Garage Icon Badge */}
                      {(() => {
                        const isFav = favIds.includes(String(vehicle.id));
                        return (
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              toggleFavourite(vehicle);
                            }}
                            className={`absolute top-3 right-3 w-9 h-9 rounded-full backdrop-blur-md flex items-center justify-center shadow-lg transition transform hover:scale-110 cursor-pointer z-10 ${
                              isFav ? "bg-red-600 text-white" : "bg-white/90 text-zinc-900 hover:bg-white"
                            }`}
                            title={isFav ? "Remove from Garage" : "Save to My Garage"}
                          >
                            <svg className={`w-4.5 h-4.5 ${isFav ? "fill-current" : "fill-none stroke-current stroke-2"}`} viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5m0 0h4m-4 0V11h4v10" />
                            </svg>
                          </button>
                        );
                      })()}
                    </div>

                    {/* Content Details (Dynamic GraphQL payload data) */}
                    <div className="pt-4 flex flex-col space-y-1.5">
                      {/* Title Line */}
                      <h3 className="text-white text-base md:text-lg tracking-tight leading-snug line-clamp-1 font-mono">
                        {vehicle.year && (
                          <span className="font-normal text-gray-300">{vehicle.year} </span>
                        )}
                        <span className="font-black text-white uppercase">{vehicle.title}</span>
                      </h3>

                      {/* Subtitle Spec Line */}
                      {specParts.length > 0 && (
                        <p className="text-gray-400 text-xs font-sans line-clamp-1">
                          {specParts.join(", ")}
                        </p>
                      )}

                      {/* Price Row */}
                      <div className="flex items-center gap-2 pt-1 font-mono flex-wrap">
                        <span className="text-white text-xl md:text-2xl font-extrabold tracking-tight">
                          {saleMethodInfo.formattedDisplay}
                        </span>
                        {vehicle.isSale && !saleMethodInfo.isPBN && (
                          <span className="bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase">
                            Sale
                          </span>
                        )}
                        {vehicle.wasPrice && !saleMethodInfo.isPBN && (
                          <span className="text-gray-500 line-through text-xs font-normal">
                            Was ${vehicle.wasPrice.toLocaleString("en-NZ")}
                          </span>
                        )}
                      </div>

                      {/* Finance Estimate Row */}
                      {vehicle.weeklyEstimate > 0 && (
                        <div className="flex items-center justify-between text-xs text-gray-400 pt-1 font-sans">
                          <span>Finance ~${vehicle.weeklyEstimate}/week</span>
                          <span className="hover:text-white transition flex items-center gap-0.5">
                            About this estimate &rsaquo;
                          </span>
                        </div>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* OUR SERVICES SECTION (NATIONWIDE DELIVERY & TRADE IN CARDS) */}
      {(() => {
        let servicesList: Array<{
          title: string;
          description: string;
          image?: string;
          buttonText?: string;
          buttonLink?: string;
        }> = [];

        if (site?.services) {
          try {
            const raw = typeof site.services === "string" ? JSON.parse(site.services) : site.services;
            if (Array.isArray(raw) && raw.length > 0) {
              servicesList = raw.map((item: any, idx: number) => ({
                ...item,
                image: item.image || (item.title?.toLowerCase().includes("delivery") || idx === 0
                  ? "/images/services/nationwide_delivery.jpg"
                  : "/images/services/trade_in_cars.jpg"),
              }));
            }
          } catch (e) {
            // Ignore parse error
          }
        }

        if (servicesList.length === 0) {
          servicesList = [
            {
              title: "NATIONWIDE DELIVERY",
              description: `No matter where you're located in New Zealand, ${site?.companyName || "Primey wheelz NZ"} brings your new vehicle right to your door — expertly detailed, fully prepared, and delivered with the same care and quality we're known for. Seamless, secure, and showroom-ready — that's the ${site?.companyName || "Primey wheelz NZ"} promise.`,
              image: "/images/services/nationwide_delivery.jpg",
              buttonText: "FIND OUT MORE",
              buttonLink: "/about",
            },
            {
              title: "TRADE IN",
              description: `Looking to upgrade? We make trading in your current vehicle quick and easy. At ${site?.companyName || "Primey wheelz NZ"}, we offer fair market value and a smooth process — so you can get behind the wheel of your next car faster, with no added stress. Your next drive starts here.`,
              image: "/images/services/trade_in_cars.jpg",
              buttonText: "PRICE MY TRADE",
              buttonLink: "/price-my-trade",
            },
          ];
        }

        return (
          <section className="py-20 bg-black border-t border-zinc-900 text-zinc-900">
            <div className="max-w-7xl mx-auto px-4 md:px-6">
              <div className="grid md:grid-cols-2 gap-8">
                {servicesList.map((service, idx) => (
                  <div
                    key={service.title || idx}
                    className="bg-[#FAFAFA] rounded-2xl p-6 border border-zinc-200 shadow-xl flex flex-col justify-between hover:border-[#FF2D2D]/60 hover:shadow-2xl transition-all duration-300 group"
                  >
                    <div>
                      {service.image && (
                        <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden mb-6 bg-zinc-200">
                          <img
                            src={service.image}
                            alt={service.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        </div>
                      )}

                      <h3 className="text-xl md:text-2xl font-black font-mono uppercase text-center text-zinc-900 tracking-wider mb-2">
                        {service.title}
                      </h3>
                      <div className="w-12 h-0.5 bg-[#FF2D2D] mx-auto mb-6" />

                      <p className="text-zinc-600 font-sans text-xs md:text-sm leading-relaxed text-center mb-8 px-2">
                        {service.description}
                      </p>
                    </div>

                    <div className="text-center pb-2">
                      <Link
                        href={service.buttonLink || "/vehicles"}
                        className="inline-block bg-[#FF2D2D] hover:bg-[#d92323] text-white font-mono font-black text-xs uppercase tracking-wider px-8 py-3.5 transform -skew-x-12 rounded transition-all shadow-md hover:scale-105"
                      >
                        <span className="inline-block transform skew-x-12">
                          {service.buttonText || "LEARN MORE"}
                        </span>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      })()}

      {/* ABOUT SECTION */}
      {site?.about && (
        <section className="py-24 bg-black text-white relative">
          <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <span className="text-[#C2410C] font-mono text-xs uppercase tracking-widest font-bold">
                Who We Are
              </span>
              <h2 className="text-4xl md:text-5xl font-black uppercase tracking-wider font-mono mt-2 mb-6">
                About {site.companyName}
              </h2>
              <div className="w-12 h-0.5 bg-[#C2410C] mb-8" />

              <p className="text-gray-300 leading-relaxed text-base mb-6 whitespace-pre-line">
                {site.about}
              </p>

              <div className="grid sm:grid-cols-2 gap-6 pt-4">
                <div className="p-4 bg-zinc-900 rounded-lg border border-white/5">
                  <h4 className="font-bold text-white font-mono uppercase text-sm mb-1">
                    Quality Assured
                  </h4>
                  <p className="text-xs text-gray-400">
                    Every vehicle undergoes comprehensive safety and mechanical checks.
                  </p>
                </div>
                <div className="p-4 bg-zinc-900 rounded-lg border border-white/5">
                  <h4 className="font-bold text-white font-mono uppercase text-sm mb-1">
                    Flexible Finance
                  </h4>
                  <p className="text-xs text-gray-400">
                    Tailored payment solutions designed around your budget.
                  </p>
                </div>
              </div>

              <div className="mt-8">
                <Link
                  href="/about"
                  className="inline-block px-8 py-3 bg-[#C2410C] text-white font-bold font-mono text-xs uppercase tracking-wider rounded hover:bg-[#a33509] transition"
                >
                  Learn More About Us
                </Link>
              </div>
            </div>

            <div className="relative">
              <div className="relative rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
                <img
                  src={site?.aboutBanner || "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1000&q=80"}
                  alt={`About ${site?.companyName || "Primey Wheelz"}`}
                  className="w-full h-[450px] object-cover"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* FINANCE SERVICES SECTION */}
      <section ref={financeSectionRef} className="py-24 bg-[#0F172A] text-white border-t border-white/5 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6">
          <div
            className={`text-center mb-16 transition-all duration-700 ease-out transform ${
              financeVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 -translate-y-8 pointer-events-none"
            }`}
          >
            <span className="text-[#C2410C] font-mono text-xs uppercase tracking-widest font-bold">
              Easy Payment Options
            </span>
            <h2 className="text-4xl md:text-5xl font-black uppercase tracking-wider font-mono mt-2">
              Finance Services
            </h2>
            <div className="w-12 h-0.5 bg-[#C2410C] mx-auto mt-4" />
            <p className="mt-6 text-gray-300 max-w-2xl mx-auto text-sm leading-relaxed">
              {site?.financeDescription || "Flexible and affordable finance solutions tailored to your individual budget and lifestyle."}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                icon: "🚗",
                title: "Car Finance",
                desc: "Quick approvals, competitive rates, and easy weekly repayments.",
              },
              {
                icon: "💼",
                title: "Special Offers",
                desc: "Explore our latest offers, exclusive deals, and flexible financing options designed to help you save more.",
              },
              {
                icon: "🔄",
                title: "Trade-In Cash Back",
                desc: "Use your existing vehicle as deposit or trade it in for instant cash credit.",
              },
              {
                icon: "⚡",
                title: "Same-Day Approval",
                desc: "Submit your application online and get approved in under 2 hours.",
              },
            ].map((item, idx) => (
              <div
                key={item.title}
                className={`bg-white/5 border border-white/10 rounded-2xl p-8 hover:border-[#C2410C]/60 hover:bg-white/10 hover:-translate-y-2 hover:shadow-2xl transition-all duration-500 transform group cursor-pointer ${
                  financeVisible
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-12 pointer-events-none"
                }`}
                style={{ transitionDelay: `${idx * 150}ms` }}
              >
                <div className="w-12 h-12 bg-[#C2410C]/20 text-[#C2410C] rounded-lg flex items-center justify-center mb-6 text-2xl font-bold transition-transform duration-300 group-hover:scale-110">
                  {item.icon}
                </div>
                <h3 className="text-xl font-bold font-mono uppercase mb-3 group-hover:text-[#C2410C] transition-colors">
                  {item.title}
                </h3>
                <p className="text-gray-300 text-sm leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>

          <div
            className={`mt-14 text-center transition-all duration-700 ease-out delay-500 transform ${
              financeVisible
                ? "opacity-100 translate-y-0 scale-100"
                : "opacity-0 translate-y-6 scale-95 pointer-events-none"
            }`}
          >
            <Link
              href="/finance"
              className="inline-block px-10 py-4 bg-[#C2410C] text-white font-bold font-mono text-sm uppercase tracking-wider rounded hover:bg-[#a33509] hover:scale-105 transition duration-300 shadow-lg"
            >
              Apply Online Now
            </Link>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS SHOWCASE SECTION */}
      <section
        ref={testimonialsSectionRef}
        className="py-24 bg-zinc-950 text-white border-t border-white/10 relative overflow-hidden"
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-44 bg-[#C2410C]/15 blur-3xl rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div
            className={`flex flex-col md:flex-row justify-between items-start md:items-end mb-14 gap-6 transition-all duration-700 ease-out transform ${
              testimonialsVisible
                ? "opacity-100 translate-y-0"
                : "opacity-0 -translate-y-6 pointer-events-none"
            }`}
          >
            <div>
              <span className="text-[#C2410C] font-mono text-xs uppercase tracking-widest font-bold">
                Verified Driver Stories
              </span>
              <h2 className="text-3xl md:text-5xl font-black uppercase tracking-wider font-mono text-white mt-2">
                Customer Testimonials
              </h2>
              <div className="w-12 h-0.5 bg-[#C2410C] mt-4" />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {testimonialStats.total > 0 && (
                <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-xs font-mono">
                  <span className="text-[#f5b301]">★ {testimonialStats.avg}</span>
                  <span className="text-gray-500">|</span>
                  <span className="text-emerald-400 font-bold">
                    {testimonialStats.recommendPct}% Recommend
                  </span>
                </div>
              )}
              <Link
                href="/testimonials"
                className="text-[#C2410C] hover:text-white font-mono text-sm uppercase tracking-wider font-extrabold flex items-center gap-2 transition"
              >
                View All Testimonials ({testimonialStats.total}) &rarr;
              </Link>
            </div>
          </div>

          {testimonials.length === 0 ? (
            <div className="bg-zinc-900/80 border border-white/10 rounded-2xl p-10 text-center">
              <p className="text-gray-300 text-base">
                Read verified experiences from {site?.companyName || "Primey Wheelz"} drivers or share your own story.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-4">
                <Link
                  href="/testimonials/review"
                  className="relative inline-flex items-center justify-center px-8 py-3.5 font-bold text-xs text-white uppercase tracking-wider font-mono transform hover:scale-105 transition"
                >
                  <span className="absolute inset-0 bg-[#C2410C] -skew-x-12 rounded-xs" />
                  <span className="relative z-10">Write a Review ★</span>
                </Link>
              </div>
            </div>
          ) : (
            <>
              {(() => {
                const showcaseItems = testimonials.slice(0, 3);
                const gridCols =
                  showcaseItems.length === 1
                    ? "grid-cols-1 max-w-2xl mx-auto"
                    : showcaseItems.length === 2
                    ? "grid-cols-1 md:grid-cols-2"
                    : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";

                return (
                  <div className={`grid ${gridCols} gap-6 items-stretch`}>
                    {showcaseItems.map((item, idx) => {
                      const reviewer = item.reviewerName?.trim() || "Anonymous";
                      const initials = reviewer
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((p) => p[0] || "")
                        .join("")
                        .toUpperCase();
                      const formattedDate = item.reviewDate || item.createdAt
                        ? new Date(item.reviewDate || item.createdAt || "").toLocaleDateString("en-NZ", {
                            month: "short",
                            year: "numeric",
                          })
                        : "";

                      return (
                        <div
                          key={item.id}
                          className={`bg-zinc-900/90 border border-white/10 rounded-2xl p-6 flex flex-col justify-between hover:border-[#C2410C]/60 hover:-translate-y-1.5 hover:shadow-2xl transition-all duration-500 ${
                            testimonialsVisible
                              ? "opacity-100 translate-y-0"
                              : "opacity-0 translate-y-10 pointer-events-none"
                          }`}
                          style={{ transitionDelay: `${idx * 120}ms` }}
                        >
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-[#C2410C] text-white text-xs font-black font-mono flex items-center justify-center flex-shrink-0">
                                  {initials || "PW"}
                                </div>
                                <div>
                                  <p className="text-sm font-bold text-white leading-tight">
                                    {reviewer}
                                  </p>
                                  {formattedDate && (
                                    <p className="text-[11px] text-gray-400 font-mono">
                                      {formattedDate}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <HomeStarRating rating={item.rating} />
                            </div>

                            {item.vehiclePurchased && (
                              <div className="mt-3">
                                <span className="inline-block text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-[#C2410C]/15 text-[#fb923c] border border-[#C2410C]/30">
                                  {item.vehiclePurchased}
                                </span>
                              </div>
                            )}

                            {item.comment && (
                              <p className="mt-4 text-sm text-gray-200 leading-relaxed pl-3 border-l-2 border-[#C2410C]/60 line-clamp-4 whitespace-pre-line">
                                &ldquo;{item.comment}&rdquo;
                              </p>
                            )}

                            {item.videoUrl && (
                              <HomeAdaptiveVideo
                                src={item.videoUrl}
                                initialWidth={item.videoWidth}
                                initialHeight={item.videoHeight}
                                onExpand={() => setTheaterItem(item)}
                              />
                            )}
                          </div>

                          <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between text-xs">
                            <span
                              className={`font-semibold ${
                                item.wouldRecommend !== false
                                  ? "text-emerald-400"
                                  : "text-gray-400"
                              }`}
                            >
                              {item.wouldRecommend !== false
                                ? "👍 Recommends Dealer"
                                : "Verified Review"}
                            </span>
                            <Link
                              href="/testimonials"
                              className="text-[#C2410C] hover:text-white font-mono uppercase tracking-wider font-bold transition"
                            >
                              Read More &rsaquo;
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
                <Link
                  href="/testimonials"
                  className="relative inline-flex items-center justify-center px-9 py-4 font-bold text-xs text-white uppercase tracking-wider font-mono transform hover:scale-105 transition duration-300"
                >
                  <span className="absolute inset-0 bg-[#C2410C] -skew-x-12 rounded-xs" />
                  <span className="relative z-10 flex items-center gap-2">
                    View All Testimonials
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </span>
                </Link>

                <Link
                  href="/testimonials/review"
                  className="px-7 py-4 bg-white/5 hover:bg-white/10 text-white border border-white/20 text-xs font-bold uppercase tracking-wider font-mono rounded transition"
                >
                  Share Your Review ★
                </Link>
              </div>
            </>
          )}
        </div>
      </section>

      {theaterItem?.videoUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
          onClick={() => setTheaterItem(null)}
        >
          <div
            className="relative w-full max-w-4xl bg-zinc-950 border border-white/15 rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
              <div>
                <h4 className="text-sm font-bold text-white">
                  {theaterItem.reviewerName?.trim() || "Anonymous"}
                </h4>
                <div className="flex items-center gap-2 mt-0.5">
                  <HomeStarRating rating={theaterItem.rating} />
                  {theaterItem.vehiclePurchased && (
                    <span className="text-xs text-[#fb923c]">
                      &bull; {theaterItem.vehiclePurchased}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTheaterItem(null)}
                aria-label="Close theater mode"
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="bg-black p-4 sm:p-6 flex items-center justify-center">
              <video
                src={theaterItem.videoUrl}
                controls
                autoPlay
                playsInline
                className="max-h-[70vh] w-auto max-w-full rounded-lg object-contain mx-auto"
              />
            </div>
            {theaterItem.comment && (
              <div className="px-6 py-4 border-t border-white/10 bg-zinc-900/70">
                <p className="text-sm text-gray-200 leading-relaxed">
                  &ldquo;{theaterItem.comment}&rdquo;
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
