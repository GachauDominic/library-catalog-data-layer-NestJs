import "reflect-metadata";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
/// <reference types="jest" />
import {
  CanActivate,
  ExecutionContext,
  INestApplication,
  Module,
  ValidationPipe,
} from "@nestjs/common";
import { GUARDS_METADATA } from "@nestjs/common/constants";
import { NestFactory } from "@nestjs/core";
import request from "supertest";
import { BorrowRequestsController } from "../../src/borrow-requests/borrow-requests.controller.js";
import { BorrowRequestsService } from "../../src/borrow-requests/borrow-requests.service.js";

const borrowRequestsServiceMock = {
  create: jest.fn<(...args: any[]) => Promise<any>>(),
  findAll: jest.fn<(...args: any[]) => Promise<any>>(),
  update: jest.fn<(...args: any[]) => Promise<any>>(),
};
class AllowGuard implements CanActivate {
  canActivate(_context: ExecutionContext): boolean {
    return true;
  }
}
@Module({
  controllers: [BorrowRequestsController],
  providers: [
    { provide: BorrowRequestsService, useValue: borrowRequestsServiceMock },
    AllowGuard,
  ],
})
class BorrowRequestsControllerTestModule {}

describe("BorrowRequestsController (integration)", () => {
  const userId = "user-id";
  const requestId = "0f6e8b58-6c73-4b82-a331-04dbdfbfb29c";
  const bookId = "47d0e1a2-5b4a-46c5-a3c1-83f458d2380d";
  const borrowRequest = {
    id: requestId,
    userId,
    bookId,
    status: "PENDING",
    fineAmount: 0,
  };
  let app: INestApplication;

  beforeAll(async () => {
    Reflect.defineMetadata(
      GUARDS_METADATA,
      [AllowGuard],
      BorrowRequestsController,
    );
    for (const handler of [
      BorrowRequestsController.prototype.findAll,
      BorrowRequestsController.prototype.update,
    ]) {
      Reflect.defineMetadata(GUARDS_METADATA, [AllowGuard], handler);
    }
    app = await NestFactory.create(BorrowRequestsControllerTestModule, {
      logger: false,
    });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.use((req: any, _res: any, next: () => void) => {
      req.user = { userId, role: "LIBRARIAN" };
      next();
    });
    await app.init();
  });
  beforeEach(() => {
    jest.resetAllMocks();
  });
  afterAll(async () => {
    await app?.close();
  });

  it("POST /borrow-requests creates a request for the authenticated user", async () => {
    borrowRequestsServiceMock.create.mockResolvedValue(borrowRequest);
    await request(app.getHttpServer())
      .post("/borrow-requests")
      .send({ bookId })
      .expect(201)
      .expect(borrowRequest);
    expect(borrowRequestsServiceMock.create).toHaveBeenCalledWith(userId, {
      bookId,
    });
  });

  it.each([
    ["invalid book UUID", { bookId: "invalid" }],
    ["unknown properties", { bookId, extra: true }],
  ])("POST /borrow-requests rejects %s", async (_description, body) => {
    await request(app.getHttpServer())
      .post("/borrow-requests")
      .send(body)
      .expect(400);
    expect(borrowRequestsServiceMock.create).not.toHaveBeenCalled();
  });

  it("GET /borrow-requests returns all requests", async () => {
    borrowRequestsServiceMock.findAll.mockResolvedValue([borrowRequest]);
    await request(app.getHttpServer())
      .get("/borrow-requests")
      .expect(200)
      .expect([borrowRequest]);
    expect(borrowRequestsServiceMock.findAll).toHaveBeenCalledTimes(1);
  });

  it("PATCH /borrow-requests/:id updates a request", async () => {
    const updated = { ...borrowRequest, status: "APPROVED" };
    borrowRequestsServiceMock.update.mockResolvedValue(updated);
    await request(app.getHttpServer())
      .patch(`/borrow-requests/${requestId}`)
      .send({ status: "APPROVED" })
      .expect(200)
      .expect(updated);
    expect(borrowRequestsServiceMock.update).toHaveBeenCalledWith(requestId, {
      status: "APPROVED",
    });
  });

  it("PATCH /borrow-requests/:id rejects an invalid UUID", async () => {
    await request(app.getHttpServer())
      .patch("/borrow-requests/not-a-uuid")
      .send({ status: "APPROVED" })
      .expect(400);
    expect(borrowRequestsServiceMock.update).not.toHaveBeenCalled();
  });

  it("PATCH /borrow-requests/:id rejects an invalid status", async () => {
    await request(app.getHttpServer())
      .patch(`/borrow-requests/${requestId}`)
      .send({ status: "UNKNOWN" })
      .expect(400);
    expect(borrowRequestsServiceMock.update).not.toHaveBeenCalled();
  });
});
