import { Module, Global } from '@nestjs/common';
import { MockAuthProvider } from './mock-auth.provider';
import { AuthController } from './auth.controller';

@Global()
@Module({
  controllers: [AuthController],
  providers: [MockAuthProvider],
  exports: [MockAuthProvider],
})
export class AuthModule {}
