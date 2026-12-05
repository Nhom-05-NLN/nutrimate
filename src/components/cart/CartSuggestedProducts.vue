<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ShoppingBag } from 'lucide-vue-next';
import { fetchProducts } from '../../services/api';
import { useCartStore } from '../../stores/cartStore';
import { formatPackageLabel, formatVnd } from '../../utils/formatters';
import type { Product } from '../../types';

const cartStore = useCartStore();
const products = ref<Product[]>([]);
const isLoading = ref(true);
const loadError = ref('');

const suggestedProducts = computed(() => {
  const cartIds = new Set(cartStore.items.map((item) => item.product.id));
  const cartCategories = new Set(cartStore.items.map((item) => item.product.category));
  const available = products.value.filter((p) => (p.stock ?? 0) > 0 && !cartIds.has(p.id));
  if (!cartCategories.size) return available.slice(0, 3);
  return [
    ...available.filter((p) => !cartCategories.has(p.category)),
    ...available.filter((p) => cartCategories.has(p.category)),
  ].slice(0, 3);
});

onMounted(async () => {
  try {
    const result = await fetchProducts({ sort: 'sold_desc', limit: 30 });
    products.value = result.products;
  } catch (err: unknown) {
    loadError.value = err instanceof Error ? err.message : 'Không thể tải món ăn kèm gợi ý.';
  } finally {
    isLoading.value = false;
  }
});
</script>

<template>
  <div class="pt-10 sm:pt-12 border-t border-[#E3E8DC]">
    <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
      <h3 class="font-heading text-xl sm:text-2xl font-black text-[#242424]">
        Món ăn kèm gợi ý cho bữa ăn của bạn
      </h3>
      <RouterLink to="/catalog" class="text-sm font-bold text-[#4D6A34] hover:underline shrink-0">
        Xem tất cả gợi ý &gt;
      </RouterLink>
    </div>

    <p v-if="loadError" role="alert" class="rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700">
      {{ loadError }}
    </p>
    <p v-else-if="isLoading" role="status" class="rounded-2xl border border-[#E3E8DC] bg-white p-5 text-sm text-[#7A866E]">
      Đang tải món ăn kèm gợi ý...
    </p>
    <p v-else-if="suggestedProducts.length === 0" class="rounded-2xl border border-[#E3E8DC] bg-white p-5 text-sm text-[#7A866E]">
      Hiện chưa có thêm món gợi ý mới ngoài giỏ hàng của bạn.
    </p>

    <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
      <div
        v-for="prod in suggestedProducts"
        :key="prod.id"
        class="p-5 sm:p-6 rounded-3xl bg-white border border-[#E3E8DC] hover:border-[#4D6A34] transition-all space-y-4 flex flex-col justify-between shadow-2xs"
      >
        <div class="space-y-3.5">
          <RouterLink :to="`/product/${prod.id}`" class="block relative rounded-2xl overflow-hidden aspect-16/10 bg-[#FAF9F5]">
            <img :src="prod.image" :alt="prod.name" class="w-full h-full object-cover" loading="lazy" />
            <span
              v-if="prod.badges[0] || prod.categoryName"
              class="absolute top-2.5 left-2.5 px-3 py-1 rounded-full bg-white/95 text-xs font-bold text-[#242424] shadow-2xs"
            >
              {{ prod.badges[0] || prod.categoryName }}
            </span>
          </RouterLink>

          <div class="space-y-1">
            <RouterLink :to="`/product/${prod.id}`" class="block hover:text-[#4D6A34] transition-colors">
              <h4 class="font-heading text-base font-bold text-[#242424] leading-snug wrap-break-word">{{ prod.name }}</h4>
            </RouterLink>
            <p v-if="formatPackageLabel(prod.unit, prod.package_size)" class="text-xs text-[#7A866E]">
              Quy cách: <strong class="font-semibold text-[#576449]">{{ formatPackageLabel(prod.unit, prod.package_size) }}</strong>
            </p>
            <p class="text-xs text-[#7A866E] leading-relaxed line-clamp-2">{{ prod.description || prod.categoryName }}</p>
          </div>
        </div>

        <div class="pt-4 border-t border-[#F0F3EC] flex items-center justify-between gap-3">
          <div class="tabular-nums">
            <span class="font-heading font-black text-base text-[#242424] block">{{ formatVnd(prod.price) }}</span>
            <span class="text-xs font-semibold text-[#4D6A34]">
              {{ prod.nutrition?.protein ?? 0 }}g Đạm · {{ prod.nutrition?.calories ?? 0 }} kcal
            </span>
          </div>

          <button
            type="button"
            @click="cartStore.addItem(prod, 1)"
            class="px-4 py-2 rounded-xl bg-[#EBF7E5] hover:bg-[#4D6A34] text-[#4D6A34] hover:text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer min-h-11 shrink-0"
          >
            <ShoppingBag class="w-4 h-4" />
            <span>Thêm</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
