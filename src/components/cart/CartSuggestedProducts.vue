<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ShoppingBag } from 'lucide-vue-next';
import { fetchProducts } from '../../services/api';
import { useCartStore } from '../../stores/cartStore';
import { FIGMA_SEED_PRODUCTS, useProductStore } from '../../stores/productStore';
import type { Product } from '../../types';

const cartStore = useCartStore();
const productStore = useProductStore();
const catalogProducts = ref<Product[]>([]);
const isLoading = ref(true);

const formatVnd = (amount: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

onMounted(async () => {
  try {
    const res = await fetchProducts({ sort: 'sold_desc', limit: 24 });
    catalogProducts.value = res.products;
  } catch {
    catalogProducts.value = productStore.products.length ? productStore.products : FIGMA_SEED_PRODUCTS;
  } finally {
    isLoading.value = false;
  }
});

const suggestedProducts = computed<Product[]>(() => {
  const cartIds = new Set(cartStore.items.map((item) => item.product.id));
  const cartCategories = new Set(cartStore.items.map((item) => item.product.category));
  const hasCart = cartCategories.size > 0;

  return catalogProducts.value
    .filter((p) => (p.stock ?? 0) > 0 && !cartIds.has(p.id))
    .sort((a, b) => {
      const compDiff = Number(hasCart && !cartCategories.has(b.category)) - Number(hasCart && !cartCategories.has(a.category));
      if (compDiff !== 0) return compDiff;
      const sideDiff = Number(hasCart && (b.nutrition?.calories ?? 0) <= 250) - Number(hasCart && (a.nutrition?.calories ?? 0) <= 250);
      if (sideDiff !== 0) return sideDiff;
      return (b.soldCount ?? 0) - (a.soldCount ?? 0) || (b.rating ?? 0) - (a.rating ?? 0);
    })
    .slice(0, 3);
});
</script>

<template>
  <div v-if="isLoading || suggestedProducts.length > 0" class="pt-12 border-t border-[#E3E8DC]">
    <div class="flex items-center justify-between mb-6">
      <h3 class="font-heading text-2xl font-black text-[#242424]">Món ăn kèm gợi ý cho bữa ăn của bạn</h3>
      <RouterLink to="/catalog" class="text-sm font-bold text-[#4D6A34] hover:underline">Xem tất cả gợi ý &gt;</RouterLink>
    </div>
    <div v-if="isLoading" class="grid grid-cols-1 sm:grid-cols-3 gap-6">
      <div v-for="n in 3" :key="n" class="h-72 rounded-3xl bg-white border border-[#E3E8DC] animate-pulse" />
    </div>
    <div v-else class="grid grid-cols-1 sm:grid-cols-3 gap-6">
      <div
        v-for="product in suggestedProducts"
        :key="product.id"
        class="p-6 rounded-3xl bg-white border border-[#E3E8DC] hover:border-[#4D6A34] transition-all space-y-4 flex flex-col justify-between shadow-2xs"
      >
        <RouterLink :to="`/product/${product.id}`" class="space-y-3.5 block group">
          <div class="relative rounded-2xl overflow-hidden aspect-16/10 bg-[#FAF9F5]">
            <img :src="product.image" :alt="product.name" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
            <span v-if="product.badges[0] || product.categoryName" class="absolute top-2.5 left-2.5 px-3 py-1 rounded-full bg-white/95 text-xs font-bold text-[#242424] shadow-2xs">
              {{ product.badges[0] || product.categoryName }}
            </span>
          </div>
          <div>
            <h4 class="font-heading text-base font-bold text-[#242424] group-hover:text-[#4D6A34] transition-colors line-clamp-1">{{ product.name }}</h4>
            <p class="text-xs text-[#7A866E] line-clamp-1 mt-1">{{ product.description || product.bestFor || product.categoryName }}</p>
          </div>
        </RouterLink>
        <div class="pt-4 border-t border-[#F0F3EC] flex items-center justify-between gap-3">
          <div>
            <span class="font-heading font-black text-base text-[#242424] block">{{ formatVnd(product.price) }}</span>
            <span class="text-xs font-semibold text-[#4D6A34]">{{ product.nutrition.protein }}g Đạm • {{ product.nutrition.calories }} kcal</span>
          </div>
          <button
            type="button"
            @click="cartStore.addItem(product, 1)"
            class="px-4 py-2 rounded-xl bg-[#EBF7E5] hover:bg-[#4D6A34] text-[#4D6A34] hover:text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer min-h-[36px] shrink-0"
          >
            <ShoppingBag class="w-4 h-4" />
            <span>Thêm</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
