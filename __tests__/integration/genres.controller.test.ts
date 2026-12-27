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
import { GenresController } from "../../src/genres/genres.controller.js";
import { GenresService } from "../../src/genres/genres.service.js";

const genresServiceMock = {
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
  controllers: [GenresController],
  providers: [
    { provide: GenresService, useValue: genresServiceMock },
    AllowGuard,
  ],
})
class GenresControllerTestModule {}

describe("GenresController (integration)", () => {
  const genre = {
    id: "0f6e8b58-6c73-4b82-a331-04dbdfbfb29c",
    name: "Philosophy",
  };
  let app: INestApplication;

  beforeAll(async () => {
    for (const handler of [
      GenresController.prototype.create,
      GenresController.prototype.update,
      GenresController.prototype.remove,
    ]) {
      Reflect.defineMetadata(GUARDS_METADATA, [AllowGuard], handler);
    }
    app = await NestFactory.create(GenresControllerTestModule, {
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

  it("GET /genres returns the genre list", async () => {
    genresServiceMock.findAll.mockResolvedValue([genre]);

    await request(app.getHttpServer())
      .get("/genres")
      .expect(200)
      .expect([genre]);

    expect(genresServiceMock.findAll).toHaveBeenCalledTimes(1);
  });

  it("GET /genres/:id returns one genre", async () => {
    genresServiceMock.findOne.mockResolvedValue(genre);

    await request(app.getHttpServer())
      .get(`/genres/${genre.id}`)
      .expect(200)
      .expect(genre);

    expect(genresServiceMock.findOne).toHaveBeenCalledWith(genre.id);
  });

  it("GET /genres/:id rejects an invalid UUID", async () => {
    await request(app.getHttpServer()).get("/genres/not-a-uuid").expect(400);
    expect(genresServiceMock.findOne).not.toHaveBeenCalled();
  });

  it("POST /genres creates a genre", async () => {
    genresServiceMock.create.mockResolvedValue(genre);

    await request(app.getHttpServer())
      .post("/genres")
      .send({ name: genre.name })
      .expect(201)
      .expect(genre);

    expect(genresServiceMock.create).toHaveBeenCalledWith({
      name: genre.name,
    });
  });

  it.each([
    ["empty name", { name: "" }],
    ["non-string name", { name: 42 }],
    ["name over 100 characters", { name: "x".repeat(101) }],
    ["unknown property", { name: genre.name, extra: true }],
  ])("POST /genres rejects %s", async (_description, body) => {
    await request(app.getHttpServer()).post("/genres").send(body).expect(400);
    expect(genresServiceMock.create).not.toHaveBeenCalled();
  });

  it("PATCH /genres/:id updates a genre", async () => {
    const updated = { ...genre, name: "Ethics" };
    genresServiceMock.update.mockResolvedValue(updated);

    await request(app.getHttpServer())
      .patch(`/genres/${genre.id}`)
      .send({ name: updated.name })
      .expect(200)
      .expect(updated);

    expect(genresServiceMock.update).toHaveBeenCalledWith(genre.id, {
      name: updated.name,
    });
  });

  it("PATCH /genres/:id rejects an invalid UUID", async () => {
    await request(app.getHttpServer())
      .patch("/genres/not-a-uuid")
      .send({ name: "Ethics" })
      .expect(400);
    expect(genresServiceMock.update).not.toHaveBeenCalled();
  });

  it("DELETE /genres/:id removes and returns a genre", async () => {
    genresServiceMock.remove.mockResolvedValue(genre);

    await request(app.getHttpServer())
      .delete(`/genres/${genre.id}`)
      .expect(200)
      .expect(genre);

    expect(genresServiceMock.remove).toHaveBeenCalledWith(genre.id);
  });
});
