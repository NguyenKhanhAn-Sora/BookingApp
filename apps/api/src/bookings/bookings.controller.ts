import { Body, Controller, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorResponseDto, BookingResponseDto } from '../api-response.dto';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './create-booking.dto';

@ApiTags('Đặt phòng')
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Post()
  @ApiOperation({
    summary: 'Đặt phòng cho khách hàng',
    description:
      'Chọn khách hàng và khung giờ bằng UUID. Có thể đặt khác buổi mong muốn sau khi liên hệ khách hàng.',
  })
  @ApiCreatedResponse({
    description: 'Đặt phòng thành công.',
    type: BookingResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'UUID hoặc dữ liệu không hợp lệ.',
    type: ApiErrorResponseDto,
    example: {
      statusCode: 400,
      message: ['Thông tin khách hàng không hợp lệ.'],
      error: 'Dữ liệu không hợp lệ',
    },
  })
  @ApiNotFoundResponse({
    description: 'Khách hàng hoặc khung giờ không tồn tại.',
    type: ApiErrorResponseDto,
    example: {
      statusCode: 404,
      message: 'Khách hàng không còn tồn tại.',
      error: 'Không tìm thấy',
    },
  })
  @ApiConflictResponse({
    description: 'Khung giờ đã được đặt hoặc khách hàng đã có lịch.',
    type: ApiErrorResponseDto,
    examples: {
      trungGio: {
        summary: 'Khung giờ đã đặt',
        value: {
          statusCode: 409,
          message: 'Khung giờ này đã được đặt. Vui lòng chọn giờ khác.',
          error: 'Xung đột',
        },
      },
      trungKhach: {
        summary: 'Khách hàng đã có lịch',
        value: {
          statusCode: 409,
          message: 'Số điện thoại này đã được đặt lịch.',
          error: 'Xung đột',
        },
      },
    },
  })
  @ApiInternalServerErrorResponse({
    description: 'Lỗi máy chủ hoặc database.',
    type: ApiErrorResponseDto,
    example: {
      statusCode: 500,
      message: 'Hệ thống đang gặp lỗi. Vui lòng thử lại sau.',
      error: 'Lỗi máy chủ',
    },
  })
  create(@Body() data: CreateBookingDto) {
    return this.bookings.create(data);
  }
}
