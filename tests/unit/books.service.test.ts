import { NotFoundException } from "@nestjs/common";
import { jest } from "@jest/globals";
/// <reference types="jest" />
import { BooksService } from "../../src/books/books.service.js";
import type { CreateBookDto } from "../../src/books/dto/create-book.dto.js";
import type { UpdateBookDto } from "../../src/books/dto/update-book.dto.js";
import type { FindBooksQueryDto } from "../../src/books/dto/find-books-query.dto.js";
import type { PrismaService } from "../../src/prisma/prisma.service.js";

describe("BooksService", () => {
  type AnyMock = jest.Mock<(...args: any[]) => any>;
  const book = {
    id: "book-id",
    title: "The Dispossessed",
    author: "Ursula K. Le Guin",
    genreId: "genre-id",
    totalCopies: 3,
    genre: { id: "genre-id", name: "Science Fiction" },
  };
  let service: BooksService;
  let prisma: PrismaService;
  let bookModel: {
    where: AnyMock;
    include: AnyMock;
    orderBy: AnyMock;
    offset: AnyMock;
    limit: AnyMock;
    all: AnyMock;
    whereUnique: AnyMock;
    first: AnyMock;
    create: AnyMock;
    update: AnyMock;
    delete: AnyMock;
  };

  beforeAll(() => {
    bookModel = {
      where: jest.fn<(...args: any[]) => any>(),
      include: jest.fn<(...args: any[]) => any>(),
      orderBy: jest.fn<(...args: any[]) => any>(),
      offset: jest.fn<(...args: any[]) => any>(),
      limit: jest.fn<(...args: any[]) => any>(),
      all: jest.fn<(...args: any[]) => any>(),
      whereUnique: jest.fn<(...args: any[]) => any>(),
      first: jest.fn<(...args: any[]) => any>(),
      create: jest.fn<(...args: any[]) => any>(),
      update: jest.fn<(...args: any[]) => any>(),
      delete: jest.fn<(...args: any[]) => any>(),
    };
    prisma = {
      client: { orm: { public: { Book: bookModel } } },
    } as unknown as PrismaService;
    service = new BooksService(prisma);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    bookModel.where.mockReturnValue(bookModel);
    bookModel.include.mockReturnValue(bookModel);
    bookModel.orderBy.mockReturnValue(bookModel);
    bookModel.offset.mockReturnValue(bookModel);
    bookModel.limit.mockReturnValue(bookModel);
    bookModel.whereUnique.mockReturnValue(bookModel);
  });

  describe("findAll", () => {
    it("returns matching books and applies the requested pagination", async () => {
      const books = [book];
      const query: FindBooksQueryDto = {
        genreId: book.genreId,
        search: "100%_real\\book",
        page: 2,
        limit: 5,
      };
      bookModel.all.mockResolvedValue(books);

      await expect(service.findAll(query)).resolves.toEqual(books);

      expect(bookModel.where).toHaveBeenCalledTimes(1);
      expect(bookModel.include).toHaveBeenCalledWith("genre");
      expect(bookModel.orderBy).toHaveBeenCalledTimes(1);
      expect(bookModel.offset).toHaveBeenCalledWith(5);
      expect(bookModel.limit).toHaveBeenCalledWith(5);
      expect(bookModel.all).toHaveBeenCalledTimes(1);
    });

    it("uses default pagination when values are omitted", async () => {
      bookModel.all.mockResolvedValue([book]);

      await expect(service.findAll({} as FindBooksQueryDto)).resolves.toEqual([
        book,
      ]);

      expect(bookModel.offset).toHaveBeenCalledWith(0);
      expect(bookModel.limit).toHaveBeenCalledWith(20);
    });
  });

  describe("findOne", () => {
    it("returns the requested book with its genre", async () => {
      bookModel.first.mockResolvedValue(book);

      await expect(service.findOne(book.id)).resolves.toEqual(book);

      expect(bookModel.whereUnique).toHaveBeenCalledWith({ id: book.id });
      expect(bookModel.include).toHaveBeenCalledWith("genre");
      expect(bookModel.first).toHaveBeenCalledTimes(1);
    });

    it("throws NotFoundException if the book does not exist", async () => {
      bookModel.first.mockResolvedValue(null);

      await expect(service.findOne(book.id)).rejects.toThrow(
        new NotFoundException(`Book ${book.id} not found`),
      );
    });
  });

  describe("create", () => {
    it("creates a book and returns the created record", async () => {
      const dto: CreateBookDto = {
        title: book.title,
        author: book.author,
        genreId: book.genreId,
        totalCopies: book.totalCopies,
        publishedAt: "1974-05-01T00:00:00.000Z",
      };
      bookModel.create.mockResolvedValue({ id: book.id });
      bookModel.first.mockResolvedValue(book);

      await expect(service.create(dto)).resolves.toEqual(book);

      expect(bookModel.create).toHaveBeenCalledWith({
        title: dto.title,
        author: dto.author,
        genreId: dto.genreId,
        totalCopies: dto.totalCopies,
        publishedAt: new Date("1974-05-01T00:00:00.000Z"),
      });
      expect(bookModel.whereUnique).toHaveBeenCalledWith({ id: book.id });
    });

    it("keeps publishedAt null when explicitly supplied as null", async () => {
      const dto: CreateBookDto = {
        title: book.title,
        author: book.author,
        genreId: book.genreId,
        totalCopies: book.totalCopies,
        publishedAt: null,
      };
      bookModel.create.mockResolvedValue({ id: book.id });
      bookModel.first.mockResolvedValue(book);

      await service.create(dto);

      expect(bookModel.create).toHaveBeenCalledWith({
        title: dto.title,
        author: dto.author,
        genreId: dto.genreId,
        totalCopies: dto.totalCopies,
        publishedAt: null,
      });
    });
  });

  describe("update", () => {
    it("updates an existing book and returns its refreshed record", async () => {
      const dto: UpdateBookDto = {
        title: "The Left Hand of Darkness",
        publishedAt: "1969-03-01T00:00:00.000Z",
      };
      const updatedBook = { ...book, ...dto };
      bookModel.first
        .mockResolvedValueOnce(book)
        .mockResolvedValueOnce(updatedBook);
      bookModel.update.mockResolvedValue({ id: book.id });

      await expect(service.update(book.id, dto)).resolves.toEqual(updatedBook);

      expect(bookModel.update).toHaveBeenCalledWith({
        title: dto.title,
        publishedAt: new Date("1969-03-01T00:00:00.000Z"),
      });
      expect(bookModel.first).toHaveBeenCalledTimes(2);
    });

    it("throws NotFoundException if the book does not exist", async () => {
      bookModel.first.mockResolvedValue(null);

      await expect(
        service.update(book.id, { title: "Updated" }),
      ).rejects.toThrow(new NotFoundException(`Book ${book.id} not found`));

      expect(bookModel.update).not.toHaveBeenCalled();
    });

    it("throws NotFoundException if the update returns no book", async () => {
      bookModel.first.mockResolvedValue(book);
      bookModel.update.mockResolvedValue(null);

      await expect(
        service.update(book.id, { title: "Updated" }),
      ).rejects.toThrow(new NotFoundException(`Book ${book.id} not found`));
    });
  });

  describe("remove", () => {
    it("deletes and returns an existing book", async () => {
      bookModel.delete.mockResolvedValue(book);

      await expect(service.remove(book.id)).resolves.toEqual(book);

      expect(bookModel.whereUnique).toHaveBeenCalledWith({ id: book.id });
      expect(bookModel.delete).toHaveBeenCalledTimes(1);
    });

    it("throws NotFoundException if the book does not exist", async () => {
      bookModel.delete.mockResolvedValue(null);

      await expect(service.remove(book.id)).rejects.toThrow(
        new NotFoundException(`Book ${book.id} not found`),
      );
    });
  });
});
