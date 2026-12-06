import { getPool } from './index.js';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS, INITIAL_ORDERS, INITIAL_CHAT_KNOWLEDGE, INITIAL_VOUCHERS } from './seedData.js';
import { seedProductReviews } from './seedReviews.js';


export async function seedDatabase(): Promise<void> {
  const pool = getPool();
  const client = await pool.connect();

  try {
    console.log('[Seed] Đang kiểm tra và nạp dữ liệu mẫu vào PostgreSQL (Neon / Local)...');

    await client.query('BEGIN');

    // 1. Seed Users (User, Customer, Admin)
    console.log('[Seed] 1. Khởi tạo tài khoản Quản trị viên & Khách hàng (Users)...');
    const userRes = await client.query<{ id: number; email: string }>(
      `
      INSERT INTO users (email, password_hash, full_name, phone, role)
      VALUES
        ('admin@nutrimate.vn', '$2b$10$w8T0M9fH1JgZ8U7/K9mUeuC8jB2tC6sA0FqT.EwR9zN1', 'Quản Trị Viên NutriMate', '0901234567', 'admin'),
        ('hung.nguyen@example.com', '$2b$10$w8T0M9fH1JgZ8U7/K9mUeuC8jB2tC6sA0FqT.EwR9zN1', 'Nguyễn Văn Hùng', '0912345678', 'customer'),
        ('hien.tran@example.com', '$2b$10$w8T0M9fH1JgZ8U7/K9mUeuC8jB2tC6sA0FqT.EwR9zN1', 'Trần Thúy Hiền', '0987654321', 'customer'),
        ('minh.le@example.com', '$2b$10$w8T0M9fH1JgZ8U7/K9mUeuC8jB2tC6sA0FqT.EwR9zN1', 'Lê Đức Minh', '0903456789', 'customer'),
        ('lan.pham@example.com', '$2b$10$w8T0M9fH1JgZ8U7/K9mUeuC8jB2tC6sA0FqT.EwR9zN1', 'Phạm Ngọc Lan', '0934567890', 'customer'),
        ('duc.vo@example.com', '$2b$10$w8T0M9fH1JgZ8U7/K9mUeuC8jB2tC6sA0FqT.EwR9zN1', 'Võ Hoàng Đức', '0978123456', 'customer')
      ON CONFLICT (email) DO UPDATE
      SET full_name = EXCLUDED.full_name,
          phone = EXCLUDED.phone,
          role = EXCLUDED.role
      RETURNING id, email;
      `
    );

    const userMap = new Map<string, number>();
    for (const u of userRes.rows) {
      userMap.set(u.email, u.id);
    }
    const adminId = userMap.get('admin@nutrimate.vn') || 1;
    const customerId = userMap.get('hung.nguyen@example.com') || 2;
    const hienId = userMap.get('hien.tran@example.com') || 3;
    const minhId = userMap.get('minh.le@example.com') || 4;
    const lanId = userMap.get('lan.pham@example.com') || 5;
    const ducId = userMap.get('duc.vo@example.com') || 6;

    const bulkCustomerIds = new Map<string, number>();
    const firstNames = ['An', 'Bình', 'Châu', 'Danh', 'Em', 'Giang', 'Hà', 'Khang', 'Lan', 'Minh', 'Nga', 'Phúc', 'Quân', 'Sơn', 'Thảo', 'Uyên', 'Vy', 'Yến'];
    const lastNames = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Võ'];

    for (let i = 1; i <= 50; i += 1) {
      const email = `customer${i.toString().padStart(2, '0')}@example.com`;
      const phone = `09${String(1000000 + i).padStart(7, '0')}`;
      const fullName = `${lastNames[(i - 1) % lastNames.length] || 'Nguyễn'} ${firstNames[(i - 1) % firstNames.length] || 'Khách'}`;
      const result = await client.query<{ id: number }>(
        `INSERT INTO users (email, password_hash, full_name, phone, role)
         VALUES ($1, $2, $3, $4, 'customer')
         ON CONFLICT (email) DO UPDATE SET
           full_name = EXCLUDED.full_name,
           phone = EXCLUDED.phone,
           role = EXCLUDED.role
         RETURNING id`,
        [email, '$2b$10$w8T0M9fH1JgZ8U7/K9mUeuC8jB2tC6sA0FqT.EwR9zN1', fullName, phone]
      );
      const bulkCustomerId = result.rows[0]?.id;
      if (bulkCustomerId) {
        bulkCustomerIds.set(email, bulkCustomerId);
        await client.query(
          `INSERT INTO customers (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
          [bulkCustomerId]
        );
      }
    }

    // Gắn vào bảng customers và admins
    await client.query(
      `INSERT INTO admins (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING;`,
      [adminId]
    );
    for (const id of [customerId, hienId, minhId, lanId, ducId]) {
      await client.query(
        `INSERT INTO customers (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING;`,
        [id]
      );
    }

    // 2. Seed Customer Address & HealthProfile
    console.log('[Seed] 2. Khởi tạo địa chỉ nhận hàng & chỉ số thể trạng (Address & HealthProfile)...');
    await client.query(
      `
      INSERT INTO addresses (customer_id, user_id, receiver_name, receiver_phone, address, is_default)
      SELECT $1, $1, 'Nguyễn Văn Hùng', '0912345678', '123 Đường 3/2, Phường Xuân Khánh, Quận Ninh Kiều, Cần Thơ', TRUE
      WHERE NOT EXISTS (SELECT 1 FROM addresses WHERE customer_id = $1)
      `,
      [customerId]
    );
    const sampleCustomerProfiles = [
      [hienId, 'Trần Thúy Hiền', '0987654321', '45 Nguyễn Văn Cừ, Phường An Hòa, Ninh Kiều, Cần Thơ', 158.0, 50.5, 20.0, 'female', '20.2', 'low', 'maintain_weight', 1650],
      [minhId, 'Lê Đức Minh', '0903456789', '78 Trần Hưng Đạo, Phường An Nghiệp, Ninh Kiều, Cần Thơ', 178.0, 82.0, 28.0, 'male', '25.9', 'moderate', 'lose_weight', 2100],
      [lanId, 'Phạm Ngọc Lan', '0934567890', '12 Võ Văn Kiệt, Phường Hưng Thạnh, Cái Răng, Cần Thơ', 162.0, 58.0, 32.0, 'female', '22.1', 'high', 'maintain_weight', 1800],
      [ducId, 'Võ Hoàng Đức', '0978123456', '209 Nguyễn Thị Minh Khai, Phường Xuân Khánh, Ninh Kiều, Cần Thơ', 175.0, 65.0, 26.0, 'male', '21.2', 'high', 'gain_weight', 2300],
    ] as const;

    for (const profile of sampleCustomerProfiles) {
      await client.query(
        `INSERT INTO addresses (customer_id, user_id, receiver_name, receiver_phone, address, is_default)
         SELECT $1, $1, $2, $3, $4, TRUE
         WHERE NOT EXISTS (SELECT 1 FROM addresses WHERE customer_id = $1)`,
        [profile[0], profile[1], profile[2], profile[3]]
      );
      await client.query(
        `INSERT INTO health_profiles
           (customer_id, user_id, height_cm, weight_kg, age, gender, bmi, activity_level, nutrition_goal, daily_calorie_target)
         VALUES ($1, $1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (customer_id) DO UPDATE SET
           height_cm = EXCLUDED.height_cm,
           weight_kg = EXCLUDED.weight_kg,
           age = EXCLUDED.age,
           gender = EXCLUDED.gender,
           bmi = EXCLUDED.bmi,
           activity_level = EXCLUDED.activity_level,
           nutrition_goal = EXCLUDED.nutrition_goal,
           daily_calorie_target = EXCLUDED.daily_calorie_target`,
        [profile[0], profile[4], profile[5], profile[6], profile[7], profile[8], profile[9], profile[10], profile[11]]
      );
    }

    await client.query(
      `
      INSERT INTO health_profiles (customer_id, user_id, height_cm, weight_kg, age, gender, bmi, activity_level, nutrition_goal, daily_calorie_target)
      VALUES
        ($1, $1, 172.0, 68.5, 24, 'male', 23.2, 'moderate', 'lose_weight', 1950)
      ON CONFLICT (customer_id) DO UPDATE
      SET height_cm = EXCLUDED.height_cm,
          weight_kg = EXCLUDED.weight_kg,
          bmi = EXCLUDED.bmi,
          daily_calorie_target = EXCLUDED.daily_calorie_target;
      `,
      [customerId]
    );

    // 2.1 Nạp 50 khách hàng mở rộng và hồ sơ thể trạng
    for (let i = 1; i <= 50; i += 1) {
      const email = `customer${i.toString().padStart(2, '0')}@example.com`;
      const bulkCustomerId = bulkCustomerIds.get(email);
      if (!bulkCustomerId) continue;

      const fullName = `${lastNames[(i - 1) % lastNames.length] || 'Nguyễn'} ${firstNames[(i - 1) % firstNames.length] || 'Khách'}`;
      const phone = `09${String(1000000 + i).padStart(7, '0')}`;
      const height = 155 + (i * 3) % 31;
      const weight = 48 + (i * 2) % 38;
      const age = 18 + (i * 3) % 38;
      const gender = i % 2 === 0 ? 'female' : 'male';
      const bmi = Number((weight / ((height / 100) ** 2)).toFixed(1));
      const activityLevels = ['low', 'moderate', 'high'];
      const activityLevel = activityLevels[i % activityLevels.length];
      const nutritionGoals = ['lose_weight', 'maintain_weight', 'gain_weight'];
      const nutritionGoal = nutritionGoals[i % nutritionGoals.length];
      const calorieTarget = 1600 + (i % 8) * 100;

      await client.query(
        `INSERT INTO addresses (customer_id, user_id, receiver_name, receiver_phone, address, is_default)
         SELECT $1, $1, $2, $3, $4, TRUE
         WHERE NOT EXISTS (SELECT 1 FROM addresses WHERE customer_id = $1)`,
        [bulkCustomerId, fullName, phone, `${10 + i} Đường Mậu Thân, Cần Thơ, Việt Nam`]
      );
      await client.query(
        `INSERT INTO health_profiles
           (customer_id, user_id, height_cm, weight_kg, age, gender, bmi, activity_level, nutrition_goal, daily_calorie_target)
         VALUES ($1, $1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (customer_id) DO UPDATE SET
           height_cm = EXCLUDED.height_cm,
           weight_kg = EXCLUDED.weight_kg,
           age = EXCLUDED.age,
           gender = EXCLUDED.gender,
           bmi = EXCLUDED.bmi,
           activity_level = EXCLUDED.activity_level,
           nutrition_goal = EXCLUDED.nutrition_goal,
           daily_calorie_target = EXCLUDED.daily_calorie_target`,
        [bulkCustomerId, height, weight, age, gender, bmi, activityLevel, nutritionGoal, calorieTarget]
      );
    }

    // 3. Seed Categories
    console.log('[Seed] 3. Khởi tạo danh mục ăn kiêng (Categories)...');
    const categoryMap = new Map<string, number>();

    for (const [index, cat] of INITIAL_CATEGORIES.entries()) {
      // Tìm xem category theo name đã có chưa
      const existing = await client.query<{ category_id: number }>(
        `SELECT category_id FROM categories WHERE name = $1 LIMIT 1`,
        [cat.name]
      );

      let catId: number;
      if (existing.rows.length > 0 && existing.rows[0]) {
        catId = existing.rows[0].category_id;
        await client.query(
          `
          UPDATE categories
          SET id = category_id,
              slug = $1,
              description = $2,
              diet_type = $3,
              icon = $4,
              sort_order = $5,
              code = $6
          WHERE category_id = $7
          `,
          [cat.slug, cat.description, cat.dietType, cat.icon || null, index + 1, `CAT-${index + 1}`, catId]
        );
      } else {
        const insertRes = await client.query<{ category_id: number }>(
          `
          INSERT INTO categories (name, slug, description, diet_type, icon, sort_order, code)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          RETURNING category_id;
          `,
          [cat.name, cat.slug, cat.description, cat.dietType, cat.icon || null, index + 1, `CAT-${index + 1}`]
        );
        catId = insertRes.rows[0]?.category_id ?? 0;
        await client.query(`UPDATE categories SET id = category_id WHERE category_id = $1`, [catId]);
      }
      categoryMap.set(cat.dietType, catId);
    }

    // 4. Seed Products, NutritionFacts & Inventories
    console.log('[Seed] 4. Khởi tạo món ăn, Nutrition Facts & Tồn kho...');
    const productDbMap = new Map<string, number>();

    for (const prod of INITIAL_PRODUCTS) {
      const catId = categoryMap.get(prod.category) || null;

      let dbProductId: number;

      const savedProduct = await client.query<{ product_id: number }>(
        `INSERT INTO products (category_id,code,name,price,stock_quantity,image_url,description,ingredients)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
          ON CONFLICT (code) DO UPDATE SET category_id=EXCLUDED.category_id,name=EXCLUDED.name,
          price=EXCLUDED.price,stock_quantity=EXCLUDED.stock_quantity,image_url=EXCLUDED.image_url,
          description=EXCLUDED.description,ingredients=EXCLUDED.ingredients
          RETURNING product_id`,
        [catId,prod.code,prod.name,prod.price,prod.stock,prod.image,prod.description,prod.ingredients.join(', ')]
      );
      dbProductId = savedProduct.rows[0]!.product_id;

      productDbMap.set(prod.code, dbProductId);

      // 4.1 Bảng NutritionFact
      await client.query(
        `
        INSERT INTO nutrition_facts (product_id, calories, protein, carbs, fat, sugar, fiber, sodium)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (product_id) DO UPDATE
        SET calories = EXCLUDED.calories,
            protein = EXCLUDED.protein,
            carbs = EXCLUDED.carbs,
            fat = EXCLUDED.fat,
            sugar = EXCLUDED.sugar,
            fiber = EXCLUDED.fiber,
            sodium = EXCLUDED.sodium;
        `,
        [
          dbProductId,
          prod.nutrition.calories,
          prod.nutrition.protein,
          prod.nutrition.carbs,
          prod.nutrition.fat,
          prod.nutrition.sugar,
          prod.nutrition.fiber || 0,
          prod.nutrition.sodium || 0,
        ]
      );

    }

    // 5. Seed Giỏ hàng & Mục giỏ hàng (Cart & CartItem - M3)
    console.log('[Seed] 5. Khởi tạo Giỏ hàng & Cart Items (M3)...');
    const sampleCartCustomerIds = [customerId, hienId, minhId, lanId, ducId];
    for (const [customerIndex, cartCustomerId] of sampleCartCustomerIds.entries()) {
      const existCart = await client.query<{ cart_id: number }>(
        `SELECT cart_id FROM carts WHERE customer_id = $1 OR user_id = $1 LIMIT 1`,
        [cartCustomerId]
      );
      let cartId: number;
      if (existCart.rows.length > 0 && existCart.rows[0]) {
        cartId = existCart.rows[0].cart_id;
      } else {
        const cRes = await client.query<{ cart_id: number }>(
          `INSERT INTO carts (customer_id, user_id, created_at, updated_at)
           VALUES ($1, $1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
           RETURNING cart_id`,
          [cartCustomerId]
        );
        cartId = cRes.rows[0]?.cart_id ?? 0;
        await client.query(`UPDATE carts SET id = cart_id WHERE cart_id = $1`, [cartId]);
      }

      const productValues = Array.from(productDbMap.values());
      const productId = productValues[customerIndex % productValues.length];
      if (cartId && productId) {
        await client.query(
          `INSERT INTO cart_items (cart_id, product_id, quantity, unit_price)
           SELECT $1, $2, $3, p.price
           FROM products p
           WHERE p.product_id = $2
             AND NOT EXISTS (
               SELECT 1 FROM cart_items
               WHERE cart_id = $1 AND product_id = $2
             )`,
          [cartId, productId, customerIndex + 1]
        );
      }
    }

    // 6. Seed Đơn hàng, Order Items & Payments (M3)
    console.log('[Seed] 6. Khởi tạo Đơn đặt hàng, Order Items & Payments (M3)...');
    for (const order of INITIAL_ORDERS) {
      const existOrd = await client.query<{ order_id: number }>(
        `SELECT order_id FROM orders WHERE order_code = $1 LIMIT 1`,
        [order.orderCode]
      );

      let dbOrderId: number;

      if (existOrd.rows.length > 0 && existOrd.rows[0]) {
        dbOrderId = existOrd.rows[0].order_id;
        await client.query(
          `
          UPDATE orders
          SET status = $1::varchar,
              payment_status = $2::varchar,
              total_amount = $3::numeric
          WHERE order_id = $4::int
          `,
          [order.status, order.paymentStatus, order.totalAmount, dbOrderId]
        );
      } else {
        const oRes = await client.query<{ order_id: number }>(
          `
          INSERT INTO orders (
            order_code, customer_id, user_id, receiver_name,
            receiver_phone, receiver_email,
            shipping_address, shipping_method, shipping_fee, total_amount,
            total_calories, total_protein, status, note, notes,
            payment_method, payment_status, driver_name, driver_phone,
            driver_license_plate, storage_temperature
          )
          VALUES (
            $1::varchar, $2::int, $2::int, $3::varchar,
            $4::varchar, $5::varchar,
            $6::text, 'express_2h', $7::numeric, $8::numeric,
            $9::numeric, $10::numeric, $11::varchar, $12::text, $12::text,
            $13::varchar, $14::varchar, 'Trần Minh Tài', '0933888999',
            '65B1-998.24', '4°C (Thùng giữ mát)'
          )
          RETURNING order_id;
          `,
          [
            order.orderCode,
            customerId,
            order.customer.name,
            order.customer.phone,
            order.customer.email,
            order.customer.address,
            order.shippingFee,
            order.totalAmount,
            order.totalCalories,
            order.totalProtein,
            order.status,
            order.notes || null,
            order.paymentMethod,
            order.paymentStatus,
          ]
        );
        dbOrderId = oRes.rows[0]?.order_id ?? 0;
        await client.query(`UPDATE orders SET id = order_id WHERE order_id = $1`, [dbOrderId]);
      }

      for (const item of order.items) {
        const productCodeBySeedId: Record<string, string> = {
          'prod-1': 'NM-LC01',
          'prod-2': 'NM-HP01',
          'prod-3': 'NM-SF01',
          'prod-4': 'NM-LC02',
          'prod-5': 'NM-HP02',
          'prod-6': 'NM-SF02',
          'prod-7': 'NM-HP03',
          'prod-8': 'NM-SF03',
          'prod-9': 'NM-LC03',
        };
        const prodDbId =
          productDbMap.get(productCodeBySeedId[item.productId] || '') ||
          Array.from(productDbMap.values())[0] ||
          null;
        const subtotal = item.price * item.quantity;

        await client.query(
          `
          INSERT INTO order_items (
            order_id, product_id, product_name, product_image,
            unit_price, quantity, calories, protein, subtotal
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          ON CONFLICT DO NOTHING;
          `,
          [
            dbOrderId,
            prodDbId,
            item.productName,
            item.productImage,
            item.price,
            item.quantity,
            item.calories,
            item.protein,
            subtotal,
          ]
        );
      }

      await client.query(
        `INSERT INTO payments (order_id, method, amount, status, transaction_code, paid_at)
         VALUES ($1::int, $2::varchar, $3::numeric, $4::varchar, $5::varchar, CASE WHEN $4::varchar = 'paid' THEN CURRENT_TIMESTAMP ELSE NULL END)
         ON CONFLICT (order_id) DO UPDATE SET
           method = EXCLUDED.method,
           amount = EXCLUDED.amount,
           status = EXCLUDED.status,
           transaction_code = EXCLUDED.transaction_code,
           paid_at = EXCLUDED.paid_at`,
        [dbOrderId, order.paymentMethod, order.totalAmount, order.paymentStatus, `TX-${order.orderCode}`]
      );
    }

    // 6.1 Thêm đơn hàng đại diện cho các trạng thái thực tế
    const sampleOrders = [
      {
        code: 'NM-TEST-202',
        customerId: hienId,
        name: 'Trần Thúy Hiền',
        phone: '0987654321',
        email: 'hien.tran@example.com',
        address: '45 Nguyễn Văn Cừ, Phường An Hòa, Ninh Kiều, Cần Thơ',
        status: 'delivered',
        paymentStatus: 'paid',
        paymentMethod: 'momo',
        productCode: 'NM-SF01',
        productName: 'Trà Kombucha Men Sống 0 Sugar Táo Quế',
        productImage: 'https://images.unsplash.com/photo-1556881286-fc6915169721?auto=format&fit=crop&w=600&q=80',
        quantity: 3,
        price: 35000,
        fee: 15000,
        note: 'Giao sau 17h',
      },
      {
        code: 'NM-TEST-203',
        customerId: minhId,
        name: 'Lê Đức Minh',
        phone: '0903456789',
        email: 'minh.le@example.com',
        address: '78 Trần Hưng Đạo, Phường An Nghiệp, Ninh Kiều, Cần Thơ',
        status: 'shipping',
        paymentStatus: 'paid',
        paymentMethod: 'vietqr',
        productCode: 'NM-HP01',
        productName: 'Ức Gà Nấu Chậm Sous-Vide Sốt Tiêu Đen',
        productImage: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=600&q=80',
        quantity: 2,
        price: 49000,
        fee: 20000,
        note: 'Sản phẩm giữ mát',
      },
      {
        code: 'NM-TEST-204',
        customerId: lanId,
        name: 'Phạm Ngọc Lan',
        phone: '0934567890',
        email: 'lan.pham@example.com',
        address: '12 Võ Văn Kiệt, Phường Hưng Thạnh, Cái Răng, Cần Thơ',
        status: 'packing',
        paymentStatus: 'paid',
        paymentMethod: 'bank_card',
        productCode: 'NM-LC01',
        productName: 'Bánh Mì Nguyên Cám Keto Hạnh Nhân',
        productImage: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80',
        quantity: 2,
        price: 68000,
        fee: 20000,
        note: 'Đóng gói cẩn thận',
      },
      {
        code: 'NM-TEST-205',
        customerId: ducId,
        name: 'Võ Hoàng Đức',
        phone: '0978123456',
        email: 'duc.vo@example.com',
        address: '209 Nguyễn Thị Minh Khai, Phường Xuân Khánh, Ninh Kiều, Cần Thơ',
        status: 'confirmed',
        paymentStatus: 'pending',
        paymentMethod: 'cod',
        productCode: 'NM-HP02',
        productName: 'Thanh Hạt Protein Bar Đậu Phộng & Hạt Chia',
        productImage: 'https://images.unsplash.com/photo-1622484216802-005085603a11?auto=format&fit=crop&w=600&q=80',
        quantity: 4,
        price: 32000,
        fee: 15000,
        note: 'Thanh toán khi nhận hàng',
      },
    ];

    for (const [index, order] of sampleOrders.entries()) {
      const subtotal = order.price * order.quantity;
      const total = subtotal + order.fee;
      const existing = await client.query<{ order_id: number }>(
        `SELECT order_id FROM orders WHERE order_code = $1 LIMIT 1`,
        [order.code]
      );
      let orderId: number;
      if (existing.rows.length > 0 && existing.rows[0]) {
        orderId = existing.rows[0].order_id;
        await client.query(
          `UPDATE orders
           SET customer_id = $1, user_id = $1, status = $2, payment_status = $3,
               total_amount = $4, updated_at = CURRENT_TIMESTAMP
           WHERE order_id = $5`,
          [order.customerId, order.status, order.paymentStatus, total, orderId]
        );
      } else {
        const result = await client.query<{ order_id: number }>(
          `INSERT INTO orders (
             order_code, customer_id, user_id, receiver_name, customer_name,
             receiver_phone, customer_phone, receiver_email, customer_email,
             shipping_address, shipping_method, shipping_fee, total_amount,
             status, note, notes, payment_method, payment_status,
             order_date, created_at
           )
           VALUES (
             $1, $2, $2, $3, $3, $4, $4, $5, $5, $6,
             'standard', $7, $8, $9, $10, $10, $11, $12,
             CURRENT_TIMESTAMP - ($13 * INTERVAL '1 day'),
             CURRENT_TIMESTAMP - ($13 * INTERVAL '1 day')
           )
           RETURNING order_id`,
          [
            order.code, order.customerId, order.name, order.phone, order.email,
            order.address, order.fee, total, order.status, order.note,
            order.paymentMethod, order.paymentStatus, index + 1,
          ]
        );
        orderId = result.rows[0]?.order_id ?? 0;
        if (orderId) await client.query(`UPDATE orders SET id = order_id WHERE order_id = $1`, [orderId]);
      }

      const productId = productDbMap.get(order.productCode);
      if (orderId && productId) {
        await client.query(
          `INSERT INTO order_items (
             order_id, product_id, product_name, product_image,
             unit_price, quantity, calories, protein, subtotal
           )
           SELECT $1, $2, $3, $4, $5, $6,
                  COALESCE(nf.calories, 0), COALESCE(nf.protein, 0), $7
           FROM products p
           LEFT JOIN nutrition_facts nf ON nf.product_id = p.product_id
           WHERE p.product_id = $2
             AND NOT EXISTS (SELECT 1 FROM order_items WHERE order_id = $1 AND product_id = $2)`,
          [orderId, productId, order.productName, order.productImage, order.price, order.quantity, subtotal]
        );
      }

      await client.query(
        `INSERT INTO payments (order_id, method, amount, status, transaction_code, paid_at)
         VALUES ($1::int, $2::varchar, $3::numeric, $4::varchar, $5::varchar, CASE WHEN $4::varchar = 'paid' THEN CURRENT_TIMESTAMP ELSE NULL END)
         ON CONFLICT (order_id) DO UPDATE SET
           method = EXCLUDED.method,
           amount = EXCLUDED.amount,
           status = EXCLUDED.status,
           transaction_code = EXCLUDED.transaction_code,
           paid_at = EXCLUDED.paid_at`,
        [orderId, order.paymentMethod, total, order.paymentStatus, `TX-${order.code}`]
      );
    }

    // 6.1.1 Phân bổ mua hàng của 50 khách hàng rải đều theo tháng và năm
    const bulkProductCodes = ['NM-LC01', 'NM-HP01', 'NM-SF01', 'NM-LC02', 'NM-HP02', 'NM-SF02', 'NM-HP03'];
    for (let i = 1; i <= 50; i += 1) {
      const email = `customer${i.toString().padStart(2, '0')}@example.com`;
      const bulkCustomerId = bulkCustomerIds.get(email);
      if (!bulkCustomerId) continue;

      const fullName = `${lastNames[(i - 1) % lastNames.length] || 'Nguyễn'} ${firstNames[(i - 1) % firstNames.length] || 'Khách'}`;
      const phone = `09${String(1000000 + i).padStart(7, '0')}`;

      for (let purchaseIndex = 1; purchaseIndex <= 2; purchaseIndex += 1) {
        const month = (i * 7 + purchaseIndex * 5 - 1) % 12;
        const year = 2024 + ((i + purchaseIndex) % 3);
        const day = 1 + ((i * 11 + purchaseIndex * 7) % 27);
        const orderCode = `NM-${year}-${i.toString().padStart(2, '0')}${purchaseIndex}`;
        const productCode = bulkProductCodes[(i + purchaseIndex) % bulkProductCodes.length] || 'NM-LC01';
        const productId = productDbMap.get(productCode);
        const product = INITIAL_PRODUCTS.find((item) => item.code === productCode);
        if (!productId || !product) continue;

        const quantity = 1 + (i + purchaseIndex) % 3;
        const shippingFee = 15000 + ((i % 3) * 5000);
        const subtotal = product.price * quantity;
        const total = subtotal + shippingFee;
        const orderDate = new Date(Date.UTC(year, month, day, 10, 30, 0));
        const nowMs = Date.now();
        while (orderDate.getTime() > nowMs) {
          orderDate.setUTCFullYear(orderDate.getUTCFullYear() - 1);
        }

        const existing = await client.query<{ order_id: number }>(
          `SELECT order_id FROM orders WHERE order_code = $1 LIMIT 1`,
          [orderCode]
        );
        let orderId: number;
        if (existing.rows.length > 0 && existing.rows[0]) {
          orderId = existing.rows[0].order_id;
          await client.query(
            `UPDATE orders
             SET customer_id = $1, user_id = $1, status = 'delivered',
                 payment_status = 'paid', total_amount = $2,
                 order_date = $3, created_at = $3, updated_at = CURRENT_TIMESTAMP
             WHERE order_id = $4`,
            [bulkCustomerId, total, orderDate, orderId]
          );
        } else {
          const inserted = await client.query<{ order_id: number }>(
            `INSERT INTO orders (
               order_code, customer_id, user_id, receiver_name, customer_name,
               receiver_phone, customer_phone, receiver_email, customer_email,
               shipping_address, shipping_method, shipping_fee, total_amount,
               status, note, notes, payment_method, payment_status,
               order_date, created_at
             )
             VALUES (
               $1, $2, $2, $3, $3, $4, $4, $5, $5,
               $6, 'standard', $7, $8, 'delivered', 'Dữ liệu mẫu theo lịch sử mua hàng',
               'Dữ liệu mẫu theo lịch sử mua hàng', 'vietqr', 'paid', $9, $9
             )
             RETURNING order_id`,
            [orderCode, bulkCustomerId, fullName, phone, email,
             `${10 + i} Đường Mậu Thân, Cần Thơ, Việt Nam`, shippingFee, total, orderDate]
          );
          orderId = inserted.rows[0]?.order_id ?? 0;
          if (orderId) await client.query(`UPDATE orders SET id = order_id WHERE order_id = $1`, [orderId]);
        }

        if (orderId) {
          await client.query(
            `INSERT INTO order_items (
               order_id, product_id, product_name, product_image,
               unit_price, quantity, calories, protein, subtotal
             )
             SELECT $1, $2, $3, $4, $5, $6,
                    COALESCE(nf.calories, 0), COALESCE(nf.protein, 0), $7
             FROM products p
             LEFT JOIN nutrition_facts nf ON nf.product_id = p.product_id
             WHERE p.product_id = $2
               AND NOT EXISTS (SELECT 1 FROM order_items WHERE order_id = $1)`,
            [orderId, productId, product.name, product.image || '', product.price, quantity, subtotal]
          );
          await client.query(
            `INSERT INTO payments (order_id, method, amount, status, transaction_code, paid_at)
             VALUES ($1::int, 'vietqr', $2::numeric, 'paid', $3::varchar, $4::timestamp)
             ON CONFLICT (order_id) DO UPDATE SET
               method = EXCLUDED.method,
               amount = EXCLUDED.amount,
               status = EXCLUDED.status,
               transaction_code = EXCLUDED.transaction_code,
               paid_at = EXCLUDED.paid_at`,
            [orderId, total, `TX-${orderCode}`, orderDate]
          );
        }
      }
    }

    // 6.2 Nhật ký dinh dưỡng, lượng nước và đánh giá mẫu
    console.log('[Seed] 6.2. Khởi tạo nhật ký sử dụng hệ thống của khách hàng...');
    const usageProfiles = [
      [customerId, 'NM-HP01', 'breakfast', 'Ức gà nấu chậm', 165, 31.5, 1.2, 2.8, 0.1],
      [hienId, 'NM-SF01', 'snack', 'Trà Kombucha', 18, 0.2, 3.5, 0.0, 0.0],
      [minhId, 'NM-HP02', 'snack', 'Thanh Protein Bar', 185, 16.5, 8.2, 7.8, 1.8],
      [lanId, 'NM-LC01', 'breakfast', 'Bánh mì keto', 95, 7.2, 2.8, 6.5, 0.5],
      [ducId, 'NM-HP03', 'lunch', 'Bơ đậu phộng mộc', 190, 8.0, 7.0, 16.0, 1.0],
    ] as const;

    for (const [usageIndex, usage] of usageProfiles.entries()) {
      const [usageCustomerId, productCode, mealType, foodName, calories, protein, carbs, fat, sugar] = usage;
      const diaryDate = new Date();
      diaryDate.setDate(diaryDate.getDate() - usageIndex);
      const dateValue = diaryDate.toISOString().slice(0, 10);
      const diary = await client.query<{ diary_id: number }>(
        `INSERT INTO nutrition_diary (customer_id, date, total_calories, total_protein, total_carbs, total_fat, total_sugar)
         VALUES ($1::int, $2::date, $3::double precision, $4::double precision, $5::double precision, $6::double precision, $7::double precision)
         ON CONFLICT (customer_id, date) DO UPDATE SET
           total_calories = EXCLUDED.total_calories,
           total_protein = EXCLUDED.total_protein,
           total_carbs = EXCLUDED.total_carbs,
           total_fat = EXCLUDED.total_fat,
           total_sugar = EXCLUDED.total_sugar
         RETURNING diary_id`,
        [usageCustomerId, dateValue, calories, protein, carbs, fat, sugar]
      );
      const diaryId = diary.rows[0]?.diary_id;
      const productId = productDbMap.get(productCode);
      if (diaryId && productId) {
        await client.query(
          `INSERT INTO diary_entries
             (diary_id, product_id, food_name, meal_type, quantity, calories, protein, carbs, fat, sugar)
           SELECT $1::int, $2::int, $3::varchar, $4::varchar, 1, $5::double precision, $6::double precision, $7::double precision, $8::double precision, $9::double precision
           WHERE NOT EXISTS (
             SELECT 1 FROM diary_entries
             WHERE diary_id = $1 AND product_id = $2 AND meal_type = $4
           )`,
          [diaryId, productId, foodName, mealType, calories, protein, carbs, fat, sugar]
        );
      }
      await client.query(
        `INSERT INTO water_logs (customer_id, recorded_date, amount_ml)
         SELECT $1::int, $2::date, $3::int
         WHERE NOT EXISTS (
           SELECT 1 FROM water_logs
           WHERE customer_id = $1 AND recorded_date = $2 AND amount_ml = $3
         )`,
        [usageCustomerId, dateValue, 1500 + usageIndex * 250]
      );
    }

    // 6.3 Seed Đánh giá & Số sao sản phẩm mẫu
    console.log('[Seed] 6.3. Khởi tạo đánh giá và số sao sản phẩm...');
    await seedProductReviews(client);

    // 7. Seed Chatbot Knowledge
    console.log('[Seed] 7. Khởi tạo cơ sở tri thức tư vấn AI NutriBot (M4)...');
    for (const item of INITIAL_CHAT_KNOWLEDGE) {
      await client.query(
        `
        INSERT INTO chatbot_knowledge (intent_tag, keyword_patterns, answer_template, recommended_category)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT DO NOTHING;
        `,
        [item.intentTag, item.keywordPatterns, item.answerTemplate, item.recommendedCategory || null]
      );
    }

    // 8. Seed Vouchers (M3 - Promotion & Vouchers)
    console.log('[Seed] 8. Khởi tạo danh sách Voucher & Mã giảm giá (M3)...');
    for (const v of INITIAL_VOUCHERS) {
      await client.query(
        `
        INSERT INTO vouchers (
          id, code, title, description, discount_type,
          discount_value, min_order_amount, max_discount_amount,
          target_type, usage_limit, used_count, end_date, is_active
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        ON CONFLICT (code) DO NOTHING;
        `,
        [
          v.id,
          v.code,
          v.title,
          v.description || null,
          v.discountType,
          v.discountValue,
          v.minOrderAmount,
          v.maxDiscountAmount || null,
          v.targetType,
          v.usageLimit,
          v.usedCount,
          v.endDate,
          v.isActive,
        ]
      );
    }

    await client.query('COMMIT');
    console.log('🎉 [Seed Success] Toàn bộ dữ liệu mẫu M1 -> M5 đã được nạp thành công mỹ mãn!');
  } catch (err: unknown) {
    await client.query('ROLLBACK');
    const msg = err instanceof Error ? err.message : 'Unknown seed error';
    console.error('❌ [Seed Error]:', msg);
    throw err;
  } finally {
    client.release();
  }
}

if (process.argv[1]?.includes('seed.ts') || process.argv[1]?.includes('seed')) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}
