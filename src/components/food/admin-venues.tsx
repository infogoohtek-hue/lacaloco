"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { ChevronLeft, ChevronRight, MapPinPlus, Save } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { normalize, type Venue } from "@/lib/catalog";
import { venueAvatarIds, venueAvatarLabels } from "@/lib/venue-avatars";
import { Back, Intro, VenueArtwork, type RunAction } from "./common";

const byName = new Intl.Collator("vi", { sensitivity: "base" });
const venuesPerPage = 12;

function VenueEditor({ venue, run, busy, onClose }: {
  venue?: Venue; run: RunAction; busy: boolean; onClose: () => void;
}) {
  const [kind, setKind] = useState(venue?.kind ?? "");
  const nameInput = useRef<HTMLInputElement>(null);

  useEffect(() => { nameInput.current?.focus(); }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const value = (name: string) => String(values.get(name) ?? "");
    const selection = value("avatar");
    const ok = await run({
      type: "saveVenue", id: venue?.id ?? null, name: value("name"), kind: value("kind"),
      address: value("address"), area: value("area"), price: value("price"), hours: value("hours"),
      opens: value("opens"), closes: value("closes"), phone: value("phone"), source: value("source"),
      avatar: venueAvatarIds.find((avatar) => avatar === selection) ?? null,
      image: selection === "photo" ? venue?.image ?? null : null,
    }, "Đã cập nhật quán trên danh mục chung.");
    if (ok) onClose();
  }
  return (
    <form className="panel form-card admin-venue-editor" onSubmit={save}>
      <fieldset disabled={busy}>
        <h2>{venue ? "Chỉnh sửa quán" : "Thêm quán"}</h2>
        <div className="form-pair">
          <label>Tên quán <input ref={nameInput} className="field" name="name" defaultValue={venue?.name} maxLength={140} required /></label>
          <label>Loại món <input className="field" name="kind" value={kind} onChange={(event) => setKind(event.target.value)} maxLength={160} required /></label>
        </div>
        <div className="form-pair">
          <label>Địa chỉ <input className="field" name="address" defaultValue={venue?.address} maxLength={240} required /></label>
          <label>Quận / khu vực <input className="field" name="area" defaultValue={venue?.area} placeholder="Ví dụ: Bình Thạnh, Thủ Đức" maxLength={100} required /></label>
        </div>
        <div className="form-pair">
          <label>Mức giá <input className="field" name="price" defaultValue={venue?.price} maxLength={80} /></label>
          <label>Số điện thoại <input className="field" name="phone" type="tel" defaultValue={venue?.phone} maxLength={32} /></label>
        </div>
        <div className="form-pair">
          <label>Giờ mở <input className="field" name="opens" type="time" defaultValue={venue?.opens} /></label>
          <label>Giờ đóng <input className="field" name="closes" type="time" defaultValue={venue?.closes === "24:00" ? "00:00" : venue?.closes} /></label>
        </div>
        <label>Ghi chú giờ mở <input className="field" name="hours" defaultValue={venue?.hours} maxLength={120} /></label>
        <label>Link nguồn <input className="field" name="source" type="url" defaultValue={venue?.sourceUrl} maxLength={500} /></label>
        <fieldset className="choice-field">
          <legend>Avatar của quán</legend>
          <div className="venue-avatar-options">
            <label>
              <VenueArtwork venue={{ kind }} size={27} />
              <span><input type="radio" name="avatar" value="auto" defaultChecked={!venue?.image && !venue?.avatar} /> Tự động</span>
            </label>
            {venueAvatarIds.map((avatar) => (
              <label key={avatar}>
                <VenueArtwork venue={{ kind, avatar }} size={27} />
                <span><input type="radio" name="avatar" value={avatar} defaultChecked={!venue?.image && venue?.avatar === avatar} /> {venueAvatarLabels[avatar]}</span>
              </label>
            ))}
            {venue?.image && <label>
              <VenueArtwork venue={venue} size={27} />
              <span><input type="radio" name="avatar" value="photo" defaultChecked /> Giữ ảnh hiện tại</span>
            </label>}
          </div>
        </fieldset>
        <div className="action-row">
          <Button type="submit" className="brand-button"><Save size={17} /> Lưu quán</Button>
          <Button type="button" className="soft-button" disabled={busy} onClick={onClose}>Hủy</Button>
        </div>
      </fieldset>
    </form>
  );
}

export function AdminVenues({ venues, run, busy, onBack }: {
  venues: Venue[]; run: RunAction; busy: boolean; onBack: () => void;
}) {
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Venue>();
  const [deleteFailed, setDeleteFailed] = useState(false);
  const listHeading = useRef<HTMLHeadingElement>(null);
  const query = normalize(filter.trim());
  const matches = venues
    .filter(({ name, address, area }) => normalize([name, address, area].join(" ")).includes(query))
    .sort((left, right) => byName.compare(left.name, right.name));
  const pageCount = Math.max(1, Math.ceil(matches.length / venuesPerPage));
  const currentPage = Math.min(page, pageCount);
  const firstVenueIndex = (currentPage - 1) * venuesPerPage;
  const visibleVenues = matches.slice(firstVenueIndex, firstVenueIndex + venuesPerPage);
  const venue = venues.find(({ id }) => id === editing);

  function goToPage(nextPage: number) {
    setPage(nextPage);
    listHeading.current?.scrollIntoView({ block: "nearest" });
  }

  async function confirmDelete() {
    if (!deleteTarget || busy) return;
    setDeleteFailed(false);
    const ok = await run({ type: "deleteVenue", id: deleteTarget.id }, `Đã xóa quán ${deleteTarget.name}.`);
    if (!ok) {
      setDeleteFailed(true);
      return;
    }
    if (editing === deleteTarget.id) setEditing(null);
    if (visibleVenues.length === 1 && currentPage > 1) setPage(currentPage - 1);
    setDeleteTarget(undefined);
  }

  return (
    <section className="inner-view admin-venues">
      <Back onClick={onBack} />
      <Intro tag="Quản trị" title="Quản lý quán ăn TP.HCM">
        <p>Thêm, chỉnh sửa hoặc xóa quán trong danh mục chung.</p>
      </Intro>
      <div className="panel compact-form admin-venue-toolbar">
        <label>Tìm quán <input className="field" type="search" placeholder="Tên quán, địa chỉ hoặc khu vực" value={filter} onChange={(event) => {
          setFilter(event.target.value);
          setPage(1);
        }} /></label>
        <Button className="brand-button" disabled={busy} onClick={() => setEditing("new")}><MapPinPlus size={18} /> Thêm quán</Button>
      </div>
      {editing && <VenueEditor key={editing} venue={venue} run={run} busy={busy} onClose={() => setEditing(null)} />}
      <div className="panel admin-venue-list">
        <h2 ref={listHeading} tabIndex={-1}>Danh sách quán <span className="pill" aria-live="polite">{matches.length} quán</span></h2>
        {matches.length ? (
          <table className="admin-venue-table" aria-label="Danh sách quán">
            <thead><tr><th scope="col">Quán</th><th scope="col">Quận / khu vực</th><th scope="col"><span className="sr-only">Thao tác</span></th></tr></thead>
            <tbody>
              {visibleVenues.map((item) => (
                <tr key={item.id}>
                  <th scope="row">
                    <div className="admin-venue-name">
                      <VenueArtwork venue={item} size={22} />
                      <div>{item.name}<small>{item.address}</small></div>
                    </div>
                  </th>
                  <td>{item.area?.trim() || "Chưa cập nhật"}</td>
                  <td>
                    <div className="admin-venue-actions">
                      <Button className="soft-button" size="sm" aria-label={`Sửa ${item.name}`} disabled={busy} onClick={() => setEditing(item.id)}>Sửa</Button>
                      <Button variant="destructive" size="sm" aria-label={`Xóa ${item.name}`} disabled={busy} onClick={() => {
                        setDeleteFailed(false);
                        setDeleteTarget(item);
                      }}>Xóa</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="muted">{query ? "Không tìm thấy quán." : "Danh mục chưa có quán."}</p>}
        {pageCount > 1 && (
          <nav className="admin-venue-pagination" aria-label="Phân trang danh sách quán">
            <Button className="soft-button" size="sm" type="button" disabled={currentPage === 1} onClick={() => goToPage(currentPage - 1)}>
              <ChevronLeft aria-hidden="true" /> Trang trước
            </Button>
            <span aria-live="polite">Trang {currentPage} / {pageCount}</span>
            <Button className="soft-button" size="sm" type="button" disabled={currentPage === pageCount} onClick={() => goToPage(currentPage + 1)}>
              Trang sau <ChevronRight aria-hidden="true" />
            </Button>
          </nav>
        )}
      </div>
      <AlertDialog.Root open={Boolean(deleteTarget)} onOpenChange={(open, details) => {
        if (busy) details.cancel();
        else if (!open) setDeleteTarget(undefined);
      }}>
        <AlertDialog.Portal>
          <AlertDialog.Backdrop className="dialog-backdrop" />
          <AlertDialog.Popup className="dialog-card" finalFocus={listHeading}>
            <AlertDialog.Title className="display-title">Xóa quán?</AlertDialog.Title>
            <AlertDialog.Description>
              Quán <strong>{deleteTarget?.name}</strong> sẽ được gỡ khỏi danh mục chung.
            </AlertDialog.Description>
            {deleteFailed && <p className="signin-error" role="alert">Chưa xóa được quán. Bạn hãy thử lại.</p>}
            <div className="action-row">
              <AlertDialog.Close render={<Button type="button" className="soft-button" disabled={busy} />}>Hủy</AlertDialog.Close>
              <Button type="button" variant="destructive" disabled={busy} onClick={confirmDelete}>{busy ? "Đang xóa…" : "Xác nhận xóa"}</Button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </section>
  );
}
