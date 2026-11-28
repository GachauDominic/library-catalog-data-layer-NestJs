import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { calculateFine } from "./fine-calculator.js";
import { CreateBorrowRequestDto } from "./dto/create-borrow-request.dto.js";
import { UpdateBorrowRequestDto } from "./dto/update-borrow-request.dto.js";

const DAILY_FINE_RATE = Number(process.env.FINE_RATE_PER_DAY ?? 1);

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateBorrowRequestDto) {
    const book = await this.prisma.client.orm.public.Book.whereUnique({ id: dto.bookId }).first();
    if (!book) throw new NotFoundException(`Book ${dto.bookId} not found`);
    return this.prisma.client.orm.public.BorrowRequest.create({
      userId,
      bookId: dto.bookId,
      status: "PENDING",
      fineAmount: 0,
    });
  }

  async findAll() {
    return this.prisma.client.orm.public.BorrowRequest
      .orderBy((request) => request.requestedAt.desc())
      .all();
  }

  async update(id: string, dto: UpdateBorrowRequestDto) {
    const existing = await this.prisma.client.orm.public.BorrowRequest.whereUnique({ id }).first();
    if (!existing) throw new NotFoundException(`Borrow request ${id} not found`);

    const returnedAt = dto.returnedAt ? new Date(dto.returnedAt) : new Date();
    const dueDate = dto.dueDate ? new Date(dto.dueDate) : existing.dueDate;
    const fineAmount = dto.status === "RETURNED" && dueDate
      ? calculateFine(dueDate, returnedAt, DAILY_FINE_RATE)
      : existing.fineAmount;
    const updated = await this.prisma.client.orm.public.BorrowRequest
      .whereUnique({ id })
      .update({
        status: dto.status,
        ...(dto.dueDate ? { dueDate } : {}),
        ...(dto.status === "RETURNED" ? { returnedAt, fineAmount } : {}),
      });
    return updated;
  }
}
