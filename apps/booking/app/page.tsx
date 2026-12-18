"use client";

import { ArrowDownRight, ArrowRight, CalendarCheck, CalendarDays, Check, CheckCircle2, ChevronRight, Clock3, Flower2, Info, LayoutGrid, Moon, Phone, RotateCcw, Sparkles, Sun, Sunset, Users, X } from "lucide-react";
import { useEffect, useState } from "react";

type Period = "morning" | "afternoon" | "evening";
type Lead = { id: string; name: string; phone: string; period: Period };
type Booking = { slot: string; leadId: string };
type Notice = { kind: "success" | "error"; message: string };

const leads: Lead[] = [
  { id: "1", name: "Nguyễn Minh Anh", phone: "0901 234 567", period: "morning" },
  { id: "2", name: "Trần Hoàng Nam", phone: "0912 345 678", period: "afternoon" },
  { id: "3", name: "Lê Phương Linh", phone: "0934 567 890", period: "evening" },
  { id: "4", name: "Phạm Gia Hân", phone: "0978 123 456", period: "morning" },
];

const groups = [
  { id: "morning", name: "Buổi sáng", hours: "09:00 – 10:30", Icon: Sun, slots: ["09:00", "09:30", "10:00"] },
  { id: "afternoon", name: "Buổi chiều", hours: "14:00 – 15:30", Icon: Sunset, slots: ["14:00", "14:30", "15:00"] },
  { id: "evening", name: "Buổi tối", hours: "19:00 – 20:30", Icon: Moon, slots: ["19:00", "19:30", "20:00"] },
] as const;
const periodNames: Record<Period, string> = { morning: "Sáng", afternoon: "Chiều", evening: "Tối" };
const storageKey = "khoang-booking-preview-v1";

function readBookings(): Booking[] {
  const value = localStorage.getItem(storageKey);
  if (!value) return [];
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed) || !parsed.every((item) =>
    typeof item === "object" && item !== null &&
    typeof item.slot === "string" && groups.some((group) => (group.slots as readonly string[]).includes(item.slot)) &&
    typeof item.leadId === "string" && leads.some((lead) => lead.id === item.leadId)
  )) throw new Error("Dữ liệu lịch mẫu không hợp lệ.");
  return parsed;
}

export default function BookingPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedLead, setSelectedLead] = useState<string>("");
  const [selectedSlot, setSelectedSlot] = useState<string>("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    try {
      setBookings(readBookings());
      setReady(true);
    } catch {
      setNotice({ kind: "error", message: "Không thể đọc lịch mẫu trên trình duyệt. Hãy thử xóa dữ liệu mẫu hoặc kiểm tra quyền lưu trữ." });
    }
  }, []);

  function book() {
    if (!selectedLead || !selectedSlot || saving) return;
    setSaving(true);
    setNotice(null);
    try {
      const current = readBookings();
      if (current.some((booking) => booking.slot === selectedSlot)) {
        setBookings(current);
        setSelectedSlot("");
        setNotice({ kind: "error", message: `Khung ${selectedSlot} đã được đặt trong dữ liệu mẫu. Vui lòng chọn giờ khác.` });
        return;
      }
      const updated = [...current, { slot: selectedSlot, leadId: selectedLead }];
      localStorage.setItem(storageKey, JSON.stringify(updated));
      setBookings(updated);
      setNotice({ kind: "success", message: `Đã đặt lịch mẫu lúc ${selectedSlot} cho ${leads.find((lead) => lead.id === selectedLead)?.name}.` });
      setSelectedSlot("");
    } catch {
      setNotice({ kind: "error", message: "Không thể lưu lịch mẫu trên trình duyệt. Vui lòng kiểm tra quyền lưu trữ và thử lại." });
    } finally {
      setSaving(false);
    }
  }

  function resetBookings() {
    try {
      localStorage.removeItem(storageKey);
      setBookings([]);
      setSelectedSlot("");
      setReady(true);
      setNotice({ kind: "success", message: "Đã làm mới dữ liệu lịch mẫu." });
    } catch {
      setNotice({ kind: "error", message: "Không thể xóa lịch mẫu trên trình duyệt." });
    }
  }

  const selectedLeadData = leads.find((lead) => lead.id === selectedLead);
  const bookedCount = bookings.length;

  return (
    <div className="dashboard-page">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Khoảng - Trang quản lý"><span className="brand-mark"><Flower2 size={21} strokeWidth={1.6} /></span>khoảng<span className="brand-dot">.</span></a>
        <span className="sidebar-label">KHÔNG GIAN QUẢN LÝ</span>
        <nav aria-label="Điều hướng"><a className="nav-active" href="#tong-quan"><LayoutGrid size={18} /> Tổng quan <ChevronRight size={15} /></a><a href="#khach-hang"><Users size={18} /> Khách hàng</a><a href="#lich-hen"><CalendarDays size={18} /> Lịch hẹn</a></nav>
        <div className="sidebar-bottom"><div className="sidebar-note-icon"><Sparkles size={19} /></div><strong>Mỗi cuộc hẹn,<br />một sự quan tâm.</strong><p>Một trải nghiệm tốt bắt đầu từ những điều nhỏ nhất.</p></div>
        <div className="sidebar-profile"><span className="avatar">K</span><span><strong>Khoảng Studio</strong><small>Không gian quản lý</small></span><span className="profile-dots">···</span></div>
      </aside>
      <div className="dashboard-content" id="tong-quan">
        <header className="dashboard-header"><span>Không gian quản lý <ChevronRight size={14} /> <strong>Tổng quan</strong></span><div><span className="preview-pill"><span className="status-dot" /> CHẾ ĐỘ XEM TRƯỚC</span><span className="avatar avatar-small">K</span></div></header>
        <main className="dashboard-main">
          <div className="dashboard-title"><div><div className="eyebrow"><span className="eyebrow-line" /> KHÔNG GIAN CỦA BẠN</div><h1>Xin chào, <em>Khoảng!</em> <span>✳</span></h1><p>Cùng chuẩn bị cho những cuộc gặp gỡ thật ý nghĩa nhé.</p></div><div className="date-badge"><CalendarDays size={18} /><span><small>LỊCH DEMO</small><strong>Một ngày cố định</strong></span></div></div>
          <div className="preview-banner"><Info size={17} /><span><strong>Dữ liệu mẫu:</strong> Hai ứng dụng chưa kết nối. Lịch đặt chỉ được lưu trên trình duyệt này, không đảm bảo chống đặt trùng.</span></div>
          <section className="stats-grid" aria-label="Tổng quan lịch hẹn">
            <div className="stat-card"><div className="stat-top"><span>KHÁCH HÀNG MẪU</span><span className="stat-icon peach"><Users size={18} /></span></div><div className="stat-value">{leads.length.toString().padStart(2, "0")} <small>khách hàng</small></div><p>Đang chờ được liên hệ <ArrowDownRight size={14} /></p></div>
            <div className="stat-card"><div className="stat-top"><span>KHUNG GIỜ CÒN TRỐNG</span><span className="stat-icon green"><Clock3 size={18} /></span></div><div className="stat-value">{(9 - bookedCount).toString().padStart(2, "0")} <small>/ 09 khung giờ</small></div><p>Sẵn sàng cho cuộc hẹn <ArrowDownRight size={14} /></p></div>
            <div className="stat-card"><div className="stat-top"><span>LỊCH ĐÃ ĐẶT</span><span className="stat-icon yellow"><CalendarCheck size={18} /></span></div><div className="stat-value">{bookedCount.toString().padStart(2, "0")} <small>cuộc hẹn</small></div><p>Trong ngày cố định <ArrowDownRight size={14} /></p></div>
          </section>

          <div className="dashboard-grid">
            <section className="panel leads-panel" id="khach-hang">
              <div className="panel-heading"><div><div className="section-kicker">DANH SÁCH KHÁCH HÀNG</div><h2>Khách hàng quan tâm <span>{leads.length}</span></h2><p>Chọn một khách hàng để sắp xếp lịch hẹn.</p></div><span className="panel-heading-icon"><Users size={19} /></span></div>
              <div className="lead-list">
                {leads.map((lead, index) => (
                  <button type="button" className={`lead-row ${selectedLead === lead.id ? "lead-selected" : ""}`} key={lead.id} onClick={() => setSelectedLead(lead.id)} aria-pressed={selectedLead === lead.id}>
                    <span className={`lead-avatar avatar-color-${index}`}>{lead.name.split(" ").slice(-1)[0].slice(0, 1)}</span><span className="lead-details"><strong>{lead.name}</strong><small><Phone size={12} /> {lead.phone}</small></span><span className={`period-badge ${lead.period}`}>{periodNames[lead.period]}</span><span className="lead-radio">{selectedLead === lead.id && <Check size={12} />}</span>
                  </button>
                ))}
              </div>
              <div className="leads-footer"><span><span className="status-dot" /> {leads.length} khách hàng mẫu</span><span>CHỌN KHÁCH HÀNG <ArrowRight size={14} /></span></div>
            </section>

            <section className="panel schedule-panel" id="lich-hen">
              <div className="panel-heading"><div><div className="section-kicker">SẮP XẾP CUỘC HẸN</div><h2>Chọn một khung giờ <span className="heading-sparkle">✳</span></h2><p>Mỗi cuộc hẹn kéo dài 30 phút.</p></div><button className="reset-button" type="button" onClick={resetBookings} aria-label="Làm mới lịch mẫu" title="Làm mới lịch mẫu"><RotateCcw size={17} /></button></div>
              <div className="slot-legend"><span><i className="legend-available" /> Còn trống</span><span><i className="legend-booked" /> Đã đặt</span><span><i className="legend-selected" /> Đang chọn</span></div>
              <div className="slot-groups">
                {groups.map(({ id, name, hours, Icon, slots }) => (
                  <div className="slot-group" key={id}><div className="slot-group-header"><span className="slot-group-icon"><Icon size={18} strokeWidth={1.6} /></span><span><strong>{name}</strong><small>{hours}</small></span><span className="group-line" /></div><div className="slot-grid">
                    {slots.map((slot) => {
                      const booking = bookings.find((item) => item.slot === slot);
                      const owner = leads.find((lead) => lead.id === booking?.leadId);
                      return <button key={slot} type="button" className={`slot-button ${booking ? "booked" : ""} ${selectedSlot === slot ? "slot-selected" : ""}`} disabled={!!booking || !ready} onClick={() => setSelectedSlot(slot)} aria-pressed={selectedSlot === slot}><strong>{slot}</strong><small>{booking ? owner?.name : "Còn trống"}</small></button>;
                    })}
                  </div></div>
                ))}
              </div>
              <div className="booking-action"><div><small>CUỘC HẸN ĐANG CHỌN</small><strong>{selectedLeadData && selectedSlot ? `${selectedLeadData.name} · ${selectedSlot}` : "Chọn khách hàng và khung giờ"}</strong></div><button type="button" onClick={book} disabled={!ready || !selectedLead || !selectedSlot || saving}>Đặt phòng <ArrowRight size={17} /></button></div>
            </section>
          </div>
          {notice && <div className={`toast ${notice.kind}`} role="status">{notice.kind === "success" ? <CheckCircle2 size={18} /> : <Info size={18} />}<span>{notice.message}</span><button type="button" onClick={() => setNotice(null)} aria-label="Đóng thông báo"><X size={16} /></button></div>}
          <footer className="dashboard-footer"><span>© KHOẢNG. MỘT CHÚT BÌNH YÊN MỖI NGÀY.</span><span>MADE WITH CARE <span className="orange-star">✳</span></span></footer>
        </main>
      </div>
    </div>
  );
}
