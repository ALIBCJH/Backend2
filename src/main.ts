import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // CORS: adjust origins as needed
  app.enableCors({
    origin: ['http://localhost:5173', process.env.FRONTEND_URL || ''],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  // Cloud Run provides PORT via environment variable
  const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  await app.listen(port, '0.0.0.0');

  Logger.log(`🚀 Application is running on: http://0.0.0.0:${port}`);
}

bootstrap();
