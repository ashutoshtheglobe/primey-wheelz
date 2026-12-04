export interface WebsiteData {
  id?: number;
  companyName: string;
  tagline?: string;
  slug: string;
  customDomain?: string;
  userId: number;
  dealerCategory?: string;
  about: string;
  email: string;
  phone: string;
  address: string;
  primaryColor: string;
  secondaryColor: string;
  logo?: string;
  heroBanner?: string;
  aboutBanner?: string;
  financeBanner?: string;
  heroVideo?: string;
  facebookLink: string;
  instagramLink: string;
  youtubeLink: string;
  financeTitle?: string;
  financeDescription?: string;
  carStyles?: string;
  services?: string;
  poweredBy?: string;
  openingHours: string[];
  metaDescription?: string;
  status?: string;
  featuredListingIds?: string;
  featuredListings?: Vehicle[];
}

export interface Vehicle {
  id: string;
  title: string;
  make: string;
  model: string;
  year?: number;
  price: number;
  salePrice?: number | null;
  wasPrice?: number | null;
  isSale?: boolean;
  weeklyEstimate: number;
  kilometers?: number;
  engineSize?: string;
  transmission?: string;
  fuelType?: string;
  bodyStyle?: string;
  color?: string;
  location: string;
  isListedToday?: boolean;
  saleMethod?: string | null;
  runAuction?: boolean | null;
  weeklyAuction?: boolean | null;
  enquiriesOverPrice?: number | null;
  formattedSaleMethod?: string;
  images: string[];
  description: string;
  features: string[];
}

export interface ListingContact {
  id?: number | null;
  userId?: string;
  agencyId?: string;
  name?: string;
  role?: string;
  phone?: string;
  email?: string;
  preferredContactMethod?: string;
  isPrimary?: boolean;
  notes?: string;
  image?: string;
}

export interface ListingLocation {
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

export interface UserBusinessFinance {
  annualInterestRate?: number;
  loanEstablishmentFee?: number;
  securityFee?: number;
  monthlyMaintenanceFee?: number;
}

export interface UserBusinessDetail {
  title?: string;
  finance?: UserBusinessFinance;
}

export interface ListingUser {
  id: number;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  userBusinessDetails?: UserBusinessDetail[];
}

export interface ListingAttribute {
  id: number;
  name: string;
}

export interface ListingAttributeOption {
  id: number;
  value: string;
  listingAttribute?: ListingAttribute;
}

export interface ListingMedia {
  fieldName: string;
  fileName: string;
  filePath: string;
}

export interface ListingAttributeInfo {
  attributeId?: number;
  name?: string;
  value?: string;
}

export interface DetailedListing {
  id: number;
  title: string;
  description: string;
  shortDescription?: string;
  contact?: string;
  basePrice: number;
  listPrice: number;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  saleMethod?: string;
  salePrice?: number | null;
  enquiriesOverPrice?: number | null;
  weeklyAuction?: boolean;
  runAuction?: boolean;
  isDamaged?: boolean;
  contacts?: ListingContact[];
  location?: ListingLocation;
  user?: ListingUser;
  listingAttributeOptions?: ListingAttributeOption[];
  additionalAttributeInfo?: ListingAttributeInfo[];
  listingMedia?: ListingMedia[];
}

export interface GetListingResult {
  listing: DetailedListing;
  userListing: Vehicle[];
  totalUserListing: number;
}

export interface WebsiteTestimonial {
  id: number;
  websiteId: number;
  reviewerName?: string | null;
  rating: number;
  wouldRecommend: boolean;
  comment?: string | null;
  reviewDate?: string | null;
  dealerReply?: string | null;
  vehiclePurchased?: string | null;
  customerServiceRating?: number | null;
  knowledgeRating?: number | null;
  facilitiesRating?: number | null;
  financeRating?: number | null;
  tradeInRating?: number | null;
  videoUrl?: string | null;
  videoWidth?: number | null;
  videoHeight?: number | null;
  status: string;
  sortOrder: number;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface ReviewInvitePublicInfo {
  valid: boolean;
  alreadySubmitted: boolean;
  recipientName?: string | null;
  recipientEmail?: string | null;
  vehicleTitle?: string | null;
  vehicleImage?: string | null;
  website?: {
    id: number;
    companyName?: string | null;
    slug?: string | null;
    logo?: string | null;
    customDomain?: string | null;
  } | null;
}

export interface SubmitPublicTestimonialPayload {
  token?: string;
  slug?: string;
  websiteId?: number;
  reviewerName?: string;
  rating: number;
  wouldRecommend: boolean;
  comment?: string;
  vehiclePurchased?: string;
  customerServiceRating?: number | null;
  knowledgeRating?: number | null;
  facilitiesRating?: number | null;
  financeRating?: number | null;
  tradeInRating?: number | null;
  videoUrl?: string | null;
  videoWidth?: number | null;
  videoHeight?: number | null;
}

