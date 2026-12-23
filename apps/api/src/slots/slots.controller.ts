import { Controller, Get } from '@nestjs/common';
import {
  ApiInternalServerErrorResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorResponseDto, SlotResponseDto } from '../api-response.dto';
import { SlotsService } from './slots.service';

@ApiTags('Khung giờ')
@Controller('slots')
export class SlotsController {
  constructor(private readonly slots: SlotsService) {}

  @Get()
  @ApiOperation({
    summary: 'Xem danh sách khung giờ',
    description:
      'Trả về các khung giờ theo thứ tự thời gian; khung đã đặt kèm tên khách hàng.',
  })
  @ApiOkResponse({ type: SlotResponseDto, isArray: true })
  @ApiInternalServerErrorResponse({
    description: 'Lỗi máy chủ hoặc database.',
    type: ApiErrorResponseDto,
    example: {
      statusCode: 500,
      message: 'Hệ thống đang gặp lỗi. Vui lòng thử lại sau.',
      error: 'Lỗi máy chủ',
    },
  })
  findAll() {
    return this.slots.findAll();
  }
}
