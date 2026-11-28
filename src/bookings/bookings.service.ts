import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { and } from "@prisma/orm-postgres/orm-client";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateBookingDto } from "./dto/create-booking.dto.js";

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateBookingDto) {
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (startsAt >= endsAt) throw new BadRequestException("endsAt must be after startsAt");
    const space = await this.prisma.client.orm.public.Space.whereUnique({ id: dto.spaceId }).first();
    if (!space) throw new NotFoundException(`Space ${dto.spaceId} not found`);

    const conflict = await this.prisma.client.orm.public.Booking.where((booking) =>
      and(
        booking.spaceId.eq(dto.spaceId),
        booking.status.eq("CONFIRMED"),
        booking.startsAt.lt(endsAt),
        booking.endsAt.gt(startsAt),
      ),
    ).first();
    if (conflict) throw new ConflictException("The space is already booked for that time");

    return this.prisma.client.orm.public.Booking.create({
      userId,
      spaceId: dto.spaceId,
      startsAt,
      endsAt,
      status: "CONFIRMED",
    });
  }

  async findAll() {
    return this.prisma.client.orm.public.Booking.orderBy((booking) => booking.startsAt.asc()).all();
  }
}
