import { Controller, Post, Body, UseGuards, Req } from '@nestjs/common';
import { CopilotService } from './copilot.service';
import { JwtAuthGuard } from '../auth/auth.guard';

@Controller('copilot')
@UseGuards(JwtAuthGuard)
export class CopilotController {
  constructor(private copilotService: CopilotService) {}

  @Post('query')
  query(@Req() req: any, @Body() body: { question: string }) {
    return this.copilotService.query(req.organizationId, body.question);
  }
}
