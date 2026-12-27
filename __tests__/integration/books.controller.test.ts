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
import { BooksController } from "../../src/books/books.controller.js";
import { BooksService } from "../../src/books/books.service.js";

const booksServiceMock = {
  findAll: jest.fn<(...args: any[]) => Promise<any>>(),
  findOne: jest.fn<(...args: any[]) => Promise<any>>(),
  create: jest.fn<(...args: any[]) => Promise<any>>(),
  update: jest.fn<(...args: any[]) => Promise<any>>(),
  remove: jest.fn<(...args: any[]) => Promise<any>>(),
};

class AllowGuard implements CanActivate {
  canActivate(_context: ExecutionContext): boolean {
    return true;
  }
}

@Module({
  controllers: [BooksController],
  providers: [
    { provide: BooksService, useValue: booksServiceMock },
    AllowGuard,
  ],
})
class BooksControllerTestModule {}

describe("BooksController (integration)", () => {
  const book = {
    id: "0f6e8b58-6c73-4b82-a331-04dbdfbfb29c",
    title: "The Dispossessed",
    author: "Ursula K. Le Guin",
    genreId: "c4ea5f8d-43b2-4c6a-8c92-991dce8df25a",
    totalCopies: 3,
    genre: {
      id: "c4ea5f8d-43b2-4c6a-8c92-991dce8df25a",
      name: "Science Fiction",
    },
  };
  let app: INestApplication;

  beforeAll(async () => {
    for (const handler of [
      BooksController.prototype.create,
      BooksController.prototype.update,
      BooksController.prototype.remove,
    ]) {
      Reflect.defineMetadata(GUARDS_METADATA, [AllowGuard], handler);
    }
    app = await NestFactory.create(BooksControllerTestModule, {
      logger: false,
    });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  beforeEach(() => {
    jest.resetAllMocks();
  });

  afterAll(async () => {
    await app?.close();
  });

  it("GET /books returns the book list and forwards query filters", async () => {
    booksServiceMock.findAll.mockResolvedValue([book]);

    await request(app.getHttpServer())
      .get("/books")
      .query({ genreId: book.genreId, search: "Le Guin", page: 2, limit: 5 })
      .expect(200)
      .expect([book]);

    expect(booksServiceMock.findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        genreId: book.genreId,
        search: "Le Guin",
        page: 2,
        limit: 5,
      }),
    );
  });

  it("GET /books/:id returns one book", async () => {
    booksServiceMock.findOne.mockResolvedValue(book);

    await request(app.getHttpServer())
      .get(`/books/${book.id}`)
      .expect(200)
      .expect(book);

    expect(booksServiceMock.findOne).toHaveBeenCalledWith(book.id);
  });

  it("GET /books/:id rejects an invalid UUID", async () => {
    await request(app.getHttpServer()).get("/books/not-a-uuid").expect(400);
    expect(booksServiceMock.findOne).not.toHaveBeenCalled();
  });

  it("POST /books creates a book", async () => {
    booksServiceMock.create.mockResolvedValue(book);
    const body = {
      title: book.title,
      author: book.author,
      genreId: book.genreId,
      totalCopies: book.totalCopies,
    };

    await request(app.getHttpServer())
      .post("/books")
      .send(body)
      .expect(201)
      .expect(book);

    expect(booksServiceMock.create).toHaveBeenCalledWith(body);
  });

  it.each([
    [
      "empty title",
      { title: "", author: book.author, genreId: book.genreId, totalCopies: 1 },
    ],
    [
      "invalid genre UUID",
      {
        title: book.title,
        author: book.author,
        genreId: "bad-id",
        totalCopies: 1,
      },
    ],
    [
      "non-positive copy count",
      {
        title: book.title,
        author: book.author,
        genreId: book.genreId,
        totalCopies: 0,
      },
    ],
    [
      "unknown property",
      {
        title: book.title,
        author: book.author,
        genreId: book.genreId,
        totalCopies: 1,
        extra: true,
      },
    ],
  ])("POST /books rejects %s", async (_description, body) => {
    await request(app.getHttpServer()).post("/books").send(body).expect(400);
    expect(booksServiceMock.create).not.toHaveBeenCalled();
  });

  it("PATCH /books/:id updates a book", async () => {
    const updated = { ...book, title: "The Left Hand of Darkness" };
    booksServiceMock.update.mockResolvedValue(updated);

    await request(app.getHttpServer())
      .patch(`/books/${book.id}`)
      .send({ title: updated.title })
      .expect(200)
      .expect(updated);

    expect(booksServiceMock.update).toHaveBeenCalledWith(book.id, {
      title: updated.title,
    });
  });

  it("PATCH /books/:id rejects an invalid UUID", async () => {
    await request(app.getHttpServer())
      .patch("/books/not-a-uuid")
      .send({ title: "Updated title" })
      .expect(400);
    expect(booksServiceMock.update).not.toHaveBeenCalled();
  });

  it("DELETE /books/:id removes and returns a book", async () => {
    booksServiceMock.remove.mockResolvedValue(book);

    await request(app.getHttpServer())
      .delete(`/books/${book.id}`)
      .expect(200)
      .expect(book);

    expect(booksServiceMock.remove).toHaveBeenCalledWith(book.id);
  });
});
