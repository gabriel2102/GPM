export function formatCurrency(value?: number | null) {
  if (value === null || value === undefined) {
    return "-";
  }

  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(value?: string | null) {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("es-CL", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatRelativeTime(value?: string | null, now: Date = new Date()) {
  if (!value) {
    return "-";
  }

  const target = new Date(value);
  const diffMs = now.getTime() - target.getTime();
  const diffSec = Math.round(diffMs / 1000);

  if (Math.abs(diffSec) < 60) {
    return "hace instantes";
  }

  const diffMin = Math.round(diffSec / 60);
  if (Math.abs(diffMin) < 60) {
    return `hace ${diffMin} min`;
  }

  const diffHour = Math.round(diffMin / 60);
  if (Math.abs(diffHour) < 24) {
    return `hace ${diffHour} h`;
  }

  const diffDay = Math.round(diffHour / 24);
  if (Math.abs(diffDay) < 30) {
    return `hace ${diffDay} d`;
  }

  return formatDate(value);
}

export function discountPercent(
  normalPrice?: number | null,
  promoPrice?: number | null,
) {
  if (!normalPrice || !promoPrice || promoPrice >= normalPrice) {
    return null;
  }
  return Math.round((1 - promoPrice / normalPrice) * 100);
}

export function relativeStateLabel(value: string) {
  switch (value) {
    case "available":
      return "Disponible";
    case "unavailable":
      return "Sin stock";
    case "unknown":
      return "Sin dato";
    case "completed":
      return "Completado";
    case "partial":
      return "Parcial";
    case "failed":
      return "Fallido";
    case "running":
      return "En curso";
    case "pending":
      return "Pendiente";
    default:
      return value;
  }
}
