export type Period = "MORNING" | "AFTERNOON" | "EVENING";

export type Lead = {
  id: string;
  name: string;
  phone: string;
  preferredPeriod: Period;
  createdAt: string;
};

export type Slot = {
  id: string;
  startTime: string;
  booking: { id: string; lead: { id: string; name: string } } | null;
};

type Booking = { id: string; leadId: string; slotId: string; createdAt: string };
type ErrorKind = "network" | "timeout" | "http" | "invalid-response";

export class ApiError extends Error {
  constructor(
    public readonly kind: ErrorKind,
    public readonly status?: number,
    public readonly details: string[] = [],
  ) {
    super(kind);
  }
}

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3002").replace(/\/+$/, "");
const requestTimeout = 15000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPeriod(value: unknown): value is Period {
  return value === "MORNING" || value === "AFTERNOON" || value === "EVENING";
}

function isLead(value: unknown): value is Lead {
  return isRecord(value) && typeof value.id === "string" && typeof value.name === "string" &&
    typeof value.phone === "string" && isPeriod(value.preferredPeriod) && typeof value.createdAt === "string";
}

function isSlot(value: unknown): value is Slot {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.startTime !== "string") return false;
  if (value.booking === null) return true;
  return isRecord(value.booking) && typeof value.booking.id === "string" &&
    isRecord(value.booking.lead) && typeof value.booking.lead.id === "string" &&
    typeof value.booking.lead.name === "string";
}

function isBooking(value: unknown): value is Booking {
  return isRecord(value) && typeof value.id === "string" && typeof value.leadId === "string" &&
    typeof value.slotId === "string" && typeof value.createdAt === "string";
}

function errorDetails(value: unknown): string[] {
  if (!isRecord(value)) return [];
  if (typeof value.message === "string") return [value.message];
  if (Array.isArray(value.message) && value.message.every((item: unknown) => typeof item === "string")) return value.message;
  return [];
}

async function request(path: string, init?: RequestInit): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), requestTimeout);
  try {
    const response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      cache: "no-store",
      signal: controller.signal,
      headers: init?.body ? { "Content-Type": "application/json" } : undefined,
    });
    let data: unknown;
    try {
      data = await response.json();
    } catch (error) {
      if (controller.signal.aborted) throw error;
      if (!response.ok) throw new ApiError("http", response.status);
      throw new ApiError("invalid-response");
    }
    if (!response.ok) throw new ApiError("http", response.status, errorDetails(data));
    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (controller.signal.aborted) throw new ApiError("timeout");
    if (error instanceof TypeError) throw new ApiError("network");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function createLead(data: Pick<Lead, "name" | "phone" | "preferredPeriod">): Promise<Lead> {
  const result = await request("/leads", { method: "POST", body: JSON.stringify(data) });
  if (!isLead(result)) throw new ApiError("invalid-response");
  return result;
}

export async function getLeads(): Promise<Lead[]> {
  const result = await request("/leads");
  if (!Array.isArray(result) || !result.every(isLead)) throw new ApiError("invalid-response");
  return result;
}

export async function getSlots(): Promise<Slot[]> {
  const result = await request("/slots");
  if (!Array.isArray(result) || !result.every(isSlot)) throw new ApiError("invalid-response");
  return result;
}

export async function createBooking(leadId: string, slotId: string): Promise<Booking> {
  const result = await request("/bookings", { method: "POST", body: JSON.stringify({ leadId, slotId }) });
  if (!isBooking(result)) throw new ApiError("invalid-response");
  return result;
}

export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return "Đã xảy ra lỗi không mong muốn. Vui lòng thử lại.";
  if (error.kind === "network") return "Không thể kết nối đến máy chủ. Hãy kiểm tra API và kết nối mạng.";
  if (error.kind === "timeout") return "Máy chủ phản hồi quá lâu. Vui lòng kiểm tra kết nối.";
  if (error.kind === "invalid-response") return "Dữ liệu máy chủ trả về không hợp lệ. Vui lòng thử lại hoặc kiểm tra API.";
  if (error.status === 400) {
    const messages = new Set<string>();
    for (const detail of error.details) {
      const knownMessages = [
        "Họ tên không hợp lệ (tối đa 100 ký tự).",
        "Số điện thoại phải có 9–15 chữ số, có thể bắt đầu bằng dấu +.",
        "Vui lòng chọn buổi mong muốn.",
        "Thông tin khách hàng không hợp lệ.",
        "Thông tin khung giờ không hợp lệ.",
        "Dữ liệu chứa trường không được hỗ trợ.",
        "Dữ liệu gửi đi không hợp lệ. Vui lòng kiểm tra lại.",
      ];
      messages.add(knownMessages.includes(detail) ? detail : "Thông tin gửi đi không hợp lệ. Vui lòng kiểm tra lại.");
    }
    return messages.size ? Array.from(messages).join(" ") : "Thông tin gửi đi không hợp lệ. Vui lòng kiểm tra lại.";
  }
  if (error.status === 401 || error.status === 403) return "Bạn không có quyền thực hiện thao tác này.";
  if (error.status === 404) {
    if (error.details.includes("Khách hàng không còn tồn tại.")) return "Khách hàng không còn tồn tại. Vui lòng tải lại danh sách.";
    if (error.details.includes("Khung giờ không còn tồn tại.")) return "Khung giờ không còn tồn tại. Vui lòng tải lại lịch.";
    if (error.details.includes("Khách hàng hoặc khung giờ không còn tồn tại.")) return "Khách hàng hoặc khung giờ không còn tồn tại. Vui lòng tải lại dữ liệu.";
    return "Không tìm thấy dữ liệu hoặc đường dẫn API. Vui lòng kiểm tra lại.";
  }
  if (error.status === 409) {
    if (error.details.includes("Số điện thoại này đã được đặt lịch.")) return "Số điện thoại này đã được đặt lịch.";
    if (error.details.includes("Số điện thoại này đã đăng ký và đang chờ đặt lịch.")) return "Số điện thoại này đã đăng ký và đang chờ đặt lịch.";
    return "Khung giờ này đã được đặt. Vui lòng chọn giờ khác.";
  }
  if (error.status === 408) return "Yêu cầu đã hết thời gian chờ. Vui lòng kiểm tra kết nối.";
  if (error.status === 429) return "Có quá nhiều yêu cầu. Vui lòng đợi một chút rồi thử lại.";
  if (error.status && error.status >= 500) return "Máy chủ đang gặp lỗi.";
  return `Không thể hoàn tất yêu cầu${error.status ? ` (mã ${error.status})` : ""}. Vui lòng thử lại.`;
}

export function isUncertainMutation(error: unknown): boolean {
  return !(error instanceof ApiError) || error.kind !== "http" || error.status === 408 || (error.status !== undefined && error.status >= 500);
}
