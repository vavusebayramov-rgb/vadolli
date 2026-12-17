import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../offers/category.entity';
import { MetaController } from './meta.controller';

@Module({ imports: [TypeOrmModule.forFeature([Category])], controllers: [MetaController] })
export class MetaModule {}
