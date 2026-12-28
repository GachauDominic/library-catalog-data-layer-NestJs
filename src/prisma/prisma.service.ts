import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { prisma } from "./db.js";

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  readonly client = prisma;

  async onModuleInit(): Promise<void> {
    await this.client.connect();
    // Establish the first database query before the HTTP server accepts traffic.
    // Remote PostgreSQL providers can take several seconds on the first query
    // while the connection and serverless compute wake up.
    await this.client.orm.public.Genre.limit(1).all();
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.close();
  }
}
