import { NotFoundException } from "@nestjs/common";
import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
/// <reference types="jest" />
import { GenresService } from "../../src/genres/genres.service.js";
import type { CreateGenreDto } from "../../src/genres/dto/create-genre.dto.js";
import type { UpdateGenreDto } from "../../src/genres/dto/update-genre.dto.js";
import type { PrismaService } from "../../src/prisma/prisma.service.js";

describe("GenresService", () => {
  type AnyMock = jest.Mock<(...args: any[]) => any>;
  const genre = { id: "genre-id", name: "Philosophy" };
  let service: GenresService;
  let prisma: PrismaService;
  let genreModel: {
    orderBy: AnyMock;
    whereUnique: AnyMock;
    first: AnyMock;
    update: AnyMock;
    delete: AnyMock;
    create: AnyMock;
    all: AnyMock;
  };

  beforeAll(() => {
    genreModel = {
      orderBy: jest.fn<(...args: any[]) => any>(),
      whereUnique: jest.fn<(...args: any[]) => any>(),
      first: jest.fn<(...args: any[]) => any>(),
      update: jest.fn<(...args: any[]) => any>(),
      delete: jest.fn<(...args: any[]) => any>(),
      create: jest.fn<(...args: any[]) => any>(),
      all: jest.fn<(...args: any[]) => any>(),
    };
    const client = {
      orm: { public: { Genre: genreModel } },
    };
    prisma = { client } as unknown as PrismaService;
    service = new GenresService(prisma);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("findAll", () => {
    it("returns all genres ordered by name ascending", async () => {
      const genres = [genre, { id: "genre-id-2", name: "Science" }];
      genreModel.orderBy.mockReturnValue({ all: genreModel.all });
      genreModel.all.mockResolvedValue(genres);

      await expect(service.findAll()).resolves.toEqual(genres);
      expect(genreModel.orderBy).toHaveBeenCalledTimes(1);
      expect(genreModel.all).toHaveBeenCalledTimes(1);
    });
  });

  describe("findOne", () => {
    it("returns the genre with the requested id", async () => {
      genreModel.whereUnique.mockReturnValue({ first: genreModel.first });
      genreModel.first.mockResolvedValue(genre);

      await expect(service.findOne(genre.id)).resolves.toEqual(genre);
      expect(genreModel.whereUnique).toHaveBeenCalledWith({ id: genre.id });
      expect(genreModel.first).toHaveBeenCalledTimes(1);
    });

    it("throws NotFoundException when the genre does not exist", async () => {
      genreModel.whereUnique.mockReturnValue({ first: genreModel.first });
      genreModel.first.mockResolvedValue(null);

      await expect(service.findOne(genre.id)).rejects.toThrow(
        new NotFoundException(`Genre ${genre.id} not found`),
      );
    });
  });

  describe("create", () => {
    it("creates a genre with the supplied name and returns it", async () => {
      const dto: CreateGenreDto = { name: genre.name };
      genreModel.create.mockResolvedValue(genre);

      await expect(service.create(dto)).resolves.toEqual(genre);
      expect(genreModel.create).toHaveBeenCalledWith({ name: dto.name });
    });
  });

  describe("update", () => {
    it("updates and returns an existing genre", async () => {
      const dto: UpdateGenreDto = { name: "Ethics" };
      const updated = { ...genre, ...dto };
      genreModel.whereUnique.mockReturnValue({ update: genreModel.update });
      genreModel.update.mockResolvedValue(updated);

      await expect(service.update(genre.id, dto)).resolves.toEqual(updated);
      expect(genreModel.whereUnique).toHaveBeenCalledWith({ id: genre.id });
      expect(genreModel.update).toHaveBeenCalledWith({ name: dto.name });
    });

    it("throws NotFoundException when the genre does not exist", async () => {
      genreModel.whereUnique.mockReturnValue({ update: genreModel.update });
      genreModel.update.mockResolvedValue(null);

      await expect(
        service.update(genre.id, { name: "Ethics" }),
      ).rejects.toThrow(new NotFoundException(`Genre ${genre.id} not found`));
    });
  });

  describe("remove", () => {
    it("deletes and returns an existing genre", async () => {
      genreModel.whereUnique.mockReturnValue({ delete: genreModel.delete });
      genreModel.delete.mockResolvedValue(genre);

      await expect(service.remove(genre.id)).resolves.toEqual(genre);
      expect(genreModel.whereUnique).toHaveBeenCalledWith({ id: genre.id });
      expect(genreModel.delete).toHaveBeenCalledTimes(1);
    });

    it("throws NotFoundException when the genre does not exist", async () => {
      genreModel.whereUnique.mockReturnValue({ delete: genreModel.delete });
      genreModel.delete.mockResolvedValue(null);

      await expect(service.remove(genre.id)).rejects.toThrow(
        new NotFoundException(`Genre ${genre.id} not found`),
      );
    });
  });
});
