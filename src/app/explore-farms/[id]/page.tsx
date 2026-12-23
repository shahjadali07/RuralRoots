import React, { Suspense } from "react";
import { ExploreFarmDetailsClient } from "@/components/explore/ExploreFarmDetailsClient";

async function FarmDetailsLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ExploreFarmDetailsClient farmId={id} />;
}

export default function ExploreFarmDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="pt-32 text-center text-sm">Loading farm details...</div>}>
      <FarmDetailsLoader params={params} />
    </Suspense>
  );
}
