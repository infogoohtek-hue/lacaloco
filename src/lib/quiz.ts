import { normalize, priceValue, type Venue } from "./catalog";

export const foods = ["Cơm", "Bún, phở, mì", "Bánh mì", "Ốc, hải sản", "Lẩu", "Nướng, BBQ", "Món Hàn", "Món Nhật", "Món Thái", "Món Hoa, Đài", "Âu, Mỹ", "Món chay", "Ăn vặt", "Chè, tráng miệng", "Bánh ngọt", "Cà phê", "Trà sữa"];
export const budgets = ["Dưới 50k", "50k–75k", "75k–100k", "100k–200k", "200k–300k", "300k–500k", "500k–1 triệu"];
const mealTimes = ["Buổi sáng (6–10h)", "Buổi trưa (10h30–14h)", "Chiều, xế (14–17h30)", "Buổi tối (17h30–21h30)", "Ăn khuya (sau 22h30)"];
const companions = ["Một mình", "Nhóm bạn", "Hẹn hò", "Gia đình"];
const amenities = ["Có máy lạnh", "Yên tĩnh, dễ nói chuyện", "Ngồi vỉa hè, bình dân", "Đủ chỗ cho nhóm 5+ người", "Ngồi học, làm việc lâu được"];
const restrictions = ["Ăn chay", "Không ăn hải sản", "Không ăn cay", "Ăn nhạt, ít mặn", "Không bột ngọt", "Không đồ sống, tái", "Không nội tạng"];
const distances = ["Rất gần: đi bộ 3–5 phút (dưới 300 m)", "Đi bộ được (dưới 500 m)", "Dưới 1 km", "Chạy xe khoảng 5 phút (dưới 2 km)", "Chạy xe khoảng 15 phút (dưới 5 km)", "Xa mấy cũng đi"];

export const quizQuestions = [
  { title: "Bạn hay ăn những món nào?", note: "Chọn bao nhiêu cũng được. App ưu tiên quán có các món này.", multiple: true, options: foods },
  { title: "Mỗi bữa bạn thường chi khoảng bao nhiêu?", note: "Tính theo một người.", multiple: false, options: budgets },
  { title: "Bạn hay đi ăn vào khung giờ nào?", note: "Chọn các khung giờ bạn thường đi.", multiple: true, options: mealTimes },
  { title: "Bạn hay đi ăn cùng ai?", note: "Có thể chọn nhiều đáp án.", multiple: true, options: companions },
  { title: "Quán cần có gì để bạn thấy thoải mái?", note: "Chọn các tiện ích bạn ưu tiên.", multiple: true, options: amenities },
  { title: "Bạn kiêng hoặc không ăn được gì?", note: "Để trống nếu bạn không có yêu cầu riêng.", multiple: true, options: restrictions },
  { title: "Bạn chịu đi bao xa cho một bữa ăn?", note: "Khoảng cách tính từ điểm tham chiếu ở Thạnh Mỹ Tây.", multiple: false, options: distances },
];

const foodTerms = [
  /com|xoi/, /bun|pho|mi|ramen|udon|hu tieu|hoanh thanh/, /banh mi/, /oc |^oc|hai san|cajun/,
  /lau|tokbokki/, /nuong|bbq/, /han|tokbokki|mi cay/, /nhat|sushi|ramen|udon|sashimi|izakaya/,
  /thai/, /mon hoa|dai loan|wonton/, /pizza|pasta|steak|burger/, /chay/, /an vat|banh trang/,
  /che|kem|flan|bingsu|tau hu/, /banh ngot|banh han|tiem banh/, /ca phe|cafe|coffee/, /tra sua|toktocha|crane tea/,
];

export function quizScore(venue: Venue, answers: string[][]) {
  const text = normalize(`${venue.name} ${venue.kind}`);
  let score = venue.rating ?? 0;
  for (const food of answers[0] ?? []) {
    if (foodTerms[foods.indexOf(food)]?.test(text)) score += 4;
  }
  const budget = budgets.indexOf(answers[1]?.[0]);
  const cost = priceValue(venue.price);
  if (budget >= 0 && cost !== null) {
    score += (cost <= [50, 75, 100, 200, 300, 500, 1000][budget]) ? 2 : -2;
  }
  const time = answers[2] ?? [];
  if (time.includes(mealTimes[4]) && /^(0[0-5]|2[3-4]):|24 giờ/.test(venue.hours)) score += 2;
  if (time.includes(mealTimes[0]) && /cafe|ca phe|pho|banh mi/.test(text)) score += 1;
  if (time.includes(mealTimes[1]) && /com|bun|pho|hu tieu/.test(text)) score += 1;
  if (time.includes(mealTimes[2]) && /cafe|tra|banh|che/.test(text)) score += 1;
  if (time.includes(mealTimes[3]) && /lau|nuong|nha hang/.test(text)) score += 1;
  if ((answers[3] ?? []).some((value) => value === companions[1] || value === companions[3]) && /nha hang|lau|buffet|nuong/.test(text)) score += 1;
  const preferences = answers[4] ?? [];
  if (preferences.includes(amenities[4]) && /hoc bai|ca phe sach/.test(text)) score += 2;
  if (preferences.includes(amenities[2]) && cost !== null && cost <= 75) score += 1;
  const avoid = answers[5] ?? [];
  if (avoid.includes(restrictions[0]) && !/chay/.test(text)) score -= 30;
  if (avoid.includes(restrictions[1]) && /hai san|sushi|oc |^oc|cajun|sashimi/.test(text)) score -= 18;
  if (avoid.includes(restrictions[2]) && /mi cay/.test(text)) score -= 18;
  if (avoid.includes(restrictions[5]) && /sushi|sashimi/.test(text)) score -= 18;
  const range = distances.indexOf(answers[6]?.[0]);
  if (range >= 0 && range < 5 && (venue.distance ?? Infinity) > [300, 500, 1000, 2000, 5000][range]) score -= 5;
  if (/không còn/.test(venue.hours.toLowerCase())) score -= 50;
  return score;
}
