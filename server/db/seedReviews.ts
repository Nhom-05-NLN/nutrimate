import type { PoolClient } from 'pg';
import { getPool } from './index.js';

type Queryable = Pick<PoolClient, 'query'>;
type GroupKey = 'noodles' | 'granola' | 'bakery' | 'meat' | 'protein' | 'butter' | 'chocolate' | 'drink' | 'condiment' | 'general';

const GROUPS: Array<[GroupKey, RegExp]> = [
  ['noodles', /bún|mỳ|miến|nui|shirataki|konjac/i],
  ['granola', /granola|yến mạch/i],
  ['bakery', /bánh|cracker|tacos|muffin|brownie|chiffon|crepe|baguette|sandwich/i],
  ['meat', /gà|cá|đà điểu|xúc xích|mực|pate|vịt|bò|tôm/i],
  ['protein', /protein|egg white/i],
  ['butter', /bơ đậu phộng|bơ hạt|dầu hạt/i],
  ['chocolate', /sô cô la|cacao/i],
  ['drink', /trà|kombucha|giấm|cà phê|sữa/i],
  ['condiment', /mứt|đường|bột quả|sốt/i],
];

// Mỗi nhóm gồm [nhận xét 5 sao, nhận xét 4 sao, nhận xét 3 sao]
const COMMENTS: Record<GroupKey, [string[], string[], string[]]> = {
  noodles: [
    ['{name} sợi dai giòn tự nhiên, thay bún mì thường mà không lo tăng calo.', 'Nấu cùng nước dùng gà hay xào rau rất thấm vị, ăn no lâu mà nhẹ bụng.', 'Hợp thực đơn keto/low-carb, đóng gói sạch sẽ, không bị mùi nồng.'],
    ['Sợi dai vừa phải, xả nước kỹ trước khi nấu sẽ ngon hơn nhiều.', 'Ăn kiêng dùng {name} rất ổn, giúp cắt tinh bột dễ dàng.'],
    ['Sợi hơi dai hơn bún gạo truyền thống nhưng dùng ăn kiêng khá ổn.'],
  ],
  granola: [
    ['{name} giòn rụm, nhiều hạt nguyên chất và thơm bùi tự nhiên.', 'Ăn sáng với sữa chua không đường rất cuốn, không bị ngọt gắt.', 'Hạt mới, không hôi dầu, túi zip bảo quản tiện mang đi làm.'],
    ['Hương vị tự nhiên, độ giòn ổn, hợp ăn phụ buổi chiều.', '{name} ít ngọt đúng chuẩn healthy, trộn trái cây rất hợp.'],
    ['Vị hơi mộc ít ngọt, ai quen ăn ngọt có thể thêm trái cây tươi.'],
  ],
  bakery: [
    ['{name} mềm thơm, vị bùi tự nhiên dù ít tinh bột và không đường.', 'Bữa sáng nhanh gọn cùng cà phê đen đủ năng lượng mà vẫn giữ dáng.', 'Đóng gói cẩn thận, bánh giữ độ tươi và không bị khô cứng.'],
    ['Kết cấu bánh ổn, ăn no lâu hơn bánh mì trắng thông thường.', '{name} vị thanh nhẹ dễ ăn, hợp mang đi làm ăn xế.'],
    ['Bánh hơi đặc hơn bánh thường do làm từ hạt nhưng ăn quen rất ổn.'],
  ],
  meat: [
    ['{name} thịt mềm mọng, không bị khô, nêm nếm thanh nhẹ chuẩn eat clean.', 'Quá tiện cho người tập gym, làm nóng vài phút là có bữa đủ đạm.', 'Đóng gói hút chân không sạch sẽ, giữ lạnh tốt khi giao tới nơi.'],
    ['Thịt tươi, vị vừa ăn không quá mặn, rất hợp ăn kèm salad.', '{name} giàu đạm, ăn sau buổi tập giúp phục hồi rất tốt.'],
    ['Gia vị nêm khá nhẹ để giữ chuẩn healthy, có thể chấm thêm sốt.'],
  ],
  protein: [
    ['{name} vị thanh dịu dễ ăn, không bị ngấy hay lợ mùi bột đạm.', 'Bổ sung protein nhanh gọn trước và sau buổi tập, đáng mua lại.', 'Đạm cao, ít đường, giải pháp tiện lợi cho những ngày bận rộn.'],
    ['Kết cấu ổn, ngọt dịu vừa phải, mang theo túi tập rất tiện.', '{name} giúp nạp đủ đạm mỗi ngày mà không lo dư calo.'],
    ['Hơi đặc nếu ăn không, uống kèm thêm nước sẽ dễ ăn hơn.'],
  ],
  butter: [
    ['{name} sánh mịn, thơm lừng mùi hạt rang mộc, không dầu cọ.', 'Phết bánh mì nguyên cám hoặc trộn sinh tố đều ngon tuyệt.', 'Chất bơ nguyên chất, vị béo bùi tự nhiên, thành phần rất sạch.'],
    ['Mở nắp thơm mùi hạt tự nhiên, không bị ngọt gắt công nghiệp.', '{name} dễ phết, khuấy đều lớp dầu tự nhiên trước khi dùng là chuẩn.'],
    ['Vị nguyên bản không đường muối nên khá mộc, hợp người ăn kiêng kỹ.'],
  ],
  chocolate: [
    ['{name} vị cacao đậm đà, hậu vị thanh, giải cơn thèm ngọt khi ăn kiêng.', 'Không đường mía nên ăn mỗi ngày vẫn kiểm soát đường huyết tốt.', 'Độ tan mịn tốt, thơm mùi cacao rõ nét, đóng gói chỉn chu.'],
    ['Vị đắng chuẩn cacao nguyên chất, nhâm nhi cùng trà nóng rất hợp.', '{name} ít ngọt đúng ý mình, sẽ tiếp tục ủng hộ shop.'],
    ['Tỷ lệ cacao cao nên vị đắng rõ, hợp ai thích chocolate nguyên bản.'],
  ],
  drink: [
    ['{name} thanh mát dễ uống, không ngọt gắt, uống lạnh rất sảng khoái.', 'Hỗ trợ tiêu hóa nhẹ bụng sau bữa ăn, thành phần lành mạnh rõ ràng.', 'Giao hàng nhanh, đóng gói chắc chắn, hương vị tự nhiên rất ưng ý.'],
    ['Vị thanh dịu tự nhiên, dùng thay nước ngọt có ga rất tốt.', '{name} dễ uống hằng ngày mà không lo nạp thêm đường tinh luyện.'],
    ['Vị thanh nhẹ ít ngọt, để thật lạnh trước khi dùng sẽ ngon hơn.'],
  ],
  condiment: [
    ['{name} giúp món salad và đồ nướng eat clean ngon miệng hơn mà vẫn ít đường.', 'Hương vị hài hòa tự nhiên, không gắt hóa chất, rất dễ phối món.', 'Bao bì tiện dụng, hạn sử dụng mới, thành phần minh bạch.'],
    ['Vị vừa miệng, thay thế gia vị thông thường rất ổn khi giảm cân.', '{name} dễ dùng hàng ngày, cả nhà cùng ăn healthy được.'],
    ['Vị nhẹ hơn loại thông thường nhưng đổi lại bảng dinh dưỡng rất sạch.'],
  ],
  general: [
    ['{name} chất lượng tốt, đóng gói cẩn thận, chuẩn thực phẩm eat clean.', 'Giao nhanh, bảng dinh dưỡng rõ ràng nên rất yên tâm sử dụng.', 'Hương vị tự nhiên, ngon miệng mà vẫn kiểm soát calo hiệu quả.'],
    ['Sản phẩm ổn định, phù hợp cho chế độ ăn lành mạnh hàng ngày.', 'Đáng tiền, sẽ quay lại đặt thêm {name} cho tuần sau.'],
    ['Chất lượng ổn, đóng gói kỹ, khẩu phần vừa vặn cho bữa phụ.'],
  ],
};

const PATTERNS = [
  [5, 5, 5, 5, 5, 5, 5, 5, 5, 4], [5, 5, 5, 5, 4, 5, 5, 4, 5, 5],
  [5, 5, 4, 5, 4, 5, 5, 4, 5, 5], [5, 4, 5, 4, 5, 4, 5, 4, 5, 4], [5, 4, 5, 3, 5, 5, 4, 5, 4, 4],
] as const;

export async function seedProductReviews(client: Queryable): Promise<number> {
  const prods = await client.query<{ product_id: number; name: string }>('SELECT product_id, name FROM products WHERE status = TRUE ORDER BY product_id');
  const users = await client.query<{ id: number }>("SELECT id FROM users WHERE role = 'customer' AND email LIKE '%@example.com' ORDER BY id");
  const counts = await client.query<{ product_id: number; cnt: number }>('SELECT product_id, COUNT(*)::int AS cnt FROM product_reviews GROUP BY product_id');
  if (!prods.rows.length || !users.rows.length) return 0;

  const countMap = new Map(counts.rows.map((r) => [r.product_id, r.cnt]));
  const pIds: number[] = [], uIds: number[] = [], ratings: number[] = [], texts: string[] = [], dates: Date[] = [];

  for (const [pIdx, prod] of prods.rows.entries()) {
    const existing = countMap.get(prod.product_id) ?? 0;
    const target = prod.product_id % 3 === 0 || prod.product_id <= 10 ? 10 : 5;
    if (existing >= target) continue;
    const group = GROUPS.find(([, re]) => re.test(prod.name))?.[0] ?? 'general';
    const pattern = PATTERNS[pIdx % PATTERNS.length]!;
    for (let slot = existing; slot < target; slot += 1) {
      const rating = pattern[slot % pattern.length] ?? 5;
      const list = COMMENTS[group][rating === 5 ? 0 : rating === 4 ? 1 : 2];
      pIds.push(prod.product_id);
      uIds.push(users.rows[(pIdx * 7 + slot * 3) % users.rows.length]!.id);
      ratings.push(rating);
      texts.push(list[(pIdx + slot) % list.length]!.replace('{name}', prod.name));
      dates.push(new Date(Date.now() - ((pIdx * 5 + slot * 9 + 2) % 90) * 86_400_000));
    }
  }
  if (!pIds.length) return 0;
  await client.query(
    `INSERT INTO product_reviews (product_id, user_id, rating, comment, created_at)
     SELECT * FROM UNNEST($1::int[], $2::int[], $3::int[], $4::text[], $5::timestamptz[])`,
    [pIds, uIds, ratings, texts, dates],
  );
  return pIds.length;
}

if (process.argv[1]?.includes('seedReviews')) {
  void (async () => {
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      console.log(`[Seed Reviews] Đã thêm ${await seedProductReviews(client)} đánh giá mẫu.`);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
      await getPool().end();
    }
  })();
}
