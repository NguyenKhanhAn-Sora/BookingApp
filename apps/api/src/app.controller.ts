import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthResponseDto } from './api-response.dto';

@ApiTags('Hệ thống')
@Controller()
export class AppController {
  @Get('health')
  @ApiOperation({
    summary: 'Kiểm tra API đang chạy',
    description: 'Không kiểm tra lại kết nối database ở mỗi request.',
  })
  @ApiOkResponse({ type: HealthResponseDto })
  health(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
