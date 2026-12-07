import type { VenueAvatarId } from "./venue-avatars";

export const catalogDate = "01/12/2026";
export const defaultArea = "Bình Thạnh";
export const referenceLocation = "Thạnh Mỹ Tây, Bình Thạnh";

export type Venue = {
  id: string;
  name: string;
  kind: string;
  address: string;
  area?: string;
  image?: string;
  avatar?: VenueAvatarId;
  distance: number | null;
  price: string;
  rating: number | null;
  hours: string;
  phone?: string;
  mapId?: string;
  sourceUrl?: string;
  opens?: string;
  closes?: string;
  updatedAt?: string;
  community?: boolean;
};

// Name | cuisine | metres | price tier or range | Google rating | hours | address | phone | Google place ID
const catalogRows = `BoM Cafe Dessert|Cà phê, bánh Hàn|480|2|5.0|24:00|65 Nguyễn Gia Trí, Thạnh Mỹ Tây|0326060710|ChIJ2Zt4YwApdTER7nBqjuJy8lI
Nagi Sushi|Sushi, sashimi|280|3|4.9|22:00|104 D5, Thạnh Mỹ Tây|0909810249|ChIJcxunmskpdTERrFSoWWmEGj4
Mr.Saigon Kitchen & Drinks|Món Việt, nhà hàng|490|2|4.9|23:00|36/41A Nguyễn Gia Trí|0941996994|ChIJjUHlAR0pdTERGegUPBaNU1g
Kẻng BBQ – Lẩu Nướng|Lẩu nướng|280|1|4.9|23:00|390 Xô Viết Nghệ Tĩnh|0868228848|ChIJfwLxSQApdTERZ4xiAt5uDHE
Bợm Sushi – Izakaya|Sushi, sashimi|380|2|4.9|22:00|Hẻm 69/30 Nguyễn Gia Trí|0938395617|ChIJTRBussUndTERV4EZhfETcPI
Pizza Hut Nguyễn Gia Trí|Pizza|330|2|4.9|22:00|164A–166 Nguyễn Gia Trí|19001822|ChIJPXzMU4IpdTERjuxhdlrkHxk
Lành Vị Quán|Tàu hủ đá, flan|260||4.9|23:30|157/22 Nguyễn Gia Trí|0909890511|ChIJ34VPf34pdTERjTAQbfQzWyI
Ốc Dì Toàn|Ốc, hải sản|460|150k–250k|4.8|22:00|69/1/1 Nguyễn Gia Trí, Thạnh Mỹ Tây|0336030090|ChIJ_dwjLv8pdTERhkSTIN3fIwI
Bún Thái A Tùng|Bún Thái|510|2|4.8|24 giờ|51 Nguyễn Gia Trí|0357354548|ChIJH-1pae0pdTERsMaXUFpf0X8
Cơm Tấm Khoa|Cơm tấm|550|40k–89k|4.8|03:00|29A Nguyễn Gia Trí||ChIJQz-qRgApdTERmQ7bpvqByZs
Thuận Ký – Cơm Phủ Trứng|Cơm phủ trứng, món xào|500|75k–120k|4.8|22:00|168/38D Nguyễn Gia Trí|0399437883|ChIJodAVP0ApdTERfiqaWvWddNQ
ToToCha|Tiệm bánh|370|12k–60k|4.8|23:00|130 Nguyễn Gia Trí|0933856898|ChIJh6PcSgUpdTER5Hx6ta99C4Q
Bơ by Butterman|Bánh ngọt|390|2|4.8|22:00|112 Nguyễn Gia Trí|0902967005|ChIJ5SYtm5gpdTERWASA4sh6JM4
A PLACE cafe|Cà phê học bài|80|30k–35k|4.7|23:30|35/7 D5, Thạnh Mỹ Tây|0938509915|ChIJF006eyYpdTERQI9RVGfLXYo
Buffet Hàn Quốc Quán|Buffet nướng Hàn|690|1|4.7|22:00|300–302 Nguyễn Gia Trí, KDC Cầu Kinh|0902609169|ChIJKYfW31QpdTERaxFi4mKcEl4
Ốc Củ Hành|Ốc, quán nhậu|130|2|4.7|04:00|42/36 Ung Văn Khiêm, Thạnh Mỹ Tây|0365439592|ChIJ07TuKAApdTERCNJu94G1h7w
Cơm Tấm Hậu (CN5)|Cơm tấm|530|2|4.7|00:59|48 Nguyễn Gia Trí|0904089692|ChIJudc6ZwApdTERhLhs-9DOi2g
Bánh Mì Chim Chạy|Bánh mì|410|2|4.7|24:00|97 Nguyễn Gia Trí|0901845545|ChIJ_3OSYAApdTERSHw0LjIMcdo
Mì Cay Sasin (72 NGT)|Mì cay Hàn|500|2|4.7|22:00|72 Nguyễn Gia Trí|0328940022|ChIJg7CS-RYpdTERneUXXN3tDK8
ChongShi Wonton|Hoành thánh, món Hoa|530|2|4.7|23:00|56–57 Nguyễn Gia Trí|0918387091|ChIJR7Mp8YQpdTERGkY6n2CAJKU
Ơ Bistro|Steak, pasta|400|2|4.7|22:00|218 D5|0866555157|ChIJJb88zbgpdTERSpUxyX82TN8
Quán Pong|Ăn vặt Phan Rang|550|2|4.7|22:00|168/73 Nguyễn Gia Trí|0979176466|ChIJa2oMlKModTERmWwhKvSR2NQ
Tiệm Nướng Trên Lầu|Nướng|440|2|4.6|22:30|168/35 Nguyễn Gia Trí|0765132777|ChIJx4zWKBcpdTERjTrpkLpTCB4
Bonchon|Gà rán Hàn, món Hàn|340|2|4.6|22:00|152 Nguyễn Gia Trí|0857630466|ChIJZ64_UY8pdTERKuIJuVWZuIY
Xô Cajun|Hải sản sốt cajun|580|2|4.6|21:30|36/3A Nguyễn Gia Trí|0835100800|ChIJk3taPEApdTERsBKzDpKCavA
Spicy Box D2|Buffet lẩu, tokbokki|580|100k–150k|4.6|22:00|36/3B Nguyễn Gia Trí|0865501968|ChIJo0UkTf4pdTERxNtPFMt0pYs
Cô Thanh – Chè sầu kem bơ|Chè, kem bơ|910||4.6|22:00|152 2A Nguyễn Văn Thương|0862593968|ChIJaUNbkggpdTERIDHnVC5YJyY
Bún Bò Huế Đông Ba|Bún bò Huế, bò kho|360|25k–45k|4.5|24:00|140 Nguyễn Gia Trí, Thạnh Mỹ Tây|0972070883|ChIJ37wK9oUpdTERQKXp0SWT8h8
Ramen Kimura|Ramen Nhật|270|79k–137k|4.5|22:00|Hẻm 213/11 Nguyễn Gia Trí, Thạnh Mỹ Tây|02873001465|ChIJBfqMlTEpdTER4TjQYlH5YEI
Bún Bò – Bò Kho Niêu Cô Hai|Bún bò, bò kho|380|2|4.5|24 giờ|118 Nguyễn Gia Trí|0777722998|ChIJ2VaMAgApdTERgod3jC68Og4
Matsuya|Cơm bò, ramen Nhật|420|39k–139k|4.5|24 giờ|89–91 Nguyễn Gia Trí|0931872102|ChIJE_jCTAApdTERgQV1JIr0IX8
Tiệm cà phê Xứ Nam Kỳ|Cà phê sách, món Việt|60|40k–60k|4.4|23:00|24A D5, Thạnh Mỹ Tây|0967412486|ChIJidbPPaModTERD2nfBfg5Me0
Lẩu Chay Diệu Thiện|Lẩu chay, món chay|360|2|4.4|22:30|168/3 Nguyễn Gia Trí, Thạnh Mỹ Tây|0357876090|ChIJnzbFfr8pdTER6Ffa7oHSb6E
Hẻm Kitchen (Bếp Hẻm)|Món Thái, món Việt|180|2|4.4|21:00|157/36 Nguyễn Gia Trí|0934972727|ChIJFQZFHyYpdTERnsPdW9om9zQ
Tiệm Bé Bứ|Lẩu, nướng|480|1|4.4|22:30|29/2H Nguyễn Gia Trí|0333346718|ChIJDyp_CgApdTER7_SBcpSBUEc
Chè Thái Biển Ngọc|Chè, trà sữa, kem|790|15k–25k|4.3|22:30|1/3 Võ Oanh, Thạnh Mỹ Tây|0915548687|ChIJWR3V8qModTERsnTRRb2HKSM
The B6|Món Hàn, cà ri|220|60k–150k|4.3|22:00|Nguyễn Gia Trí|0816992886|ChIJiXdz98ApdTERqiKz-7BXjVk
Crane Tea|Trà, trà sữa|540|2|4.3|22:30|168/42C Nguyễn Gia Trí|0901202077|ChIJe5mPskQpdTERwFHDBwf1of8
Katee Coffee|Cà phê, nước ép|430|45k–80k|4.3|24:00|Căn 001, 208 Nguyễn Gia Trí|0902803056|ChIJTUcLEmspdTERLXOmuvKp9VE
Fukatsu Japanese Noodles|Ramen, udon|140|2|4.2|21:30|45D/5 D5, Thạnh Mỹ Tây|0844031008|ChIJW7jrIUEpdTERMh7EyWk0KjM
Hủ Tiếu Thái Lan Pi Thai|Hủ tiếu Thái|570|2|4.2|22:30|17 Nguyễn Gia Trí|02835354517|ChIJ_RcuPdopdTERCVN6oJfvQc4
Cơm Niêu Việt 36D2|Cơm nhà, cơm niêu|570|2|4.2|21:00|36 Nguyễn Gia Trí|0971917733|ChIJdTJ6jaModTER6FVtmZs7keE
Gua Bao|Món Đài Loan|760|2|4.2|23:00|294/60 Xô Viết Nghệ Tĩnh|0399776971|ChIJNUf7UAApdTERfMXTej8CAjI
The Pizza Company|Pizza|300|2|4.2|22:00|183 Nguyễn Gia Trí|19006066|ChIJEWyTa6QodTERTjcHFwiiy_Y
Góc Thái|Món Thái|440|2|4.1|23:00|208 Nguyễn Gia Trí|0385420052|ChIJf8dwKwApdTERJ5_N3QfMfNI
Bún Bò Gốc Huế O Huệ 2|Bún bò, mì Quảng|350|2|4.1|23:00|69/38/3 Nguyễn Gia Trí||ChIJS3ffdmcpdTERshTBv99lSwc
Đệ Nhất Gà Nướng|Cơm gà nướng|540|175k–269k|4.1|21:30|46 Nguyễn Gia Trí|02888899199|ChIJqYJvU5ApdTERMd_v8Qo8I5U
Cheese Pasta|Mì Ý, steak bình dân|510|2|4.1|21:30|36/70 Nguyễn Gia Trí|0906364631|ChIJkQn1u7cudTERKMHtIjkMkiI
Ốc Trứng Muối 21|Ốc, hải sản|650|1|4.1|23:00|295 Nguyễn Gia Trí, KDC Cầu Kinh|0707003536|ChIJAU3b8gMpdTERg85q2A2hA1U
Bingsu D2|Bingsu|430||4.1|24:00|69/2/2 Nguyễn Gia Trí|0944499676|ChIJ687tDDIpdTERwvUqYzunIAY
Phở Gà Madam Thảo|Phở gà, bánh mì, xôi|260|2|4.0|21:00|157/20 Nguyễn Gia Trí|0348489559|ChIJ1ZT9fAIvdTERj9w2nQ9U6nU
Dookki|Buffet tokbokki|340|2|4.0|22:00|139 Nguyễn Gia Trí|02862873450|ChIJPaWHTQApdTERS9dIqkTAye4
Mì Cay Ha Se Yo|Mì cay Hàn|400|2|4.0|22:00|99 Nguyễn Gia Trí|0986319561|ChIJne3KUiApdTER87GxZINCGH8
Bánh Tráng TUTA|Bánh tráng|380|2|4.0|24:00|122 Nguyễn Gia Trí|0969319316|ChIJ2R6K2-EpdTER3W0sHRs0wLw
Bánh Mì PewPew|Bánh mì, xôi|200|32k–59k|3.9|21:00–23:00 (chưa rõ)|84 D5, Thạnh Mỹ Tây|0931168178|ChIJ3d6tXD0pdTERrnBvgNgpigg
Bún Bò Hoa Lâm số 1|Bún bò Huế|330|35k–60k|3.9|21:30|69/54 Nguyễn Gia Trí|0907526499|ChIJK6FACn0pdTERs51nYltKR3s
Lẩu Băng Chuyền Osaka.O|Lẩu băng chuyền (buffet)|360|260k–300k|3.9|22:00|125–127 Nguyễn Gia Trí|0828956839|ChIJXfeOuKModTERcBg6b6C9WQo
Lẩu 69K Hồ Gia|Lẩu|440|2|3.9|24:00|208 Nguyễn Gia Trí|0935664665|ChIJ1zO4LgApdTERJKseJC0H_S4
Mì Cay Seoul|Mì cay Hàn|340|50k–99k|3.9|22:00|156 Nguyễn Gia Trí|0945888156|ChIJLwJCEYopdTEROvjBBlQU5-w
Bún Đậu Cô Say|Bún đậu mắm tôm|360|37k–65k|3.8|22:00|69 Nguyễn Gia Trí, Thạnh Mỹ Tây|0927777686|ChIJC2Q2_2MpdTERCrUkBURWM5k
Busan Korean Food|Món Hàn|450|2|3.8|21:00|92 Nguyễn Gia Trí, Thạnh Mỹ Tây|0815999238|ChIJwzE2N38pdTER8rGUNOMvmTo
Chả Lụi Thị|Chả lụi, chả ram|370|40k–75k|3.8|23:00|69/34 Nguyễn Gia Trí|0964851807|ChIJ2TOQB5MpdTERT2zZT6WzzCU
Cù Lao – Ẩm thực miền Trung|Món miền Trung|570|2|3.8|22:00|21 Nguyễn Gia Trí|0982031303|ChIJ11L_yQQpdTER_gIVvcJJTZk
Hủ Tiếu Thành Đạt|Hủ tiếu Nam Vang|340|50k–60k|3.7|24 giờ|168A Nguyễn Gia Trí|0977479094|ChIJOY18yu8pdTERlim3K8BiC60
Tous les Jours|Bánh mì, bánh ngọt|330|40k–100k|3.5|22:00|162 Nguyễn Gia Trí|02836208838|ChIJ65CTkqModTER5fqj03s2adY
Phúc Long|Trà sữa, cà phê|310|2|3.2|22:30|173 Nguyễn Gia Trí|02871001968|ChIJGwqUtG8pdTERznFlHA8k7ug
Nhàn Chay|Cơm, bún chay|340|2|4.6|17:00|69/2/33 Nguyễn Gia Trí, Thạnh Mỹ Tây||ChIJW7I4cqkpdTER8QkxraRT6fU
Cơm Gà Xối Mỡ Út Minh|Cơm gà, cơm phần|580|30k–50k|4.5|19:00|Số 1, Lô A3 Nguyễn Gia Trí|0906348837|ChIJ_2mi0eIpdTERqTGeZhuc0Ec
Cơm Tấm Bin Bin|Cơm tấm, cơm phần|580|35k–70k|4.4|15:00|36/42 Nguyễn Gia Trí||ChIJmf1JOCkpdTERtfXBS0VIdK8
Chè – Bánh Chisu|Chè, bánh|170|30k–50k|4.4|Lịch nghỉ chưa rõ|157/13/43A Nguyễn Gia Trí|0916788860|ChIJZ-eevqIpdTERfZNRMY8jhO0
Bánh Mì Huy Mập (CN3)|Bánh mì|570|28k–40k|4.2|19:30|36/3 Nguyễn Gia Trí||ChIJtXfyjnApdTERyuVslSRzDP8
Biu Food|Ăn vặt, burger, xiên chiên||5k–50k||Không còn trên Google Maps|||`;

export function normalize(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").replaceAll("đ", "d");
}

export const seedVenues: Venue[] = catalogRows.split("\n").map((line) => {
  const [name, kind, distance, price, rating, hours, address, phone, mapId] = line.split("|");
  return {
    id: normalize(name).replace(/[^a-z0-9]+/g, "-").replace(/-$/, ""),
    name, kind, address, distance: distance ? Number(distance) : null,
    price: /^[123]$/.test(price) ? "₫".repeat(Number(price)) : price,
    rating: rating ? Number(rating) : null,
    hours, phone, mapId,
    closes: /^\d\d:\d\d$/.test(hours) ? hours : undefined,
  };
});

export function mapsUrl(venue: Venue) {
  const query = new URLSearchParams({ api: "1", query: [venue.name, venue.address, "Hồ Chí Minh"].filter(Boolean).join(", ") });
  if (venue.mapId) query.set("query_place_id", venue.mapId);
  return `https://www.google.com/maps/search/?${query}`;
}

export function priceValue(price: string) {
  if (!price) return null;
  if (price.startsWith("₫")) return price.length * 55;
  const amount = price.match(/\d+/g)?.map(Number);
  return amount?.length ? amount.reduce((sum, value) => sum + value, 0) / amount.length : null;
}

export function clockMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function venueHours(venue: Venue, time: string) {
  if (venue.hours === "24 giờ") return "24 giờ";
  if (!venue.closes) return venue.hours || "Chưa có giờ mở";
  const end = clockMinutes(venue.closes);
  const current = clockMinutes(time);
  if (!venue.opens) {
    if (end >= 360 && current >= end) return "Qua giờ đóng tham khảo";
    return `Đến ${venue.closes} · tham khảo`;
  }
  const start = clockMinutes(venue.opens);
  const inRange = start < end ? start <= current && current < end : current >= start || current < end;
  return inRange ? `Đang mở · đến ${venue.closes}` : `Đã đóng · mở ${venue.opens}`;
}
