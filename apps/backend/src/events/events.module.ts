import { Module } from '@nestjs/common';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { InMemoryEventRepository } from './event.repository';

@Module({
  controllers: [EventsController],
  providers: [EventsService, InMemoryEventRepository],
  exports: [EventsService],
})
export class EventsModule {}
