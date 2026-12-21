"use client";

import { ArrowDownRight, ArrowRight, CalendarCheck, CalendarDays, Check, CheckCircle2, ChevronRight, Clock3, Flower2, Info, LayoutGrid, Moon, Phone, RotateCcw, Sparkles, Sun, Sunset, Users, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, createBooking, errorMessage, getLeads, getSlots, isUncertainMutation, type Lead, type Period, type Slot } from "../../../shared/api";

type Notice = { kind: "success" | "error"; message: string };
type BookingConfirmation = { leadId: string; leadName: string; slotId: string; startTime: string; preferredPeriod: Period; slotPeriod: Period };

const groups = [
  { id: "MORNING", name: "Buổi sáng", hours: "09:00 – 10:30", Icon: Sun, times: ["09:00", "09:30", "10:00"] },
  { id: "AFTERNOON", name: "Buổi chiều", hours: "14:00 – 15:30", Icon: Sunset, times: ["14:00", "14:30", "15:00"] },
  { id: "EVENING", name: "Buổi tối", hours: "19:00 – 20:30", Icon: Moon, times: ["19:00", "19:30", "20:00"] },
] as const;
const periodNames: Record<Period, string> = { MORNING: "Sáng", AFTERNOON: "Chiều", EVENING: "Tối" };

export default function BookingPage() {
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [leadsLoading, setLeadsLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(true);
  const [leadsError, setLeadsError] = useState("");
  const [slotsError, setSlotsError] = useState("");
  const [selectedLead, setSelectedLead] = useState<string>("");
  const [selectedSlot, setSelectedSlot] = useState<string>("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);
  const [saving, setSaving] = useState(false);
  const confirmationDialog = useRef<HTMLDialogElement>(null);
  const savingRef = useRef(false);
  const leadRequest = useRef(0);
  const slotRequest = useRef(0);

  const refreshLeads = useCallback(async (background = false) => {
    const requestId = ++leadRequest.current;
    if (!background) setLeadsLoading(true);
    try {
      const current = await getLeads();
      if (requestId !== leadRequest.current) return false;
      setLeads(current);
      setLeadsError("");
      setSelectedLead((previous) => current.some((lead) => lead.id === previous) ? previous : "");
      return true;
    } catch (error) {
      if (requestId !== leadRequest.current) return false;
      setLeadsError(errorMessage(error));
      return false;
    } finally {
      if (requestId === leadRequest.current) setLeadsLoading(false);
    }
  }, []);

  const refreshSlots = useCallback(async () => {
    const requestId = ++slotRequest.current;
    setSlotsLoading(true);
    try {
      const current = await getSlots();
      if (requestId !== slotRequest.current) return false;
      const hasAllSlots = current.length === 9 && new Set(current.map((slot) => slot.id)).size === 9 &&
        groups.every((group) => group.times.every((time) => current.some((slot) => slot.startTime === time)));
      if (!hasAllSlots) {
        setSlotsError("Danh sách khung giờ chưa đầy đủ hoặc không hợp lệ. Hãy kiểm tra migration và chạy lại seed.");
        return false;
      }
      setSlots(current);
      setSlotsError("");
      setSelectedSlot((previous) => current.some((slot) => slot.id === previous && !slot.booking) ? previous : "");
      return true;
    } catch (error) {
      if (requestId !== slotRequest.current) return false;
      setSlotsError(errorMessage(error));
      return false;
    } finally {
      if (requestId === slotRequest.current) setSlotsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshLeads();
    void refreshSlots();
    const timer = window.setInterval(() => { void refreshLeads(true); }, 5000);
    return () => {
      window.clearInterval(timer);
      leadRequest.current += 1;
      slotRequest.current += 1;
    };
  }, [refreshLeads, refreshSlots]);

  async function book(confirmed?: BookingConfirmation) {
    if (!selectedLead || !selectedSlot || savingRef.current || leadsError || slotsError || leadsLoading || slotsLoading) return;
    const lead = leads?.find((item) => item.id === selectedLead);
    const slot = slots?.find((item) => item.id === selectedSlot && !item.booking);
    if (!lead || !slot) return;
    const slotGroup = groups.find((group) => group.times.some((time) => time === slot.startTime));
    if (!slotGroup) return;
    const confirmedCurrentSelection = confirmed && confirmed.leadId === lead.id && confirmed.leadName === lead.name && confirmed.slotId === slot.id && confirmed.preferredPeriod === lead.preferredPeriod && confirmed.startTime === slot.startTime && confirmed.slotPeriod === slotGroup.id;
    if (slotGroup.id !== lead.preferredPeriod && !confirmedCurrentSelection) {
      setConfirmation({ leadId: lead.id, leadName: lead.name, slotId: slot.id, startTime: slot.startTime, preferredPeriod: lead.preferredPeriod, slotPeriod: slotGroup.id });
      if (!confirmationDialog.current?.open) confirmationDialog.current?.showModal();
      return;
    }
    confirmationDialog.current?.close();
    savingRef.current = true;
    setSaving(true);
    setNotice(null);
    try {
      await createBooking(lead.id, slot.id);
      setSelectedSlot("");
      const refreshed = await refreshSlots();
      setNotice({ kind: "success", message: `Đã đặt lịch lúc ${slot.startTime} cho ${lead.name}.${refreshed ? "" : " Không thể tải lại lịch; vui lòng thử làm mới."}` });
    } catch (error) {
      const conflict = error instanceof ApiError && error.status === 409;
      const missing = error instanceof ApiError && error.status === 404;
      const uncertain = isUncertainMutation(error);
      if (conflict || missing || uncertain) {
        setSelectedSlot("");
        const [refreshed] = await Promise.all([refreshSlots(), missing ? refreshLeads() : Promise.resolve(true)]);
        const advice = uncertain ? " Chưa thể xác nhận kết quả đặt phòng; hãy kiểm tra lịch trước khi thử lại." : "";
        setNotice({ kind: "error", message: `${errorMessage(error)}${advice}${refreshed ? "" : " Không thể tải lại lịch; vui lòng thử làm mới."}` });
      } else {
        setNotice({ kind: "error", message: errorMessage(error) });
      }
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  const selectedLeadData = leads?.find((lead) => lead.id === selectedLead);
  const selectedSlotData = slots?.find((slot) => slot.id === selectedSlot);
  const visibleLeads = leads && !leadsError ? leads : null;
  const visibleSlots = slots && !slotsError ? slots : null;
  const bookedCount = visibleSlots?.filter((slot) => slot.booking).length;

  return (
    <div className="dashboard-page">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Bookly - Trang quản lý"><span className="brand-mark"><Flower2 size={21} strokeWidth={1.6} /></span>Bookly</a>
        <span className="sidebar-label">KHÔNG GIAN QUẢN LÝ</span>
        <nav aria-label="Điều hướng"><a className="nav-active" href="#tong-quan"><LayoutGrid size={18} /> Tổng quan <ChevronRight size={15} /></a><a href="#khach-hang"><Users size={18} /> Khách hàng</a><a href="#lich-hen"><CalendarDays size={18} /> Lịch hẹn</a></nav>
        <div className="sidebar-bottom"><div className="sidebar-note-icon"><Sparkles size={19} /></div><strong>Mỗi cuộc hẹn,<br />một sự quan tâm.</strong><p>Một trải nghiệm tốt bắt đầu từ những điều nhỏ nhất.</p></div>
        <div className="sidebar-profile"><span className="avatar">B</span><span><strong>Bookly</strong><small>Không gian quản lý</small></span><span className="profile-dots">···</span></div>
      </aside>
      <div className="dashboard-content" id="tong-quan">
        <header className="dashboard-header"><span>Không gian quản lý <ChevronRight size={14} /> <strong>Tổng quan</strong></span><div><span className="preview-pill"><span className="status-dot" /> BOOKLY</span><span className="avatar avatar-small">B</span></div></header>
        <main className="dashboard-main">
          <div className="dashboard-title"><div><div className="eyebrow"><span className="eyebrow-line" /> KHÔNG GIAN CỦA BẠN</div><h1>Xin chào, <em>Bookly!</em> <span>✳</span></h1><p>Cùng chuẩn bị cho những cuộc gặp gỡ thật ý nghĩa nhé.</p></div><div className="date-badge"><CalendarDays size={18} /><span><small>LỊCH DEMO</small><strong>Một ngày cố định</strong></span></div></div>
          <section className="stats-grid" aria-label="Tổng quan lịch hẹn">
            <div className="stat-card"><div className="stat-top"><span>KHÁCH HÀNG</span><span className="stat-icon peach"><Users size={18} /></span></div><div className="stat-value">{visibleLeads ? visibleLeads.length.toString().padStart(2, "0") : "—"} <small>khách hàng</small></div><p>Danh sách đã nhận <ArrowDownRight size={14} /></p></div>
            <div className="stat-card"><div className="stat-top"><span>KHUNG GIỜ CÒN TRỐNG</span><span className="stat-icon green"><Clock3 size={18} /></span></div><div className="stat-value">{visibleSlots && bookedCount !== undefined ? (visibleSlots.length - bookedCount).toString().padStart(2, "0") : "—"} <small>/ 09 khung giờ</small></div><p>Sẵn sàng cho cuộc hẹn <ArrowDownRight size={14} /></p></div>
            <div className="stat-card"><div className="stat-top"><span>LỊCH ĐÃ ĐẶT</span><span className="stat-icon yellow"><CalendarCheck size={18} /></span></div><div className="stat-value">{bookedCount !== undefined ? bookedCount.toString().padStart(2, "0") : "—"} <small>cuộc hẹn</small></div><p>Trong ngày cố định <ArrowDownRight size={14} /></p></div>
          </section>

          <div className="dashboard-grid">
            <section className="panel leads-panel" id="khach-hang">
              <div className="panel-heading"><div><div className="section-kicker">DANH SÁCH KHÁCH HÀNG</div><h2>Khách hàng quan tâm {visibleLeads && <span>{visibleLeads.length}</span>}</h2><p>Chọn một khách hàng để sắp xếp lịch hẹn.</p></div><button className="reset-button" type="button" onClick={() => { void refreshLeads(); }} disabled={leadsLoading || saving} aria-label="Làm mới danh sách khách hàng" title="Làm mới danh sách khách hàng"><RotateCcw size={17} /></button></div>
              <div className="lead-list">
                {leadsLoading ? <p className="panel-state" role="status">Đang tải danh sách khách hàng...</p> : leadsError ? <div className="panel-error" role="alert"><p>Không thể tải khách hàng. {leadsError}</p><button type="button" onClick={() => { void refreshLeads(); }}>Thử lại</button></div> : visibleLeads?.length === 0 ? <p className="panel-state">Chưa có khách hàng nào đăng ký.</p> : visibleLeads?.map((lead, index) => (
                  <button type="button" className={`lead-row ${selectedLead === lead.id ? "lead-selected" : ""}`} key={lead.id} onClick={() => setSelectedLead(lead.id)} aria-pressed={selectedLead === lead.id} disabled={saving}>
                    <span className={`lead-avatar avatar-color-${index % 4}`}>{lead.name.trim().split(/\s+/).slice(-1)[0].slice(0, 1)}</span><span className="lead-details"><strong>{lead.name}</strong><small><Phone size={12} /> {lead.phone}</small></span><span className={`period-badge ${lead.preferredPeriod.toLowerCase()}`}>{periodNames[lead.preferredPeriod]}</span><span className="lead-radio">{selectedLead === lead.id && <Check size={12} />}</span>
                  </button>
                ))}
              </div>
              <div className="leads-footer"><span>{visibleLeads ? `${visibleLeads.length} khách hàng` : "Chưa có dữ liệu"}</span><span>TỰ ĐỘNG CẬP NHẬT</span></div>
            </section>

            <section className="panel schedule-panel" id="lich-hen">
              <div className="panel-heading"><div><div className="section-kicker">SẮP XẾP CUỘC HẸN</div><h2>Chọn một khung giờ <span className="heading-sparkle">✳</span></h2><p>Mỗi cuộc hẹn kéo dài 30 phút.</p></div><button className="reset-button" type="button" onClick={() => { void refreshSlots(); }} disabled={slotsLoading || saving} aria-label="Làm mới khung giờ" title="Làm mới khung giờ"><RotateCcw size={17} /></button></div>
              <div className="slot-legend"><span><i className="legend-available" /> Còn trống</span><span><i className="legend-booked" /> Đã đặt</span><span><i className="legend-selected" /> Đang chọn</span></div>
              <div className="slot-groups">
                {slotsLoading ? <p className="panel-state" role="status">Đang tải khung giờ...</p> : slotsError ? <div className="panel-error" role="alert"><p>Không thể tải khung giờ. {slotsError}</p><button type="button" onClick={() => { void refreshSlots(); }}>Thử lại</button></div> : visibleSlots && groups.map(({ id, name, hours, Icon, times }) => (
                  <div className="slot-group" key={id}><div className="slot-group-header"><span className="slot-group-icon"><Icon size={18} strokeWidth={1.6} /></span><span><strong>{name}</strong><small>{hours}</small></span>{selectedLeadData?.preferredPeriod === id && <span className="preferred-label">Buổi khách mong muốn</span>}<span className="group-line" /></div><div className="slot-grid">
                    {times.map((time) => {
                      const slot = visibleSlots.find((item) => item.startTime === time);
                      if (!slot) return null;
                      return <button key={slot.id} type="button" className={`slot-button ${slot.booking ? "booked" : ""} ${selectedLeadData?.preferredPeriod === id ? "slot-preferred" : ""} ${selectedSlot === slot.id ? "slot-selected" : ""}`} disabled={!!slot.booking || saving} onClick={() => setSelectedSlot(slot.id)} aria-pressed={selectedSlot === slot.id}><strong>{slot.startTime}</strong><small>{slot.booking ? slot.booking.lead.name : "Còn trống"}</small></button>;
                    })}
                  </div></div>
                ))}
              </div>
              <div className="booking-action"><div><small>CUỘC HẸN ĐANG CHỌN</small><strong>{selectedLeadData && selectedSlotData ? `${selectedLeadData.name} · ${selectedSlotData.startTime}` : "Chọn khách hàng và khung giờ"}</strong></div><button type="button" onClick={() => { void book(); }} disabled={!visibleLeads || !visibleSlots || leadsLoading || slotsLoading || !selectedLead || !selectedSlot || saving}>{saving ? "Đang đặt..." : "Đặt phòng"} <ArrowRight size={17} /></button></div>
            </section>
          </div>
          <dialog ref={confirmationDialog} className="confirmation-dialog" aria-labelledby="confirmation-title" aria-describedby="confirmation-description" onClose={() => setConfirmation(null)} onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); confirmationDialog.current?.close(); } }}>
            <div className="confirmation-header"><span className="confirmation-icon"><CalendarCheck size={22} /></span><button type="button" className="confirmation-close" onClick={() => confirmationDialog.current?.close()} aria-label="Đóng" title="Đóng"><X size={18} /></button></div>
            <p className="confirmation-kicker">XÁC NHẬN LỊCH HẸN</p>
            <h2 id="confirmation-title">Khung giờ khác buổi mong muốn</h2>
            <p id="confirmation-description"><strong>{confirmation?.leadName}</strong> mong muốn buổi {confirmation && periodNames[confirmation.preferredPeriod].toLowerCase()}, nhưng lịch đang chọn thuộc buổi {confirmation && periodNames[confirmation.slotPeriod].toLowerCase()}.</p>
            <div className="confirmation-details"><span><small>BUỔI MONG MUỐN</small><strong>{confirmation && periodNames[confirmation.preferredPeriod]}</strong></span><ArrowRight size={17} aria-hidden="true" /><span><small>LỊCH ĐANG CHỌN</small><strong>{confirmation && `${periodNames[confirmation.slotPeriod]} · ${confirmation.startTime}`}</strong></span></div>
            <p className="confirmation-note"><Info size={16} /> Vui lòng xác nhận bạn đã trao đổi với khách trước khi tiếp tục.</p>
            <div className="confirmation-actions"><button type="button" className="confirmation-cancel" autoFocus onClick={() => confirmationDialog.current?.close()}>Chọn giờ khác</button><button type="button" className="confirmation-submit" onClick={() => { if (confirmation) void book(confirmation); }}>Xác nhận đặt lịch <ArrowRight size={16} /></button></div>
          </dialog>
          {notice && <div className={`toast ${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"}>{notice.kind === "success" ? <CheckCircle2 size={18} /> : <Info size={18} />}<span>{notice.message}</span><button type="button" onClick={() => setNotice(null)} aria-label="Đóng thông báo"><X size={16} /></button></div>}
          <footer className="dashboard-footer"><span>© BOOKLY. MỘT CHÚT BÌNH YÊN MỖI NGÀY.</span><span>MADE WITH CARE <span className="orange-star">✳</span></span></footer>
        </main>
      </div>
    </div>
  );
}
