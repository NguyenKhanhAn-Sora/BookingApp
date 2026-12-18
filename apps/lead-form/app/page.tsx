"use client";

import { ArrowDown, ArrowRight, Check, CheckCircle2, Clock3, Flower2, HeartHandshake, Moon, Sparkles, Sun, Sunset } from "lucide-react";
import { FormEvent, useState } from "react";

const periods = [
  { value: "morning", label: "Buổi sáng", time: "09:00 – 10:30", Icon: Sun },
  { value: "afternoon", label: "Buổi chiều", time: "14:00 – 15:30", Icon: Sunset },
  { value: "evening", label: "Buổi tối", time: "19:00 – 20:30", Icon: Moon },
] as const;

type Period = (typeof periods)[number]["value"];

export default function LeadFormPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [period, setPeriod] = useState<Period | "">("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!period) return;
    setSubmitted(true);
  }

  function resetForm() {
    setName("");
    setPhone("");
    setPeriod("");
    setSubmitted(false);
  }

  return (
    <div className="lead-page">
      <header className="site-header lead-header">
        <a className="brand" href="#" aria-label="Khoảng - Trang chủ"><span className="brand-mark"><Flower2 size={21} strokeWidth={1.6} /></span>khoảng<span className="brand-dot">.</span></a>
        <span className="header-note"><span className="status-dot" /> Một chút thời gian dành cho bạn</span>
      </header>

      <main className="lead-main">
        <section className="lead-intro">
          <div className="eyebrow"><span className="eyebrow-line" /> MỘT KHOẢNG DÀNH RIÊNG CHO BẠN</div>
          <h1>Chậm một chút,<br /><em>chạm vào bình yên.</em></h1>
          <p>Đôi khi, điều bạn cần chỉ là một khoảng thời gian cho riêng mình. Để lại thông tin, chúng mình sẽ giúp bạn sắp xếp một cuộc hẹn thật vừa vặn.</p>
          <a className="text-link" href="#dang-ky">Bắt đầu đặt lịch <span><ArrowDown size={16} /></span></a>
          <div className="intro-decoration" aria-hidden="true"><Flower2 strokeWidth={0.45} /></div>
          <div className="intro-bottom"><span>ĐƯỢC CHĂM CHÚT BỞI KHOẢNG</span><span>✳</span><span>HẸN GẶP BẠN SỚM</span></div>
        </section>

        <section className="form-section" id="dang-ky" aria-labelledby="form-title">
          <div className="form-card">
            <div className="card-kicker"><span className="small-icon"><Sparkles size={15} /></span> MỘT KHỞI ĐẦU NHẸ NHÀNG</div>
            {submitted ? (
              <div className="success-panel" role="status">
                <span className="success-icon"><CheckCircle2 size={30} /></span>
                <h2 id="form-title">Cảm ơn bạn, {name.trim()}!</h2>
                <p>Bạn vừa hoàn tất trải nghiệm gửi thông tin mẫu. Hiện tại thông tin chưa được gửi đến hệ thống đặt lịch.</p>
                <button className="button-primary" type="button" onClick={resetForm}>Điền lại thông tin <ArrowRight size={17} /></button>
              </div>
            ) : (
              <>
                <h2 id="form-title">Đặt một cuộc hẹn</h2>
                <p className="card-description">Cho chúng mình biết một chút về bạn nhé.</p>
                <div className="demo-notice">Bản xem trước giao diện · Thông tin chưa được gửi đi.</div>
                <form onSubmit={handleSubmit}>
                  <label className="field-label" htmlFor="name">Họ và tên <span>*</span></label>
                  <input id="name" name="name" placeholder="Tên của bạn là gì?" value={name} onChange={(event) => setName(event.target.value)} required pattern=".*\S.*" title="Vui lòng nhập họ và tên." maxLength={100} autoComplete="name" />
                  <label className="field-label" htmlFor="phone">Số điện thoại <span>*</span></label>
                  <input id="phone" name="phone" type="tel" placeholder="Nhập số điện thoại của bạn" value={phone} onChange={(event) => setPhone(event.target.value)} required pattern="\+?[0-9]{9,15}" title="Vui lòng nhập 9–15 chữ số, có thể bắt đầu bằng dấu +." autoComplete="tel" />
                  <fieldset className="period-fieldset">
                    <legend className="field-label">Bạn mong muốn đến vào buổi nào? <span>*</span></legend>
                    <div className="period-options">
                      {periods.map(({ value, label, time, Icon }) => (
                        <label className={`period-option ${period === value ? "selected" : ""}`} key={value}>
                          <input type="radio" name="period" value={value} checked={period === value} onChange={() => setPeriod(value)} required />
                          <Icon size={20} strokeWidth={1.5} />
                          <strong>{label}</strong><small>{time}</small>
                          {period === value && <span className="period-check"><Check size={11} /></span>}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <button className="button-primary" type="submit">Gửi thông tin <ArrowRight size={18} /></button>
                </form>
                <p className="form-footnote"><HeartHandshake size={16} /> Chúng mình sẽ liên hệ để xác nhận lịch hẹn với bạn.</p>
              </>
            )}
          </div>
          <div className="form-section-footer"><span><Clock3 size={15} /> MỖI CUỘC HẸN DÀI 30 PHÚT</span><span>MADE WITH CARE <span className="orange-star">✳</span></span></div>
        </section>
      </main>
      <footer className="lead-footer"><span>© KHOẢNG. MỘT CHÚT BÌNH YÊN MỖI NGÀY.</span><span>HẸN GẶP BẠN TẠI KHOẢNG <span className="orange-star">✳</span></span></footer>
    </div>
  );
}
