"use client";

import { ArrowDown, ArrowRight, Check, CheckCircle2, Clock3, Flower2, HeartHandshake, Moon, Sparkles, Sun, Sunset } from "lucide-react";
import { FormEvent, useRef, useState } from "react";
import { createLead, errorMessage, isUncertainMutation, type Period } from "../../../shared/api";

const periods = [
  { value: "MORNING", label: "Buổi sáng", time: "09:00 – 10:30", Icon: Sun },
  { value: "AFTERNOON", label: "Buổi chiều", time: "14:00 – 15:30", Icon: Sunset },
  { value: "EVENING", label: "Buổi tối", time: "19:00 – 20:30", Icon: Moon },
] as const;

type FieldErrors = { name?: string; phone?: string; period?: string };

export default function LeadFormPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [period, setPeriod] = useState<Period | "">("");
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState("");
  const submitting = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const validation: FieldErrors = {};
    if (!name.trim()) validation.name = "Vui lòng nhập họ và tên.";
    else if (Array.from(name.trim()).length > 100) validation.name = "Họ và tên không được vượt quá 100 ký tự.";
    if (!/^\+?[0-9]{9,15}$/.test(phone.trim())) validation.phone = "Số điện thoại cần 9–15 chữ số, có thể bắt đầu bằng dấu +.";
    if (!period) validation.period = "Vui lòng chọn buổi mong muốn.";
    setErrors(validation);
    setSubmitError("");
    if (Object.keys(validation).length > 0 || !period) return;

    submitting.current = true;
    setSaving(true);
    try {
      await createLead({ name: name.trim(), phone: phone.trim(), preferredPeriod: period });
      setSubmitted(true);
    } catch (error) {
      const uncertain = isUncertainMutation(error)
        ? " Chưa thể xác nhận thông tin đã được lưu hay chưa; hãy liên hệ nhân viên trước khi gửi lại để tránh trùng."
        : "";
      setSubmitError(errorMessage(error) + uncertain);
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  function resetForm() {
    setName("");
    setPhone("");
    setPeriod("");
    setErrors({});
    setSubmitError("");
    setSubmitted(false);
  }

  return (
    <div className="lead-page">
      <header className="site-header lead-header">
        <a className="brand" href="#" aria-label="Bookly - Trang chủ"><span className="brand-mark"><Flower2 size={21} strokeWidth={1.6} /></span>Bookly</a>
        <span className="header-note"><span className="status-dot" /> Một chút thời gian dành cho bạn</span>
      </header>

      <main className="lead-main">
        <section className="lead-intro">
          <div className="eyebrow"><span className="eyebrow-line" /> MỘT KHOẢNG DÀNH RIÊNG CHO BẠN</div>
          <h1>Chậm một chút,<br /><em>chạm vào bình yên.</em></h1>
          <p>Đôi khi, điều bạn cần chỉ là một khoảng thời gian cho riêng mình. Để lại thông tin, chúng mình sẽ giúp bạn sắp xếp một cuộc hẹn thật vừa vặn.</p>
          <a className="text-link" href="#dang-ky">Bắt đầu đặt lịch <span><ArrowDown size={16} /></span></a>
          <div className="intro-decoration" aria-hidden="true"><Flower2 strokeWidth={0.45} /></div>
          <div className="intro-bottom"><span>ĐƯỢC CHĂM CHÚT BỞI BOOKLY</span><span>✳</span><span>HẸN GẶP BẠN SỚM</span></div>
        </section>

        <section className="form-section" id="dang-ky" aria-labelledby="form-title">
          <div className="form-card">
            <div className="card-kicker"><span className="small-icon"><Sparkles size={15} /></span> MỘT KHỞI ĐẦU NHẸ NHÀNG</div>
            {submitted ? (
              <div className="success-panel" role="status">
                <span className="success-icon"><CheckCircle2 size={30} /></span>
                <h2 id="form-title">Cảm ơn bạn, {name.trim()}!</h2>
                <p>Chúng mình đã nhận được thông tin của bạn và sẽ liên hệ để xác nhận lịch hẹn.</p>
                <button className="button-primary" type="button" onClick={resetForm}>Điền lại thông tin <ArrowRight size={17} /></button>
              </div>
            ) : (
              <>
                <h2 id="form-title">Đặt một cuộc hẹn</h2>
                <p className="card-description">Cho chúng mình biết một chút về bạn nhé.</p>
                <form onSubmit={handleSubmit} noValidate aria-busy={saving}>
                  {Object.values(errors).some(Boolean) && <p className="form-error" role="alert">Vui lòng kiểm tra các thông tin được đánh dấu bên dưới.</p>}
                  <label className="field-label" htmlFor="name">Họ và tên <span>*</span></label>
                  <input id="name" name="name" placeholder="Tên của bạn là gì?" value={name} onChange={(event) => { setName(event.target.value); setErrors((previous) => ({ ...previous, name: undefined })); }} required maxLength={100} autoComplete="name" disabled={saving} aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined} />
                  {errors.name && <p className="field-error" id="name-error">{errors.name}</p>}
                  <label className="field-label" htmlFor="phone">Số điện thoại <span>*</span></label>
                  <input id="phone" name="phone" type="tel" placeholder="Nhập số điện thoại của bạn" value={phone} onChange={(event) => { setPhone(event.target.value); setErrors((previous) => ({ ...previous, phone: undefined })); }} required autoComplete="tel" disabled={saving} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "phone-error" : undefined} />
                  {errors.phone && <p className="field-error" id="phone-error">{errors.phone}</p>}
                  <fieldset className="period-fieldset" disabled={saving} aria-describedby={errors.period ? "period-error" : undefined}>
                    <legend className="field-label">Bạn mong muốn đến vào buổi nào? <span>*</span></legend>
                    <div className="period-options">
                      {periods.map(({ value, label, time, Icon }) => (
                        <label className={`period-option ${period === value ? "selected" : ""}`} key={value}>
                          <input type="radio" name="period" value={value} checked={period === value} onChange={() => { setPeriod(value); setErrors((previous) => ({ ...previous, period: undefined })); }} required aria-invalid={!!errors.period} />
                          <Icon size={20} strokeWidth={1.5} />
                          <strong>{label}</strong><small>{time}</small>
                          {period === value && <span className="period-check"><Check size={11} /></span>}
                        </label>
                      ))}
                    </div>
                    {errors.period && <p className="field-error period-error" id="period-error">{errors.period}</p>}
                  </fieldset>
                  {submitError && <p className="form-error" role="alert">{submitError}</p>}
                  <button className="button-primary" type="submit" disabled={saving}>{saving ? "Đang gửi..." : "Gửi thông tin"} <ArrowRight size={18} /></button>
                </form>
                <p className="form-footnote"><HeartHandshake size={16} /> Chúng mình sẽ liên hệ để xác nhận lịch hẹn với bạn.</p>
              </>
            )}
          </div>
          <div className="form-section-footer"><span><Clock3 size={15} /> MỖI CUỘC HẸN DÀI 30 PHÚT</span><span>MADE WITH CARE <span className="orange-star">✳</span></span></div>
        </section>
      </main>
      <footer className="lead-footer"><span>© BOOKLY. MỘT CHÚT BÌNH YÊN MỖI NGÀY.</span><span>HẸN GẶP BẠN TẠI BOOKLY <span className="orange-star">✳</span></span></footer>
    </div>
  );
}
