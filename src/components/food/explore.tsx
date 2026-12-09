"use client";

import { useMemo, useState, type FormEvent } from "react";
import { ChevronDown, Crown, MapPin, Plus, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatVietnamDay, freeSearchLimit, type Viewer } from "@/lib/app-model";
import { clockMinutes, normalize, priceValue, referenceLocation, venueHours, type Venue } from "@/lib/catalog";
import { quizScore } from "@/lib/quiz";
import { Brand, distanceLabel, Empty, type RunAction, VenueList } from "./common";

type SortBy = "taste" | "nearby" | "price-up" | "price-down" | "rating" | "confidence";
type Meal = "lunch" | "dinner" | "";

function queryMatches(venue: Venue, query: string) {
  let terms = query;
  try {
    const url = new URL(query);
    const host = url.hostname.toLowerCase();
    if (host === "google.com" || host === "www.google.com" || host === "maps.google.com") {
      if (venue.mapId && url.searchParams.get("query_place_id") === venue.mapId) return true;
      terms = url.searchParams.get("query") || url.searchParams.get("q") || decodeURIComponent(url.pathname.split("/place/")[1]?.split("/")[0] ?? "").replaceAll("+", " ");
      if (!terms) return false;
    } else {
      return Boolean(venue.sourceUrl && new URL(venue.sourceUrl).origin === url.origin && new URL(venue.sourceUrl).pathname === url.pathname);
    }
  } catch {
    // Plain text searches match each word across the title, cuisine and address.
  }
  const haystack = normalize(`${venue.name} ${venue.kind} ${venue.address} ${venue.area ?? ""}`);
  return normalize(terms).split(/[\s,]+/).every((word) => haystack.includes(word));
}

function likelyOpen(venue: Venue, clock: string) {
  if (venue.opens || venue.hours === "24 giờ") return /Đang mở|24 giờ/.test(venueHours(venue, clock));
  if (!venue.closes) return false;
  const time = clockMinutes(clock);
  const end = clockMinutes(venue.closes);
  return end >= 360 ? time >= 540 && time < end : time >= 1020 || time < end;
}

export function Explore({ venues, viewer, remaining, clock, run, onOpen, onSave, onQuiz, onContribute, onMembership, onLocation }: {
  venues: Venue[]; viewer: Viewer; remaining: number; clock: string; run: RunAction;
  onOpen: (id: string) => void; onSave: (id: string) => void; onQuiz: () => void;
  onContribute: () => void; onMembership: () => void; onLocation: () => void;
}) {
  const [entry, setEntry] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortBy>("taste");
  const [radius, setRadius] = useState<number | null>(null);
  const [area, setArea] = useState("");
  const [openOnly, setOpenOnly] = useState(false);
  const [meal, setMeal] = useState<Meal>("");
  const [limit, setLimit] = useState(18);

  const areas = [...new Map(venues.flatMap(({ area }) => area ? [[normalize(area), area] as const] : [])).entries()]
    .sort((first, second) => first[1].localeCompare(second[1], "vi"));
  const ranked = useMemo(() => [...venues].sort((a, b) => quizScore(b, viewer.answers ?? []) - quizScore(a, viewer.answers ?? [])), [venues, viewer.answers]);
  const filtered = useMemo(() => {
    const results = ranked.filter((venue) => {
      if (area && normalize(venue.area ?? "") !== area) return false;
      if (query && !queryMatches(venue, query)) return false;
      if (radius !== null && (venue.distance === null || venue.distance > radius)) return false;
      if (openOnly && !likelyOpen(venue, clock)) return false;
      if (meal === "lunch") {
        const price = priceValue(venue.price);
        if (price === null || price > 85 || !/com|bun|pho|mi|lau|banh mi/.test(normalize(venue.kind))) return false;
      }
      if (meal === "dinner" && !/lau|nuong|pizza|steak|sushi|nha hang/.test(normalize(venue.kind))) return false;
      return true;
    });
    return results.sort((a, b) => {
      if (sort === "nearby") return (a.distance ?? Infinity) - (b.distance ?? Infinity);
      if (sort === "rating") return (b.rating ?? 0) - (a.rating ?? 0);
      if (sort === "confidence") return Number(Boolean(b.opens && b.closes)) - Number(Boolean(a.opens && a.closes)) || Number(Boolean(b.mapId)) - Number(Boolean(a.mapId));
      if (sort === "price-up" || sort === "price-down") {
        const first = priceValue(a.price);
        const second = priceValue(b.price);
        if (first === null || second === null) return Number(first === null) - Number(second === null);
        return sort === "price-up" ? first - second : second - first;
      }
      return 0;
    });
  }, [ranked, query, area, radius, openOnly, clock, meal, sort]);

  async function search(event: FormEvent) {
    event.preventDefault();
    const value = entry.trim();
    if (!value) {
      setQuery("");
      return;
    }
    if (!viewer.plus && !remaining && viewer.searchDay === formatVietnamDay(new Date())) {
      onMembership();
      return;
    }
    if (await run({ type: "search", query: value })) {
      setQuery(value);
      setLimit(18);
    }
  }

  function shake() {
    if (!viewer.plus) {
      onMembership();
      return;
    }
    const options = filtered.filter((venue) => !venue.hours.startsWith("Không còn")).slice(0, 12);
    const pick = options[Math.floor(Math.random() * options.length)];
    if (pick) onOpen(pick.id);
  }

  const rangeOptions = [300, 500, 1000, 2000, 5000, null];
  const cards = { saved: viewer.saved, clock, onOpen, onSave };

  return (
    <div className="explore">
      <section className="explore-hero rays">
        <div className="explore-heading">
          <div><h1><Brand /></h1><p>Biết quán có đáng ghé, <strong>trước khi đi.</strong></p></div>
          <Button className="shake-button" onClick={shake} aria-label="Lắc ra quán Plus">
            <Crown size={21} /> <span>Lắc ra quán</span><small>PLUS</small>
          </Button>
        </div>
        <form role="search" className="search-form" onSubmit={search}>
          <span className="search-input"><Search aria-hidden="true" size={20} /><input value={entry} onChange={(event) => setEntry(event.target.value)} type="search" aria-label="Tìm quán" maxLength={500} placeholder="Tên quán, món, hoặc dán link TikTok / Maps" /></span>
          <Button type="submit" className="dark-button">Tìm</Button>
        </form>
        <p className="quota-line">
          {viewer.plus ? "Gói Plus · Tìm quán không giới hạn." : `Gói Free · Còn ${remaining}/${freeSearchLimit} lượt tìm hôm nay. Lọc và sắp xếp không tính lượt.`}
          {!viewer.plus && <button type="button" className="text-link" onClick={onMembership}>Xem gói Plus</button>}
        </p>
      </section>

      <section className="filters" aria-label="Bộ lọc quán">
        <div className="filter-top">
          <label className="sort-label" htmlFor="sort">Sắp xếp</label>
          <div className="select-wrap"><select id="sort" className="field" value={sort} onChange={(event) => { setSort(event.target.value as SortBy); setLimit(18); }}>
            <option value="taste">Gợi ý cho bạn</option><option value="nearby">Gần điểm tham chiếu nhất</option>
            <option value="price-down">Giá từ cao đến thấp</option><option value="price-up">Giá từ thấp đến cao</option>
            <option value="rating">Điểm Google Maps</option><option value="confidence">Độ uy tín</option>
          </select><ChevronDown size={17} aria-hidden="true" /></div>
          <button className="filter-chip" aria-pressed={openOnly} onClick={() => { setOpenOnly(!openOnly); setLimit(18); }}>Đang mở</button>
        </div>
        <label className="area-filter">Khu vực
          <select className="field" value={area} onChange={(event) => { setArea(event.target.value); setLimit(18); }}>
            <option value="">Toàn TP.HCM</option>
            {areas.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <div className="location-line"><span><MapPin size={17} /> Điểm tham chiếu: {referenceLocation}</span><button className="text-link" onClick={onLocation}>Dùng vị trí thật</button></div>
        <div className="filter-row" role="group" aria-label="Khoảng cách tối đa">
          <span>Trong vòng</span>
          {rangeOptions.map((option) => <button key={option ?? "all"} className="filter-chip" aria-pressed={radius === option} onClick={() => { setRadius(option); setLimit(18); }}>{option === null ? "Bất kỳ" : distanceLabel(option)}</button>)}
        </div>
        <div className="filter-row" role="group" aria-label="Gợi ý theo bữa">
          <span>Theo bữa</span><button className="filter-chip" aria-pressed={meal === "lunch"} onClick={() => { setMeal(meal === "lunch" ? "" : "lunch"); setLimit(18); }}>Trưa nhanh, rẻ</button>
          <button className="filter-chip" aria-pressed={meal === "dinner"} onClick={() => { setMeal(meal === "dinner" ? "" : "dinner"); setLimit(18); }}>Tối thong thả</button>
        </div>
        {openOnly && <p className="muted small">Bộ lọc dựa trên lịch tham khảo. Bạn nên kiểm tra lại với quán trước khi đi.</p>}
      </section>

      {!query && <section className="recommendation panel">
        <div className="section-bar">
          <div><h2 className="kicker"><Sparkles size={17} /> Gợi ý hôm nay cho bạn</h2>
            <p>{viewer.answers ? "Ba quán theo gu ăn uống bạn đã lưu." : "Làm quiz 7 câu để nhận 3 gợi ý quán hợp gu."}</p></div>
          <Button className="brand-button" onClick={onQuiz}>{viewer.answers ? "Xem gu của bạn" : "Làm quiz tìm gu"}</Button>
        </div>
        {viewer.answers && <VenueList venues={ranked.slice(0, 3)} {...cards} />}
      </section>}

      <section className="results">
        <div className="section-bar">
          <h2 className="display-title">{query ? `${filtered.length} kết quả` : `${filtered.length} quán`}</h2>
          <Button className="soft-button" variant="outline" onClick={onContribute}><Plus size={17} /> Thêm quán chưa có</Button>
        </div>
        {query && <p className="search-result-label">Tìm “{query}” <button className="text-link" onClick={() => { setEntry(""); setQuery(""); }}>Xóa tìm kiếm</button></p>}
        {filtered.length ? <VenueList venues={filtered.slice(0, limit)} {...cards} /> : <Empty title="Không tìm thấy quán phù hợp" icon={<Search size={28} />}>
          <p>Thử tên món khác hoặc nới bộ lọc.</p><Button className="soft-button" onClick={() => { setQuery(""); setEntry(""); setRadius(null); setArea(""); setMeal(""); setOpenOnly(false); }}>Đặt lại bộ lọc</Button>
        </Empty>}
        {filtered.length > limit && <div className="load-more"><Button className="soft-button" variant="outline" onClick={() => setLimit(limit + 18)}>Xem thêm quán</Button></div>}
      </section>
    </div>
  );
}
