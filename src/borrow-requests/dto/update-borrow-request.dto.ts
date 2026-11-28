import { IsDateString, IsIn, IsOptional } from "class-validator";

export const BorrowStatus = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  BORROWED: "BORROWED",
  RETURNED: "RETURNED",
} as const;

export class UpdateBorrowRequestDto {
  @IsIn(Object.values(BorrowStatus))
  status!: (typeof BorrowStatus)[keyof typeof BorrowStatus];

  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  @IsDateString()
  returnedAt?: string;
}
