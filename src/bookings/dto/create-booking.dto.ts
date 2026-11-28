import { IsDateString, IsUUID } from "class-validator";

export class CreateBookingDto {
  @IsUUID()
  spaceId!: string;

  @IsDateString()
  startsAt!: string;

  @IsDateString()
  endsAt!: string;
}
