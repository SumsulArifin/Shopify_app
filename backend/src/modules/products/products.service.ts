import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { ProductStatus } from '@prisma/client';

@Injectable()
export class ProductsService {
  private readonly logger = new Logger(ProductsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    merchantId: string,
    params: {
      page?: number;
      limit?: number;
      status?: string;
      search?: string;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    },
  ) {
    const {
      page = 1,
      limit = 20,
      status,
      search,
      sortBy = 'totalSales',
      sortOrder = 'desc',
    } = params;

    const where: any = { merchantId };

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { vendor: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data: products,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findById(merchantId: string, productId: string) {
    return this.prisma.product.findFirst({
      where: { id: productId, merchantId },
      include: {
        orderItems: {
          take: 20,
          orderBy: { order: { createdAt: 'desc' } },
          include: { order: { select: { createdAt: true, orderNumber: true } } },
        },
      },
    });
  }

  async processProductUpdate(
    merchantId: string,
    shopifyProduct: any,
  ) {
    const productId = shopifyProduct.id.toString();
    const variants = shopifyProduct.variants?.edges || [];
    const firstVariant = variants[0]?.node || {};

    const productData = {
      id: productId,
      merchantId,
      title: shopifyProduct.title,
      description: shopifyProduct.description,
      vendor: shopifyProduct.vendor,
      productType: shopifyProduct.productType || '',
      status: shopifyProduct.status === 'active' ? 'ACTIVE' : 'DRAFT',
      price: firstVariant.price || 0,
      compareAtPrice: firstVariant.compareAtPrice || null,
      sku: firstVariant.sku || '',
      barcode: firstVariant.barcode || null,
      inventoryCount: shopifyProduct.totalInventory || 0,
      imageUrl: shopifyProduct.images?.edges?.[0]?.node?.url || null,
      tags: shopifyProduct.tags,
    };

    await this.prisma.product.upsert({
      where: { id: productId },
      update: productData,
      create: productData,
    });

    this.logger.log(`Product ${productId} updated for merchant ${merchantId}`);
  }

  async delete(merchantId: string, productId: string) {
    return this.prisma.product.updateMany({
      where: { id: productId, merchantId },
      data: { status: 'ARCHIVED' },
    });
  }
}
