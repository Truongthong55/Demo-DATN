/**
 * Utilities for Course Access Duration, Expiration Checking, and Renewal Date Calculation
 */

export const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function addDays(baseDate: Date, days: number): Date {
  return new Date(baseDate.getTime() + days * MS_PER_DAY);
}

export function computeInitialAccessDates(
  accessDurationDays: number | null | undefined,
  fromDate: Date = new Date()
): { startDate: Date; expiresAt: Date | null } {
  const startDate = new Date(fromDate);
  if (accessDurationDays !== null && accessDurationDays !== undefined && Number(accessDurationDays) > 0) {
    return {
      startDate,
      expiresAt: addDays(startDate, Number(accessDurationDays)),
    };
  }
  return {
    startDate,
    expiresAt: null,
  };
}

export interface EnrollmentAccessStatus {
  startDate: Date | null;
  expiresAt: Date | null;
  isExpired: boolean;
  isLifetime: boolean;
  daysRemaining: number | null;
}

export function computeEnrollmentAccessStatus(
  enrollment: {
    startDate?: Date | string | null;
    expiresAt?: Date | string | null;
  },
  now: Date = new Date()
): EnrollmentAccessStatus {
  const parsedStart = enrollment.startDate ? new Date(enrollment.startDate) : null;
  const parsedEnd = enrollment.expiresAt ? new Date(enrollment.expiresAt) : null;

  // Legacy enrollments (expiresAt === null) keep permanent access
  if (!parsedEnd || isNaN(parsedEnd.getTime())) {
    return {
      startDate: parsedStart,
      expiresAt: null,
      isExpired: false,
      isLifetime: true,
      daysRemaining: null,
    };
  }

  const diffMs = parsedEnd.getTime() - now.getTime();
  const isExpired = diffMs <= 0;
  const daysRemaining = isExpired ? 0 : Math.ceil(diffMs / MS_PER_DAY);

  return {
    startDate: parsedStart,
    expiresAt: parsedEnd,
    isExpired,
    isLifetime: false,
    daysRemaining,
  };
}

export function calculateRenewalDates(
  existingEnrollment: {
    startDate?: Date | string | null;
    expiresAt?: Date | string | null;
  },
  accessDurationDays: number | null | undefined,
  now: Date = new Date()
): { startDate: Date; expiresAt: Date; renewalDays: number } {
  const renewalDays =
    accessDurationDays !== null && accessDurationDays !== undefined && Number(accessDurationDays) > 0
      ? Number(accessDurationDays)
      : 90;

  const existingStart = existingEnrollment.startDate ? new Date(existingEnrollment.startDate) : null;
  const existingEnd = existingEnrollment.expiresAt ? new Date(existingEnrollment.expiresAt) : null;

  // If currently active with a future expiresAt, extend from current expiresAt.
  // If expired or legacy (expiresAt is null), calculate new expiration from renewal date (now).
  const baseDate =
    existingEnd && !isNaN(existingEnd.getTime()) && existingEnd.getTime() > now.getTime()
      ? existingEnd
      : now;

  return {
    startDate: existingStart && !isNaN(existingStart.getTime()) ? existingStart : now,
    expiresAt: addDays(baseDate, renewalDays),
    renewalDays,
  };
}
