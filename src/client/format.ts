export const formatPercent = (value: number) => `${Math.round(value)}%`;

export const formatTime = (value: string) => new Intl.DateTimeFormat("en", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit"
}).format(new Date(value));

export const formatDate = (value: string) => new Intl.DateTimeFormat("en", {
  day: "2-digit",
  month: "short",
  year: "numeric"
}).format(new Date(value));

export const shortDigest = (value: string | null) => value ? `${value.slice(0, 12)}…${value.slice(-8)}` : "Unavailable";

export const titleCase = (value: string) => value.split("-").map((word) => word[0]?.toUpperCase() + word.slice(1)).join(" ");
