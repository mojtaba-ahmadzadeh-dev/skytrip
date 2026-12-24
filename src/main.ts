import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './module/app/app.module.js';
import { SwaggerConfigInit } from './config/swagger.config.js';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(cookieParser());
  app.enableCors({
    origin: ['http://127.0.0.1:5500', 'http://localhost:5500'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,

      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );
  SwaggerConfigInit(app);
  const port = Number(process.env.PORT) || 3000;
  await app.listen(port, () => {
    console.log('====================================');
    console.log(`Server: http://localhost:${port}`);
    console.log(`Swagger: http://localhost:${port}/swagger`);
    console.log('CORS: Enabled');
    console.log('====================================');
  });
}

bootstrap();
