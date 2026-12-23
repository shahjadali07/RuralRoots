import React, { Suspense } from "react";
import { ProductDetailsClient } from "@/components/products/ProductDetailsClient";

async function ProductDetailsLoader({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  return <ProductDetailsClient productId={productId} />;
}

export default function ProductDetailsPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  return (
    <Suspense fallback={<div className="pt-32 text-center text-sm">Loading product...</div>}>
      <ProductDetailsLoader params={params} />
    </Suspense>
  );
}
