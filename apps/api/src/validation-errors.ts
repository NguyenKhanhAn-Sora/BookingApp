import { BadRequestException } from '@nestjs/common';
import { ValidationError } from 'class-validator';

const fieldMessages: Record<string, string> = {
  name: 'Họ tên không hợp lệ (tối đa 100 ký tự).',
  phone: 'Số điện thoại phải có 9–15 chữ số, có thể bắt đầu bằng dấu +.',
  preferredPeriod: 'Vui lòng chọn buổi mong muốn.',
  leadId: 'Thông tin khách hàng không hợp lệ.',
  slotId: 'Thông tin khung giờ không hợp lệ.',
};

export function validationException(errors: ValidationError[]) {
  const messages = new Set(
    errors.map((error) =>
      error.constraints?.whitelistValidation
        ? 'Dữ liệu chứa trường không được hỗ trợ.'
        : (fieldMessages[error.property] ??
          'Dữ liệu gửi đi không hợp lệ. Vui lòng kiểm tra lại.'),
    ),
  );
  return new BadRequestException([...messages]);
}
