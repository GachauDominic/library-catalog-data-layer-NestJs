import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards } from "@nestjs/common";
import { Role } from "../auth/role.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import { RolesGuard } from "../auth/guards/roles.guard.js";
import { Roles } from "../auth/roles.decorator.js";
import { CreateBorrowRequestDto } from "./dto/create-borrow-request.dto.js";
import { UpdateBorrowRequestDto } from "./dto/update-borrow-request.dto.js";
import { BorrowRequestsService } from "./borrow-requests.service.js";

interface AuthenticatedRequest { user: { userId: string } }

@Controller("borrow-requests")
@UseGuards(JwtAuthGuard)
export class BorrowRequestsController {
  constructor(private readonly service: BorrowRequestsService) {}

  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateBorrowRequestDto) {
    return this.service.create(request.user.userId, dto);
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles(Role.LIBRARIAN)
  findAll() { return this.service.findAll(); }

  @Patch(":id")
  @UseGuards(RolesGuard)
  @Roles(Role.LIBRARIAN)
  update(@Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateBorrowRequestDto) {
    return this.service.update(id, dto);
  }
}
