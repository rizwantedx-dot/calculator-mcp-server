import periods from "./data/periods.json" with { type: "json" };
import routes from "./data/boats.json" with { type: "json" };
import zips from "./data/zips.json" with { type: "json" };
import fresh from "./data/freshness.json" with { type: "json" };
export { periods, routes, fresh };
export const zipAreas: Record<string, string[]> = zips;
export const ohioRange =
  periods[0].from + " through " + periods[periods.length - 1].through;
const cities = [...new Set(routes.flatMap((r) => r.route.split("-to-")))];
export const cityName = (slug: string) => {
  const parts = slug.split("-");
  const state = parts.pop()!.toUpperCase();
  return (
    parts.map((w) => w[0].toUpperCase() + w.slice(1)).join(" ") +
    (slug === "lake-havasu-az" ? " City" : "") +
    ", " +
    state
  );
};
export const destinations: Record<string, string[]> = {};
for (const { route } of routes) {
  const [from, to] = route.split("-to-");
  (destinations[cityName(from)] ??= []).push(cityName(to));
}
export function findCity(value: string) {
  const key = value
    .toLowerCase()
    .replace(/[^a-z]+/g, "-")
    .replace(/^-|-$/g, "")
    .replace("lake-havasu-city", "lake-havasu");
  return cities.find((c) => c === key || c.slice(0, -3) === key);
}
export const metroLabel = new Date(
  fresh.metroMonth + "-01T12:00:00Z",
).toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
