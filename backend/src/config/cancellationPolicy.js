/**
 * Configurable Demonstration Cancellation Policy for RuralRoots.
 * - More than 7 days before check-in: 100% refund
 * - 3 to 7 days before check-in: 50% refund
 * - Less than 3 days before check-in: 0% (No refund)
 * - Farmer-initiated cancellation: 100% refund to tourist
 */
const DEMO_CANCELLATION_POLICY = {
  isDemoPolicy: true,
  fullRefundMinDaysExclusive: 7,
  partialRefundMinDaysInclusive: 3,
  partialRefundPercentage: 50,
  rulesSummary: [
    "More than 7 days before check-in: 100% simulated refund",
    "3–7 days before check-in: 50% simulated refund",
    "Less than 3 days before check-in: No refund (0%)",
  ],
};

function calculateDaysUntilCheckIn(bookingDateStr, now = new Date()) {
  const checkIn = new Date(`${bookingDateStr}T00:00:00.000Z`);
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  const diffMs = checkIn.getTime() - todayUtc.getTime();
  return Math.floor(diffMs / 86400000);
}

function evaluateCancellationRefund({
  bookingDate,
  paidAmount = 0,
  initiatorRole = "tourist",
  now = new Date(),
}) {
  const daysUntilCheckIn = calculateDaysUntilCheckIn(bookingDate, now);
  const numericPaid = Math.max(0, Number(paidAmount) || 0);

  let refundPercentage = 0;
  let tierLabel = "Less than 3 days before check-in (0% refund)";

  if (initiatorRole === "farmer") {
    refundPercentage = 100;
    tierLabel = "Host-initiated cancellation (100% simulated refund)";
  } else if (daysUntilCheckIn > DEMO_CANCELLATION_POLICY.fullRefundMinDaysExclusive) {
    refundPercentage = 100;
    tierLabel = "More than 7 days before check-in (100% simulated refund)";
  } else if (
    daysUntilCheckIn >= DEMO_CANCELLATION_POLICY.partialRefundMinDaysInclusive
  ) {
    refundPercentage = DEMO_CANCELLATION_POLICY.partialRefundPercentage;
    tierLabel = "3–7 days before check-in (50% simulated refund)";
  }

  const refundAmount = Number(
    ((numericPaid * refundPercentage) / 100).toFixed(2)
  );

  return {
    isDemoPolicy: true,
    daysUntilCheckIn,
    refundPercentage,
    paidAmount: numericPaid,
    refundAmount,
    tierLabel,
    rulesSummary: DEMO_CANCELLATION_POLICY.rulesSummary,
  };
}

module.exports = {
  DEMO_CANCELLATION_POLICY,
  calculateDaysUntilCheckIn,
  evaluateCancellationRefund,
};
