import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
// Import any entities, services, or controllers here if needed
// Example: import { User } from './user.entity';
// Example: import { UsersService } from './users.service';
// Example: import { UsersController } from './users.controller';

@Module({
  imports: [
    // TypeOrmModule.forFeature([User]), // Uncomment and add entities if using TypeORM
  ],
  controllers: [
    // UsersController, // Uncomment and add controllers
  ],
  providers: [
    // UsersService, // Uncomment and add services
  ],
  exports: [
    // UsersService, // Uncomment if exporting services
  ],
})
export class UsersModule {}