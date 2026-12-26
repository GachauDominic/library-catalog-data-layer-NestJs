import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
/// <reference types="jest" />
import { BookingsService } from "../../src/bookings/bookings.service.js";
import type { CreateBookingDto } from "../../src/bookings/dto/create-booking.dto.js";
import type { PrismaService } from "../../src/prisma/prisma.service.js";

describe("BookingsService", () => {
  type AnyMock = jest.Mock<(...args: any[]) => any>;
  const userId = "user-id";
  const spaceId = "0f6e8b58-6c73-4b82-a331-04dbdfbfb29c";
  const dto: CreateBookingDto = {
    spaceId,
    startsAt: "2030-05-01T10:00:00.000Z",
    endsAt: "2030-05-01T11:00:00.000Z",
  };
  let service: BookingsService;
  let spaceModel: { whereUnique: AnyMock; first: AnyMock };
  let bookingModel: {
    where: AnyMock;
    first: AnyMock;
    create: AnyMock;
    orderBy: AnyMock;
    all: AnyMock;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    spaceModel = {
      whereUnique: jest.fn<(...args: any[]) => any>(),
      first: jest.fn<(...args: any[]) => any>(),
    };
    bookingModel = {
      where: jest.fn<(...args: any[]) => any>(),
      first: jest.fn<(...args: any[]) => any>(),
      create: jest.fn<(...args: any[]) => any>(),
      orderBy: jest.fn<(...args: any[]) => any>(),
      all: jest.fn<(...args: any[]) => any>(),
    };
    spaceModel.whereUnique.mockReturnValue({ first: spaceModel.first });
    bookingModel.where.mockReturnValue({ first: bookingModel.first });
    bookingModel.orderBy.mockReturnValue({ all: bookingModel.all });
    const prisma = {
      client: { orm: { public: { Space: spaceModel, Booking: bookingModel } } },
    };
    service = new BookingsService(prisma as unknown as PrismaService);
  });

  it("creates a confirmed booking after checking the space and conflicts", async () => {
    const booking = {
      userId,
      spaceId,
      startsAt: new Date(dto.startsAt),
      endsAt: new Date(dto.endsAt),
      status: "CONFIRMED",
    };
    spaceModel.first.mockResolvedValue({ id: spaceId });
    bookingModel.first.mockResolvedValue(null);
    bookingModel.create.mockResolvedValue(booking);

    await expect(service.create(userId, dto)).resolves.toEqual(booking);
    expect(spaceModel.whereUnique).toHaveBeenCalledWith({ id: spaceId });
    expect(bookingModel.where).toHaveBeenCalledTimes(1);
    expect(bookingModel.create).toHaveBeenCalledWith(booking);
  });

  it("rejects a booking whose end is not after its start", async () => {
    await expect(
      service.create(userId, { ...dto, endsAt: dto.startsAt }),
    ).rejects.toThrow(BadRequestException);
    expect(spaceModel.whereUnique).not.toHaveBeenCalled();
  });

  it("throws when the requested space does not exist", async () => {
    spaceModel.first.mockResolvedValue(null);
    await expect(service.create(userId, dto)).rejects.toThrow(
      new NotFoundException(`Space ${spaceId} not found`),
    );
    expect(bookingModel.where).not.toHaveBeenCalled();
  });

  it("throws when the space already has an overlapping confirmed booking", async () => {
    spaceModel.first.mockResolvedValue({ id: spaceId });
    bookingModel.first.mockResolvedValue({ id: "existing-booking" });
    await expect(service.create(userId, dto)).rejects.toThrow(
      ConflictException,
    );
    expect(bookingModel.create).not.toHaveBeenCalled();
  });

  it("returns bookings ordered by start time", async () => {
    const bookings = [{ id: "booking-id" }];
    bookingModel.all.mockResolvedValue(bookings);
    await expect(service.findAll()).resolves.toEqual(bookings);
    expect(bookingModel.orderBy).toHaveBeenCalledTimes(1);
    expect(bookingModel.all).toHaveBeenCalledTimes(1);
  });
});
