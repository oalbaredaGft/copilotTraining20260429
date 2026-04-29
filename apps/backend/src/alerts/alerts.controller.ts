import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import { AlertsService } from './alerts.service';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import {
  AlertActionBodySchema,
  type Alert,
  type AlertStatus,
  type AuthUser,
  type Severity,
} from '@iot/contracts';

@Controller('alerts')
export class AlertsController {
  constructor(private readonly alerts: AlertsService) {}

  @Roles('viewer', 'operator', 'admin')
  @Get()
  list(
    @Query('status') status?: AlertStatus,
    @Query('severity') severity?: Severity,
    @Query('device_id') device_id?: string,
  ): { items: Alert[]; count: number } {
    const items = this.alerts.list({ status, severity, device_id });
    return { items, count: items.length };
  }

  @Roles('operator', 'admin')
  @Patch(':id/ack')
  @HttpCode(200)
  ack(
    @Param('id') id: string,
    @Body() body: unknown,
    @CurrentUser() user: AuthUser,
  ): Alert {
    const parsed = AlertActionBodySchema.parse(body ?? {});
    return this.alerts.ack(id, user, parsed.message);
  }

  @Roles('operator', 'admin')
  @Patch(':id/resolve')
  @HttpCode(200)
  resolve(
    @Param('id') id: string,
    @Body() body: unknown,
    @CurrentUser() user: AuthUser,
  ): Alert {
    const parsed = AlertActionBodySchema.parse(body ?? {});
    return this.alerts.resolve(id, user, parsed.message);
  }

  /**
   * Silenciamiento permitido para operator y admin (decisión MVP).
   */
  @Roles('operator', 'admin')
  @Patch(':id/silence')
  @HttpCode(200)
  silence(
    @Param('id') id: string,
    @Body() body: unknown,
    @CurrentUser() user: AuthUser,
  ): Alert {
    const parsed = AlertActionBodySchema.parse(body ?? {});
    return this.alerts.silence(id, user, parsed.message);
  }
}
