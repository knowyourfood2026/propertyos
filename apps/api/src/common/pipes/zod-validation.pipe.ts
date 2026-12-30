import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { ZodSchema } from 'zod';

@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema: ZodSchema) {}

  transform(value: unknown) {
    const parsed = this.schema.safeParse(value);
    if (!parsed.success) {
      const flat = parsed.error.flatten();
      const firstField = Object.entries(flat.fieldErrors)[0];
      const detailMsg = firstField
        ? `${firstField[0]}: ${(firstField[1] as string[]).join(', ')}`
        : flat.formErrors.join(', ');
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: detailMsg || 'Invalid request payload',
        details: flat,
      });
    }
    return parsed.data;
  }
}
