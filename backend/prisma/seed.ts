import { PrismaClient, OrderStatus, ProductStatus } from '@prisma/client';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

function randomBetween(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function randomInt(min: number, max: number): number {
  return Math.floor(randomBetween(min, max + 1));
}

function randomDate(start: Date, end: Date): Date {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

const productTemplates = [
  { title: 'Classic T-Shirt', vendor: 'Fashion Co', productType: 'Apparel', price: 29.99 },
  { title: 'Denim Jacket', vendor: 'Fashion Co', productType: 'Apparel', price: 89.99 },
  { title: 'Running Shoes', vendor: 'SportMax', productType: 'Footwear', price: 129.99 },
  { title: 'Yoga Mat', vendor: 'FitLife', productType: 'Fitness', price: 39.99 },
  { title: 'Wireless Earbuds', vendor: 'TechGear', productType: 'Electronics', price: 79.99 },
  { title: 'Coffee Mug', vendor: 'HomeStyle', productType: 'Home', price: 14.99 },
  { title: 'Notebook Set', vendor: 'PaperCo', productType: 'Stationery', price: 12.99 },
  { title: 'Water Bottle', vendor: 'FitLife', productType: 'Fitness', price: 24.99 },
  { title: 'Phone Case', vendor: 'TechGear', productType: 'Electronics', price: 19.99 },
  { title: 'Backpack', vendor: 'TravelPro', productType: 'Accessories', price: 59.99 },
  { title: 'Sunglasses', vendor: 'Fashion Co', productType: 'Accessories', price: 49.99 },
  { title: 'Winter Scarf', vendor: 'Fashion Co', productType: 'Apparel', price: 34.99 },
  { title: 'Bluetooth Speaker', vendor: 'TechGear', productType: 'Electronics', price: 49.99 },
  { title: 'Desk Lamp', vendor: 'HomeStyle', productType: 'Home', price: 44.99 },
  { title: 'Plant Pot', vendor: 'HomeStyle', productType: 'Home', price: 22.99 },
];

const firstNames = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry', 'Ivy', 'Jack', 'Kate', 'Leo', 'Mia', 'Noah', 'Olivia'];
const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez'];
const countries = ['US', 'CA', 'GB', 'AU', 'DE', 'FR', 'JP', 'BR', 'IN', 'MX'];
const cities: Record<string, string[]> = {
  US: ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Miami'],
  CA: ['Toronto', 'Vancouver', 'Montreal', 'Calgary'],
  GB: ['London', 'Manchester', 'Birmingham', 'Liverpool'],
  AU: ['Sydney', 'Melbourne', 'Brisbane', 'Perth'],
  DE: ['Berlin', 'Munich', 'Hamburg', 'Cologne'],
  FR: ['Paris', 'Lyon', 'Marseille', 'Toulouse'],
  JP: ['Tokyo', 'Osaka', 'Kyoto', 'Yokohama'],
  BR: ['Sao Paulo', 'Rio de Janeiro', 'Brasilia'],
  IN: ['Mumbai', 'Delhi', 'Bangalore', 'Hyderabad'],
  MX: ['Mexico City', 'Guadalajara', 'Monterrey'],
};

const statuses: OrderStatus[] = ['PENDING', 'CONFIRMED', 'FULFILLED', 'CANCELLED', 'REFUNDED'];

async function main() {
  console.log('Seeding database...');

  const merchant = await prisma.merchant.upsert({
    where: { shop: 'test-store.myshopify.com' },
    update: {},
    create: {
      id: crypto.randomUUID(),
      shop: 'test-store.myshopify.com',
      accessToken: 'test-access-token',
      scopes: 'read_orders,write_orders,read_products,read_customers',
      installedAt: new Date(),
    },
  });
  console.log('Merchant created:', merchant.shop);

  const products = [];
  for (const template of productTemplates) {
    const product = await prisma.product.create({
      data: {
        id: crypto.randomUUID(),
        merchantId: merchant.id,
        title: template.title,
        vendor: template.vendor,
        productType: template.productType,
        status: Math.random() > 0.1 ? ProductStatus.ACTIVE : ProductStatus.DRAFT,
        price: template.price,
        compareAtPrice: Math.random() > 0.5 ? template.price * 1.2 : null,
        sku: `SKU-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
        inventoryCount: randomInt(10, 200),
        totalSales: 0,
        totalSold: 0,
        imageUrl: null,
      },
    });
    products.push(product);
  }
  console.log(`${products.length} products created`);

  const customers = [];
  for (let i = 0; i < 50; i++) {
    const country = countries[randomInt(0, countries.length - 1)];
    const city = cities[country][randomInt(0, cities[country].length - 1)];
    const firstName = firstNames[randomInt(0, firstNames.length - 1)];
    const lastName = lastNames[randomInt(0, lastNames.length - 1)];

    const customer = await prisma.customer.create({
      data: {
        id: crypto.randomUUID(),
        merchantId: merchant.id,
        email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@example.com`,
        firstName,
        lastName,
        city,
        country,
        totalOrders: 0,
        totalSpent: 0,
        createdAt: randomDate(new Date('2024-01-01'), new Date('2025-12-01')),
      },
    });
    customers.push(customer);
  }
  console.log(`${customers.length} customers created`);

  let totalOrders = 0;
  for (let i = 0; i < 200; i++) {
    const customer = customers[randomInt(0, customers.length - 1)];
    const numItems = randomInt(1, 5);
    const items: Array<{ id: string; title: string; quantity: number; price: number; totalPrice: number; sku: string | null }> = [];
    let subtotal = 0;

    for (let j = 0; j < numItems; j++) {
      const product = products[randomInt(0, products.length - 1)];
      const qty = randomInt(1, 3);
      const price = Number(product.price);
      const total = price * qty;
      subtotal += total;

      items.push({
        id: crypto.randomUUID(),
        title: product.title,
        quantity: qty,
        price,
        totalPrice: total,
        sku: product.sku,
      });
    }

    const status = statuses[randomInt(0, statuses.length - 1)];
    const totalPrice = subtotal + (subtotal > 50 ? 0 : 9.99);

    const orderDate = randomDate(new Date('2024-01-01'), new Date('2025-12-15'));

    const order = await prisma.order.create({
      data: {
        id: crypto.randomUUID(),
        merchantId: merchant.id,
        orderNumber: 1000 + i,
        email: customer.email,
        currency: 'USD',
        totalPrice,
        subtotalPrice: subtotal,
        financialStatus: status === 'FULFILLED' ? 'paid' : status === 'CANCELLED' ? 'voided' : status === 'REFUNDED' ? 'refunded' : 'pending',
        fulfillmentStatus: status === 'FULFILLED' ? 'fulfilled' : status === 'CANCELLED' ? 'restocked' : 'unfulfilled',
        orderStatus: status,
        customerId: customer.id,
        createdAt: orderDate,
        orderItems: {
          create: items.map((item) => ({
            id: item.id,
            title: item.title,
            quantity: item.quantity,
            price: item.price,
            totalPrice: item.totalPrice,
            sku: item.sku,
          })),
        },
      },
    });

    await prisma.customer.update({
      where: { id: customer.id },
      data: {
        totalOrders: { increment: 1 },
        totalSpent: { increment: totalPrice },
      },
    });

    for (const item of items) {
      const prod = products.find((p) => Number(p.price) === item.price);
      if (prod) {
        await prisma.product.update({
          where: { id: prod.id },
          data: {
            totalSold: { increment: item.quantity },
            totalSales: { increment: item.totalPrice },
          },
        });
      }
    }

    totalOrders++;
    if (totalOrders % 50 === 0) {
      console.log(`${totalOrders} orders created...`);
    }
  }
  console.log(`${totalOrders} total orders created`);

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
