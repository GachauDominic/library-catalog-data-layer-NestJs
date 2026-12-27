import { NotFoundException } from "@nestjs/common";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
/// <reference types="jest" />
import { BorrowRequestsService } from "../../src/borrow-requests/borrow-requests.service.js";
import type { CreateBorrowRequestDto } from "../../src/borrow-requests/dto/create-borrow-request.dto.js";
import type { UpdateBorrowRequestDto } from "../../src/borrow-requests/dto/update-borrow-request.dto.js";
import type { PrismaService } from "../../src/prisma/prisma.service.js";

describe("BorrowRequestsService", () => {
  type AnyMock = jest.Mock<(...args: any[]) => any>;
  const userId = "user-id";
  const bookId = "0f6e8b58-6c73-4b82-a331-04dbdfbfb29c";
  const requestId = "request-id";
  let service: BorrowRequestsService;
  let bookModel: { whereUnique: AnyMock; first: AnyMock };
  let requestModel: { whereUnique: AnyMock; first: AnyMock; create: AnyMock; orderBy: AnyMock; all: AnyMock; update: AnyMock };

  beforeEach(() => {
    bookModel = { whereUnique: jest.fn<(...args: any[]) => any>(), first: jest.fn<(...args: any[]) => any>() };
    requestModel = {
      whereUnique: jest.fn<(...args: any[]) => any>(), first: jest.fn<(...args: any[]) => any>(),
      create: jest.fn<(...args: any[]) => any>(), orderBy: jest.fn<(...args: any[]) => any>(),
      all: jest.fn<(...args: any[]) => any>(), update: jest.fn<(...args: any[]) => any>(),
    };
    bookModel.whereUnique.mockReturnValue({ first: bookModel.first });
    requestModel.whereUnique.mockReturnValue({ first: requestModel.first, update: requestModel.update });
    requestModel.orderBy.mockReturnValue({ all: requestModel.all });
    const prisma = { client: { orm: { public: { Book: bookModel, BorrowRequest: requestModel } } } };
    service = new BorrowRequestsService(prisma as unknown as PrismaService);
  });

  it("creates a pending request with no fine", async () => {
    const dto: CreateBorrowRequestDto = { bookId };
    const created = { id: requestId, userId, bookId, status: "PENDING", fineAmount: 0 };
    bookModel.first.mockResolvedValue({ id: bookId });
    requestModel.create.mockResolvedValue(created);
    await expect(service.create(userId, dto)).resolves.toEqual(created);
    expect(bookModel.whereUnique).toHaveBeenCalledWith({ id: bookId });
    expect(requestModel.create).toHaveBeenCalledWith({ userId, bookId, status: "PENDING", fineAmount: 0 });
  });

  it("throws when the requested book does not exist", async () => {
    bookModel.first.mockResolvedValue(null);
    await expect(service.create(userId, { bookId })).rejects.toThrow(new NotFoundException(`Book ${bookId} not found`));
    expect(requestModel.create).not.toHaveBeenCalled();
  });

  it("returns requests ordered by most recent request date", async () => {
    const requests = [{ id: requestId }];
    requestModel.all.mockResolvedValue(requests);
    await expect(service.findAll()).resolves.toEqual(requests);
    expect(requestModel.orderBy).toHaveBeenCalledTimes(1);
    expect(requestModel.all).toHaveBeenCalledTimes(1);
  });

  it("updates a request and calculates a late return fine", async () => {
    const dueDate = new Date("2030-05-01T00:00:00.000Z");
    const returnedAt = new Date("2030-05-04T00:00:00.000Z");
    const existing = { id: requestId, dueDate, fineAmount: 0 };
    const updated = { ...existing, status: "RETURNED", returnedAt, fineAmount: 3 };
    requestModel.first.mockResolvedValue(existing);
    requestModel.update.mockResolvedValue(updated);
    const dto: UpdateBorrowRequestDto = { status: "RETURNED", returnedAt: returnedAt.toISOString() };
    await expect(service.update(requestId, dto)).resolves.toEqual(updated);
    expect(requestModel.whereUnique).toHaveBeenNthCalledWith(1, { id: requestId });
    expect(requestModel.update).toHaveBeenCalledWith({ status: "RETURNED", returnedAt, fineAmount: 3 });
  });

  it("preserves the existing fine for a non-return update", async () => {
    requestModel.first.mockResolvedValue({ id: requestId, fineAmount: 2 });
    requestModel.update.mockResolvedValue({ id: requestId, status: "APPROVED", fineAmount: 2 });
    await service.update(requestId, { status: "APPROVED" });
    expect(requestModel.update).toHaveBeenCalledWith({ status: "APPROVED" });
  });

  it("throws when the request to update does not exist", async () => {
    requestModel.first.mockResolvedValue(null);
    await expect(service.update(requestId, { status: "APPROVED" })).rejects.toThrow(new NotFoundException(`Borrow request ${requestId} not found`));
    expect(requestModel.update).not.toHaveBeenCalled();
  });
});
