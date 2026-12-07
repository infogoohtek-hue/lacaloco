"use client";

import { Camera, Check, CircleCheck, MapPinPlus, Send } from "lucide-react";
import Image from "next/image";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { labels, submissionStatus, type Submission, type SubmissionKind } from "@/lib/app-model";
import type { Venue } from "@/lib/catalog";
import { budgets, foods } from "@/lib/quiz";
import { Back, displayDay, Empty, Intro, type RunAction } from "./common";

async function jpeg(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 12_000_000) {
    throw new Error("Chọn ảnh JPG, PNG hoặc WebP tối đa 12 MB.");
  }
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) { bitmap.close(); throw new Error("Không đọc được ảnh."); }
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.78);
}

export function SubmissionView({ kind, selected, venues, submissions, run, busy, onBack }: {
  kind: SubmissionKind; selected: string; venues: Venue[]; submissions: Submission[];
  run: RunAction; busy: boolean; onBack: () => void;
}) {
  const [categories, setCategories] = useState<string[]>([]);
  const [budget, setBudget] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);
  const create = kind === "venue";
  const review = kind === "review";
  const recent = submissions.filter((item) => item.kind === kind);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = event.currentTarget;
    const payload = new FormData(form);
    const value = (key: string) => String(payload.get(key) ?? "").trim();
    const venue = create ? null : value("venue");
    const venueName = venues.find((item) => item.id === venue)?.name ?? "";
    const title = create ? value("title") : venueName;
    const category = categories.join(", ");
    const price = create ? budget : value("price");
    if (create && (!category || !price)) {
      setError("Chọn ít nhất một loại món và mức giá cho quán.");
      return;
    }
    setProcessing(true);
    try {
      const photo = image ? await jpeg(image) : null;
      if (photo && photo.length > 700_000) throw new Error("Ảnh sau khi nén vẫn quá lớn. Hãy chọn ảnh nhỏ hơn.");
      const success = await run({
        type: "submit", kind, venue, title, address: value("address"), area: value("area"), category, price,
        detail: value("detail"), opens: value("opens"), closes: value("closes"), source: value("source"),
        rating: review ? Number(value("rating")) : null, image: photo,
      }, "Đã gửi cho quản trị viên duyệt.");
      if (success) {
        form.reset();
        setImage(null);
        setCategories([]);
        setBudget("");
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "Không xử lý được ảnh.");
    } finally {
      setProcessing(false);
    }
  }

  return (
    <section className="inner-view">
      <Back onClick={onBack} />
      <Intro tag={create ? "Đóng góp quán" : "Ghi chú của bạn"} title={create ? "Thêm quán chưa có trên app" : labels[kind]}>
        <p>{create ? "Gửi thông tin để quản trị viên duyệt và thêm quán vào danh mục chung." : review ? "Kể lại trải nghiệm ở quán. Review sẽ hiển thị sau khi được duyệt." : "Gửi thông tin mới để cập nhật danh mục chung."}</p>
      </Intro>
      <form className="panel form-card" onSubmit={submit}>
        <fieldset disabled={busy || processing}>
          {create ? <>
            <label>Tên quán <input className="field" name="title" maxLength={140} placeholder="Tên trên bảng hiệu hoặc Google Maps" required /></label>
            <label>Địa chỉ <input className="field" name="address" maxLength={240} placeholder="Số nhà, đường, phường" required /></label>
            <label>Khu vực tại TP.HCM <input className="field" name="area" maxLength={100} placeholder="Ví dụ: Bình Thạnh, Thủ Đức" required /></label>
            <fieldset className="choice-field"><legend>Quán bán món gì?</legend><div className="choice-chips">
              {foods.map((food) => <button type="button" key={food} className="filter-chip" aria-pressed={categories.includes(food)} onClick={() => setCategories(categories.includes(food) ? categories.filter((item) => item !== food) : [...categories, food])}>{food}</button>)}
            </div></fieldset>
            <label>Một người thường trả <select className="field" value={budget} onChange={(event) => setBudget(event.target.value)} required>
              <option value="">Chọn khoảng giá</option>{budgets.map((item) => <option key={item}>{item}</option>)}
            </select></label>
          </> : <label>Quán <select className="field" name="venue" defaultValue={selected} required>
            <option value="">Chọn quán</option>{venues.map((venue) => <option key={venue.id} value={venue.id}>{venue.name}</option>)}
          </select></label>}
          {review && <label>Điểm đánh giá <select className="field" name="rating" defaultValue="" required>
            <option value="">Chọn số sao</option>{[5, 4, 3, 2, 1].map((stars) => <option key={stars} value={stars}>{stars} sao</option>)}
          </select></label>}
          {kind === "price" && <label>Mức giá mới <input className="field" name="price" maxLength={80} placeholder="Ví dụ 40k–75k/người" required /></label>}
          {(create || kind === "status") && <div className="form-pair">
            <label>Giờ mở <input className="field" name="opens" type="time" /></label>
            <label>Giờ đóng <input className="field" name="closes" type="time" /></label>
          </div>}
          <label>Link nguồn (nếu có) <input className="field" name="source" type="url" maxLength={500} placeholder="https://…" /></label>
          <label className="upload-field"><Camera size={20} /> <span>{image?.name || "Ảnh quán hoặc ảnh menu (tùy chọn)"}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setImage(event.target.files?.[0] ?? null)} /></label>
          <label>{create ? "Vì sao bạn giới thiệu quán này?" : "Thông tin bạn muốn gửi"}
            <textarea className="field" name="detail" maxLength={1200} rows={4} required={review || kind === "status"} placeholder={review ? "Bạn đã thử món gì và thấy thế nào?" : "Thêm thông tin để người khác dễ kiểm tra."} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <Button type="submit" className="brand-button"><Send size={17} /> {processing ? "Đang lưu…" : "Lưu để duyệt"}</Button>
        </fieldset>
      </form>
      <section className="submission-list">
        <h2 className="display-title">{create ? "Quán bạn đã gửi" : "Nội dung bạn đã gửi"}</h2>
        {recent.length ? recent.map((item) => <div className="panel submission-row" key={item.id}><div><strong>{item.title}</strong><p className="muted small">{displayDay(item.date)}</p></div>
          <span className={item.status === "approved" ? "pill pill-mint" : "pill"}>{submissionStatus[item.status]}</span></div>)
          : <Empty title="Chưa có nội dung đã gửi" icon={<MapPinPlus size={28} />} />}
      </section>
    </section>
  );
}

export function ModerationView({ items, run, onBack }: { items: Submission[]; run: RunAction; onBack: () => void }) {
  return <section className="inner-view"><Back onClick={onBack} /><Intro tag="Bản demo" title="Duyệt đóng góp"><p>Thử kiểm tra và duyệt nội dung bạn đã lưu. Kết quả xuất hiện trong danh mục của tài khoản này.</p></Intro>
    {items.length ? <div className="stack">{items.map((item) => <article className="panel moderation-item" key={item.id}>
      <p className="kicker">{labels[item.kind]} · {displayDay(item.date)}</p><h2 className="display-title">{item.title}</h2>
      <p>{[item.address, item.category, item.price, item.opens && `${item.opens}–${item.closes}`, item.rating && `${item.rating}/5`].filter(Boolean).join(" · ")}</p>
      {item.detail && <p>{item.detail}</p>}
      <div className="action-row">
        {item.source && <a className="text-link" href={item.source} target="_blank" rel="noreferrer">Xem nguồn</a>}
      </div>
      {item.image && <details>
        <summary>Xem ảnh</summary>
        <div className="photo-grid"><Image src={item.image} alt={`Ảnh đóng góp · ${item.title}`} width={340} height={220} unoptimized /></div>
      </details>}
      <div className="action-row"><Button className="brand-button" onClick={() => run({ type: "moderate", id: item.id, decision: "approved" }, "Đã duyệt và cộng điểm.")}><Check size={17} /> Duyệt</Button>
        <Button className="soft-button" onClick={() => run({ type: "moderate", id: item.id, decision: "rejected" }, "Đã từ chối nội dung.")}>Từ chối</Button></div>
    </article>)}</div> : <Empty title="Đã xem hết hàng chờ" icon={<CircleCheck size={28} />} />}</section>;
}
