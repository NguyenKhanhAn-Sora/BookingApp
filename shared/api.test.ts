import { ApiError, createBooking, createLead, errorMessage, getLeads, getSlots, isUncertainMutation } from "./api";

const fetchMock = jest.spyOn(globalThis, "fetch");
const validLead = { id: "lead-1", name: "An", phone: "0901234567", preferredPeriod: "MORNING", createdAt: "2026-01-01" };
const validSlot = { id: "slot-1", startTime: "09:30", booking: null };

afterEach(() => {
  fetchMock.mockReset();
  jest.useRealTimers();
});

it("reads valid lead and slot responses and submits the actual lead", async () => {
  fetchMock
    .mockResolvedValueOnce(Response.json([validLead]))
    .mockResolvedValueOnce(Response.json([validSlot]))
    .mockResolvedValueOnce(Response.json(validLead, { status: 201 }));
  await expect(getLeads()).resolves.toEqual([validLead]);
  await expect(getSlots()).resolves.toEqual([validSlot]);
  await expect(createLead({ name: "An", phone: "0901234567", preferredPeriod: "MORNING" })).resolves.toEqual(validLead);
  expect(fetchMock).toHaveBeenLastCalledWith(
    expect.stringMatching(/\/leads$/),
    expect.objectContaining({ method: "POST", body: JSON.stringify({ name: "An", phone: "0901234567", preferredPeriod: "MORNING" }) }),
  );
});

it("rejects malformed success data instead of treating it as success", async () => {
  fetchMock.mockResolvedValueOnce(Response.json({ id: "lead-1" }, { status: 201 }));
  const error = await createLead({ name: "An", phone: "0901234567", preferredPeriod: "MORNING" }).catch((value: unknown) => value);
  expect(error).toBeInstanceOf(ApiError);
  expect(isUncertainMutation(error)).toBe(true);
  expect(errorMessage(error)).toContain("không hợp lệ");
});

it("translates all returned validation errors and booking conflicts", async () => {
  fetchMock.mockResolvedValueOnce(Response.json({
    message: ["Họ tên không hợp lệ (tối đa 100 ký tự).", "Vui lòng chọn buổi mong muốn."],
  }, { status: 400 }));
  const invalid = await createLead({ name: "", phone: "0901234567", preferredPeriod: "MORNING" }).catch((value: unknown) => value);
  expect(errorMessage(invalid)).toContain("Họ tên");
  expect(errorMessage(invalid)).toContain("buổi mong muốn");
  expect(isUncertainMutation(invalid)).toBe(false);

  fetchMock.mockResolvedValueOnce(Response.json({ message: "Khung giờ này đã được đặt. Vui lòng chọn giờ khác." }, { status: 409 }));
  const conflict = await createBooking("lead-1", "slot-1").catch((value: unknown) => value);
  expect(errorMessage(conflict)).toContain("đã được đặt");
  expect(isUncertainMutation(conflict)).toBe(false);
});

it("reports network failures and uncertain server errors", async () => {
  fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
  const network = await createBooking("lead-1", "slot-1").catch((value: unknown) => value);
  expect(errorMessage(network)).toContain("Không thể kết nối");
  expect(isUncertainMutation(network)).toBe(true);

  fetchMock.mockResolvedValueOnce(new Response("error", { status: 500 }));
  const server = await createBooking("lead-1", "slot-1").catch((value: unknown) => value);
  expect(errorMessage(server)).toContain("Máy chủ");
  expect(isUncertainMutation(server)).toBe(true);
});

it("distinguishes an already booked phone number from a slot conflict", async () => {
  fetchMock.mockResolvedValueOnce(Response.json({ message: "Số điện thoại này đã được đặt lịch." }, { status: 409 }));
  const error = await createLead({ name: "An", phone: "0901234567", preferredPeriod: "MORNING" }).catch((value: unknown) => value);
  expect(errorMessage(error)).toBe("Số điện thoại này đã được đặt lịch.");
  expect(isUncertainMutation(error)).toBe(false);
});

it("reports missing records and malformed slot responses", async () => {
  fetchMock.mockResolvedValueOnce(Response.json({ message: "Khung giờ không còn tồn tại." }, { status: 404 }));
  const missing = await createBooking("lead-1", "slot-1").catch((value: unknown) => value);
  expect(errorMessage(missing)).toContain("Khung giờ không còn tồn tại");
  expect(isUncertainMutation(missing)).toBe(false);

  fetchMock.mockResolvedValueOnce(Response.json([{ ...validSlot, booking: { id: "booking", lead: null } }]));
  const invalidSlots = await getSlots().catch((value: unknown) => value);
  expect(errorMessage(invalidSlots)).toContain("không hợp lệ");
});

it("times out stalled requests and warns that a mutation may have succeeded", async () => {
  jest.useFakeTimers();
  fetchMock.mockImplementationOnce((_input, init) => new Promise((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
  }));
  const result = createBooking("lead-1", "slot-1").catch((value: unknown) => value);
  await jest.advanceTimersByTimeAsync(15000);
  const timeout = await result;
  expect(errorMessage(timeout)).toContain("quá lâu");
  expect(isUncertainMutation(timeout)).toBe(true);
});
