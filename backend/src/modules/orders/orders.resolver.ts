import { Resolver, Query, Args, Int, ObjectType, Field } from '@nestjs/graphql';
import { OrdersService } from './orders.service';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Resolver()
@UseGuards(JwtAuthGuard)
export class OrdersResolver {
  constructor(private readonly ordersService: OrdersService) {}

  @Query(() => [OrderOutput])
  async orders(
    @CurrentUser() user: { sub: string },
    @Args('page', { type: () => Int, defaultValue: 1 }) page: number,
    @Args('limit', { type: () => Int, defaultValue: 20 }) limit: number,
    @Args('status', { nullable: true }) status?: string,
  ) {
    const result = await this.ordersService.findAll(user.sub, { page, limit, status });
    return result.data;
  }

  @Query(() => OrderOutput, { nullable: true })
  async order(
    @CurrentUser() user: { sub: string },
    @Args('id') id: string,
  ) {
    return this.ordersService.findById(user.sub, id);
  }
}

@ObjectType()
class OrderCustomerOutput {
  @Field() id: string;
  @Field(() => String, { nullable: true }) firstName: string | null;
  @Field(() => String, { nullable: true }) lastName: string | null;
  @Field(() => String, { nullable: true }) email: string | null;
}

@ObjectType()
class OrderItemOutput {
  @Field() id: string;
  @Field() title: string;
  @Field() quantity: number;
  @Field() price: number;
  @Field() totalPrice: number;
}

@ObjectType()
export class OrderOutput {
  @Field() id: string;
  @Field() orderNumber: number;
  @Field(() => String, { nullable: true }) email: string | null;
  @Field() currency: string;
  @Field() totalPrice: number;
  @Field() subtotalPrice: number;
  @Field() financialStatus: string;
  @Field() fulfillmentStatus: string;
  @Field() orderStatus: string;
  @Field() createdAt: string;
  @Field(() => OrderCustomerOutput, { nullable: true }) customer: OrderCustomerOutput | null;
  @Field(() => [OrderItemOutput]) orderItems: OrderItemOutput[];
}
