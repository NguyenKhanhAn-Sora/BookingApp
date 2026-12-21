import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const status =
      exception instanceof HttpException ? exception.getStatus() : 500;
    const body =
      exception instanceof HttpException ? exception.getResponse() : null;
    const detail =
      typeof body === 'object' && body !== null && 'message' in body
        ? body.message
        : undefined;

    let message: string | string[];
    let error: string;
    if (status === 400) {
      message =
        Array.isArray(detail) &&
        detail.every((item: unknown) => typeof item === 'string')
          ? detail
          : 'Dữ liệu gửi đi không hợp lệ. Vui lòng kiểm tra lại.';
      error = 'Dữ liệu không hợp lệ';
    } else if (status === 404) {
      const known = [
        'Khách hàng không còn tồn tại.',
        'Khung giờ không còn tồn tại.',
        'Khách hàng hoặc khung giờ không còn tồn tại.',
      ];
      message =
        typeof detail === 'string' && known.includes(detail)
          ? detail
          : 'Không tìm thấy dữ liệu hoặc đường dẫn yêu cầu.';
      error = 'Không tìm thấy';
    } else if (status === 409) {
      const known = [
        'Khung giờ này đã được đặt. Vui lòng chọn giờ khác.',
        'Số điện thoại này đã được đặt lịch.',
        'Số điện thoại này đã đăng ký và đang chờ đặt lịch.',
      ];
      message =
        typeof detail === 'string' && known.includes(detail)
          ? detail
          : 'Yêu cầu bị xung đột với dữ liệu hiện tại.';
      error = 'Xung đột';
    } else if (status === 401 || status === 403) {
      message = 'Bạn không có quyền thực hiện thao tác này.';
      error = 'Không có quyền';
    } else if (status >= 500) {
      this.logger.error(
        'Yêu cầu không thể hoàn tất do lỗi máy chủ.',
        exception instanceof Error ? exception.stack : String(exception),
      );
      message = 'Hệ thống đang gặp lỗi. Vui lòng thử lại sau.';
      error = 'Lỗi máy chủ';
    } else {
      message = 'Không thể hoàn tất yêu cầu. Vui lòng thử lại.';
      error = 'Lỗi yêu cầu';
    }

    response.status(status).json({ statusCode: status, message, error });
  }
}
