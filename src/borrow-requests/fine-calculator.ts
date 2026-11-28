/** Calculates a late-return fine using whole overdue calendar days. */
export function calculateFine(
  dueDate: Date,
  returnDate: Date,
  ratePerDay: number,
): number {
  if (!Number.isFinite(ratePerDay) || ratePerDay < 0) {
    throw new RangeError("ratePerDay must be a finite non-negative number");
  }
  const due = dueDate.getTime();
  const returned = returnDate.getTime();
  if (!Number.isFinite(due) || !Number.isFinite(returned)) {
    throw new RangeError("dueDate and returnDate must be valid dates");
  }
  const overdueDays = Math.max(0, Math.ceil((returned - due) / 86_400_000));
  return overdueDays * ratePerDay;
}
