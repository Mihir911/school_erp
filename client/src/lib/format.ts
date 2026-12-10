const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

export function formatDate(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return dateFormatter.format(date);
}

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCurrency(value: string | number): string {
  const amount = typeof value === "string" ? Number(value) : value;

  if (!Number.isFinite(amount)) {
    return "—";
  }

  return `Rs. ${currencyFormatter.format(amount)}`;
}

const monthFormatter = new Intl.DateTimeFormat("en-IN", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const shortDateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  timeZone: "UTC",
});

const shortMonthFormatter = new Intl.DateTimeFormat("en-IN", {
  month: "short",
  timeZone: "UTC",
});

export function formatMonth(value: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(value);

  if (!match) return "—";

  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, 1),
  );

  return monthFormatter.format(date);
}

export function formatShortDate(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return shortDateFormatter.format(date);
}

export function formatShortMonth(value: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(value);

  if (!match) return "—";

  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, 1),
  );

  return shortMonthFormatter.format(date);
}

export function todayDateValue(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
}

export function currentMonthValue(): string {
  return todayDateValue().slice(0, 7);
}

export function studentName(student: {
  firstName: string;
  lastName: string;
}): string {
  return `${student.firstName} ${student.lastName}`.trim();
}
