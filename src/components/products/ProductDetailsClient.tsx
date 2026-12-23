"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Sprout,
  ShieldCheck,
  User,
  Calendar,
  Package,
  Award,
  MessageSquare,
  AlertCircle,
  Loader2,
  ArrowRight,
  ShoppingCart,
} from "lucide-react";
import { productApi, ProductRecord } from "@/lib/api/productApi";
import { orderApi } from "@/lib/api/orderApi";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";
import { cn, formatCurrency } from "@/lib/utils";

export function ProductDetailsClient({ productId }: { productId: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [product, setProduct] = useState<ProductRecord | null>(null);
  const [error, setError] = useState("");
  const [activeImage, setActiveImage] = useState(0);

  const [requestOpen, setRequestOpen] = useState(false);
  const [requestMessage, setRequestMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);

  useEffect(() => {
    if (!productId) return;
    let active = true;
    productApi
      .getProductById(productId)
      .then((res) => {
        if (active) setProduct(res.product);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : "Could not load product details."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productId]);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    if (requestMessage.trim().length < 5) {
      toast({
        title: "Message Too Short",
        description: "Please enter at least 5 characters.",
        variant: "error",
      });
      return;
    }

    setSending(true);
    try {
      await productApi.inquireProduct(productId, requestMessage.trim());
      toast({
        title: "Product Request Sent",
        description: "The farmer has received your inquiry.",
      });
      setRequestMessage("");
      setRequestOpen(false);
    } catch (err) {
      toast({
        title: "Could Not Send Request",
        description:
          err instanceof ApiClientError ? err.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl">
        <DashboardSkeleton />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 mx-auto max-w-4xl space-y-6">
        <Button asChild variant="outline" size="sm">
          <Link href="/products">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Products</span>
          </Link>
        </Button>
        <EmptyState
          icon={AlertCircle}
          title="Product Unavailable"
          description={error || "This product could not be found."}
          actionLabel="Browse Produce"
          actionHref="/products"
        />
      </div>
    );
  }

  const gallery =
    product.images.length > 0
      ? product.images
      : ["/images/exp-organic-farming.jpg"];
  const farmer =
    typeof product.farmerId === "object" ? product.farmerId : null;
  const farm = typeof product.farmId === "object" ? product.farmId : null;

  return (
    <div className="pt-28 pb-24 px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl space-y-10">
      <Link
        href="/products"
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#1B4332] hover:text-[#52B788] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Produce Marketplace</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Product Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl bg-[#D8F3DC]/30 border border-[#1B4332]/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={gallery[activeImage] || gallery[0]}
              alt={product.productName}
              className="h-full w-full object-cover"
            />
          </div>
          {gallery.length > 1 && (
            <div className="grid grid-cols-5 gap-2.5">
              {gallery.map((src, idx) => (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={cn(
                    "relative aspect-square overflow-hidden rounded-2xl border-2 cursor-pointer",
                    idx === activeImage
                      ? "border-[#1B4332]"
                      : "border-transparent opacity-70 hover:opacity-100"
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={`${product.productName} ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Details Card */}
        <div className="lg:col-span-6 rounded-3xl bg-white p-6 sm:p-8 border border-[#1B4332]/10 shadow-sm space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="cream">{product.category}</Badge>
              <Badge className="bg-[#D8F3DC] text-[#1B4332]">
                <Sprout className="h-3.5 w-3.5" />
                <span>{product.organicStatus}</span>
              </Badge>
              <Badge
                className={
                  product.availabilityStatus === "Available"
                    ? "bg-[#D8F3DC] text-[#1B4332]"
                    : product.availabilityStatus === "Out of Stock"
                      ? "bg-red-100 text-red-700"
                      : "bg-amber-100 text-amber-800"
                }
              >
                {product.availabilityStatus}
              </Badge>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1B4332]">
              {product.productName}
            </h1>

            <div className="flex items-baseline gap-2">
              <span className="font-serif text-3xl font-bold text-[#1B4332]">
                {formatCurrency(product.price)}
              </span>
              <span className="text-sm text-[#1F2937]/70">
                per {product.unit}
              </span>
              {product.minNegotiablePrice && (
                <span className="text-xs text-[#A47148] font-medium ml-2">
                  (Negotiable from {formatCurrency(product.minNegotiablePrice)})
                </span>
              )}
            </div>

            {product.bulkPricing && (
              <p className="text-xs font-semibold text-[#1B4332] bg-[#D8F3DC]/45 rounded-xl px-3 py-2 inline-block">
                Bulk Pricing: {product.bulkPricing}
              </p>
            )}

            <p className="text-sm text-[#1F2937]/80 leading-relaxed pt-1">
              {product.description}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-2xl bg-[#F8F5EC] p-3.5">
              <span className="text-[#A47148] font-semibold block">
                Available Quantity
              </span>
              <span className="font-bold text-[#1B4332] inline-flex items-center gap-1 mt-0.5">
                <Package className="h-3.5 w-3.5 text-[#52B788]" />
                {product.quantity} {product.unit}
              </span>
            </div>

            <div className="rounded-2xl bg-[#F8F5EC] p-3.5">
              <span className="text-[#A47148] font-semibold block">
                Min Order Qty
              </span>
              <span className="font-bold text-[#1B4332] mt-0.5 block">
                {product.minimumOrderQuantity} {product.unit}
              </span>
            </div>

            <div className="rounded-2xl bg-[#F8F5EC] p-3.5">
              <span className="text-[#A47148] font-semibold block">
                Quality Grade
              </span>
              <span className="font-bold text-[#1B4332] mt-0.5 block">
                {product.qualityGrade}
              </span>
            </div>

            <div className="rounded-2xl bg-[#F8F5EC] p-3.5">
              <span className="text-[#A47148] font-semibold block">
                Harvest Date
              </span>
              <span className="font-bold text-[#1B4332] inline-flex items-center gap-1 mt-0.5">
                <Calendar className="h-3.5 w-3.5 text-[#52B788]" />
                {new Date(product.harvestDate).toLocaleDateString()}
              </span>
            </div>

            <div className="rounded-2xl bg-[#F8F5EC] p-3.5">
              <span className="text-[#A47148] font-semibold block">
                Available From
              </span>
              <span className="font-bold text-[#1B4332] mt-0.5 block">
                {new Date(product.availabilityDate).toLocaleDateString()}
              </span>
            </div>

            {product.certifications && (
              <div className="rounded-2xl bg-[#F8F5EC] p-3.5">
                <span className="text-[#A47148] font-semibold block">
                  Certifications
                </span>
                <span className="font-bold text-[#1B4332] inline-flex items-center gap-1 mt-0.5">
                  <Award className="h-3.5 w-3.5 text-[#52B788]" />
                  {product.certifications}
                </span>
              </div>
            )}
          </div>

          {(product.qualityDescription || product.freshnessInfo) && (
            <div className="rounded-2xl bg-[#F8F5EC]/70 p-4 space-y-1.5 text-xs text-[#1F2937]/80">
              {product.qualityDescription && (
                <p>
                  <strong>Quality Notes:</strong> {product.qualityDescription}
                </p>
              )}
              {product.freshnessInfo && (
                <p>
                  <strong>Freshness & Storage:</strong> {product.freshnessInfo}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              type="button"
              size="lg"
              className="flex-1"
              disabled={
                addingToCart ||
                product.availabilityStatus === "Out of Stock" ||
                product.quantity <= 0
              }
              onClick={async () => {
                if (!user) {
                  toast({
                    title: "Sign In Required",
                    description: "Please sign in as a buyer to add items to your cart.",
                    variant: "info",
                  });
                  router.push("/login");
                  return;
                }
                if (user.role !== "tourist") {
                  toast({
                    title: "Buyer Account Required",
                    description: "Switch to a buyer account to purchase produce.",
                    variant: "error",
                  });
                  return;
                }
                setAddingToCart(true);
                try {
                  await orderApi.addToCart(
                    product._id,
                    product.minimumOrderQuantity || 1
                  );
                  toast({
                    title: "Added to Cart",
                    description: `${product.productName} added (${product.minimumOrderQuantity || 1} ${product.unit}).`,
                    variant: "success",
                  });
                } catch (err) {
                  toast({
                    title: "Could not add to cart",
                    description:
                      err instanceof ApiClientError
                        ? err.message
                        : "Please check stock availability.",
                    variant: "error",
                  });
                } finally {
                  setAddingToCart(false);
                }
              }}
            >
              {addingToCart ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShoppingCart className="h-4 w-4" />
              )}
              <span>
                {product.availabilityStatus === "Out of Stock" ||
                product.quantity <= 0
                  ? "Out of Stock"
                  : `Add to Cart (${product.minimumOrderQuantity || 1} ${product.unit})`}
              </span>
            </Button>

            <Button
              type="button"
              size="lg"
              variant="outline"
              className="flex-1"
              onClick={() => {
                if (!user) {
                  toast({
                    title: "Sign In Required",
                    description: "Please sign in to request this product.",
                    variant: "info",
                  });
                  router.push("/login");
                  return;
                }
                setRequestOpen(true);
              }}
            >
              <MessageSquare className="h-4 w-4" />
              <span>Contact Farmer / Request Product</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Associated Farm & Farmer Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {farmer && (
          <section className="rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                Farmer Information
              </h2>
              {farmer.isVerified && (
                <Badge className="bg-[#D8F3DC] text-[#1B4332]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verified
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-3.5">
              <div className="h-12 w-12 rounded-2xl bg-[#D8F3DC] flex items-center justify-center text-[#1B4332] overflow-hidden shrink-0">
                {farmer.profileImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={farmer.profileImage}
                    alt={farmer.fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-5 w-5" />
                )}
              </div>
              <div>
                <p className="font-bold text-[#1B4332]">{farmer.fullName}</p>
                <p className="text-xs text-[#1F2937]/70">
                  {farmer.village}, {farmer.district}, {farmer.state}
                </p>
              </div>
            </div>
          </section>
        )}

        {farm && (
          <section className="rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                Associated Farm
              </h2>
              <p className="font-semibold text-[#1B4332]">{farm.farmName}</p>
              {farm.location && (
                <p className="text-xs text-[#1F2937]/70 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#A47148]" />
                  <span>
                    {farm.location.village}, {farm.location.district},{" "}
                    {farm.location.state}
                  </span>
                </p>
              )}
            </div>
            <Button asChild size="sm" variant="outline" className="w-fit">
              <Link href={`/farms/${farm._id}`}>
                <span>View Farm Profile</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </section>
        )}
      </div>

      {/* Request Product Modal */}
      <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
        <DialogContent className="max-w-md rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl font-bold text-[#1B4332]">
              Request {product.productName}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#1F2937]/70">
              Send your quantity requirement and delivery details directly to{" "}
              {farmer?.fullName || "the farmer"}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRequestSubmit} className="space-y-4 pt-2">
            <textarea
              rows={4}
              required
              value={requestMessage}
              onChange={(e) => setRequestMessage(e.target.value)}
              placeholder={`e.g. Looking to order ${product.minimumOrderQuantity} ${product.unit}...`}
              className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-3.5 text-sm"
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRequestOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={sending}>
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Send Request"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
