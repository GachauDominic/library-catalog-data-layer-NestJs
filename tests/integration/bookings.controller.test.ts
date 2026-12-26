import "reflect-metadata";
import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
/// <reference types="jest" />
import { CanActivate, ExecutionContext, INestApplication, Module, ValidationPipe } from "@nestjs/common";
import { GUARDS_METADATA } from "@nestjs/common/constants";
import { NestFactory } from "@nestjs/core";
import request from "supertest";
import { BookingsController } from "../../src/bookings/bookings.controller.js";
import { BookingsService } from "../../src/bookings/bookings.service.js";

const bookingsServiceMock = {
  create: jest.fn<(...args: any[]) => Promise<any>>(),
  findAll: jest.fn<(...args: any[]) => Promise<any>>(),
};
class AllowGuard implements CanActivate { canActivate(_context: ExecutionContext): boolean { return true; } }
@Module({ controllers: [BookingsController], providers: [{ provide: BookingsService, useValue: bookingsServiceMock }, AllowGuard] })
class BookingsControllerTestModule {}

describe("BookingsController (integration)", () => {
  const userId = "user-id";
  const spaceId = "0f6e8b58-6c73-4b82-a331-04dbdfbfb29c";
  const booking = { id: "booking-id", userId, spaceId, startsAt: "2030-05-01T10:00:00.000Z", endsAt: "2030-05-01T11:00:00.000Z", status: "CONFIRMED" };
  let app: INestApplication;

  beforeAll(async () => {
    Reflect.defineMetadata(GUARDS_METADATA, [AllowGuard], BookingsController);
    Reflect.defineMetadata(GUARDS_METADATA, [AllowGuard], BookingsController.prototype.findAll);
    app = await NestFactory.create(BookingsControllerTestModule, { logger: false });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    app.use((req: any, _res: any, next: () => void) => { req.user = { userId, role: "LIBRARIAN" }; next(); });
    await app.init();
  });
  beforeEach(() => jest.resetAllMocks());
  afterAll(async () => { await app?.close(); });

  it("POST /bookings creates a booking for the authenticated user", async () => {
    bookingsServiceMock.create.mockResolvedValue(booking);
    const body = { spaceId, startsAt: booking.startsAt, endsAt: booking.endsAt };
    await request(app.getHttpServer()).post("/bookings").send(body).expect(201).expect(booking);
    expect(bookingsServiceMock.create).toHaveBeenCalledWith(userId, body);
  });

  it.each([
    ["invalid space UUID", { spaceId: "bad", startsAt: booking.startsAt, endsAt: booking.endsAt }],
    ["invalid start date", { spaceId, startsAt: "bad", endsAt: booking.endsAt }],
    ["unknown properties", { spaceId, startsAt: booking.startsAt, endsAt: booking.endsAt, extra: true }],
  ])("POST /bookings rejects %s", async (_description, body) => {
    await request(app.getHttpServer()).post("/bookings").send(body).expect(400);
    expect(bookingsServiceMock.create).not.toHaveBeenCalled();
  });

  it("GET /bookings returns the booking list", async () => {
    bookingsServiceMock.findAll.mockResolvedValue([booking]);
    await request(app.getHttpServer()).get("/bookings").expect(200).expect([booking]);
    expect(bookingsServiceMock.findAll).toHaveBeenCalledTimes(1);
  });
});
