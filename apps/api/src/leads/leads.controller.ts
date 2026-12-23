import { Body, Controller, Get, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiInternalServerErrorResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorResponseDto, LeadResponseDto } from '../api-response.dto';
import { CreateLeadDto } from './create-lead.dto';
import { LeadsService } from './leads.service';

@ApiTags('Khách hàng')
@ApiInternalServerErrorResponse({
  description: 'Lỗi máy chủ hoặc database.',
  type: ApiErrorResponseDto,
  example: {
    statusCode: 500,
    message: 'Hệ thống đang gặp lỗi. Vui lòng thử lại sau.',
    error: 'Lỗi máy chủ',
  },
})
@Controller('leads')
export class LeadsController {
  constructor(private readonly leads: LeadsService) {}

  @Post()
  @ApiOperation({
    summary: 'Đăng ký thông tin khách hàng',
    description:
      'Nhận họ tên, số điện thoại và buổi mong muốn. Số điện thoại đã đăng ký sẽ bị từ chối.',
  })
  @ApiCreatedResponse({
    description: 'Đăng ký thành công.',
    type: LeadResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Dữ liệu không hợp lệ.',
    type: ApiErrorResponseDto,
    example: {
      statusCode: 400,
      message: ['Vui lòng chọn buổi mong muốn.'],
      error: 'Dữ liệu không hợp lệ',
    },
  })
  @ApiConflictResponse({
    description: 'Số điện thoại đã đăng ký hoặc đã được đặt lịch.',
    type: ApiErrorResponseDto,
    examples: {
      dangCho: {
        summary: 'Đã đăng ký',
        value: {
          statusCode: 409,
          message: 'Số điện thoại này đã đăng ký và đang chờ đặt lịch.',
          error: 'Xung đột',
        },
      },
      daDat: {
        summary: 'Đã đặt lịch',
        value: {
          statusCode: 409,
          message: 'Số điện thoại này đã được đặt lịch.',
          error: 'Xung đột',
        },
      },
    },
  })
  create(@Body() data: CreateLeadDto) {
    return this.leads.create(data);
  }

  @Get()
  @ApiOperation({
    summary: 'Lấy danh sách khách hàng',
    description: 'Khách hàng mới nhất được trả về trước.',
  })
  @ApiOkResponse({ type: LeadResponseDto, isArray: true })
  findAll() {
    return this.leads.findAll();
  }
}
