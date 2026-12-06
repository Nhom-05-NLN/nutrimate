<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { Product } from '../../types';
import { useCartStore } from '../../stores/cartStore';
import { ShoppingBag, Star } from 'lucide-vue-next';

const props = defineProps<{
  product: Product;
}>();

const router = useRouter();
const cartStore = useCartStore();

function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

// Kiểm tra tình trạng tồn kho
const isInStock = computed(() => (props.product.stock ?? 0) > 0);

function animateProductToCart(button: HTMLButtonElement) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const image = button.closest('.product-card')?.querySelector<HTMLImageElement>('.product-image');
  const cartTarget = document.querySelector<HTMLElement>('[data-cart-target="header"]');
  if (!image || !cartTarget || typeof image.animate !== 'function') return;

  const imageRect = image.getBoundingClientRect();
  const cartRect = cartTarget.getBoundingClientRect();
  const flyingImage = image.cloneNode() as HTMLImageElement;
  const startX = imageRect.left + imageRect.width / 2;
  const startY = imageRect.top + imageRect.height / 2;
  const endX = cartRect.left + cartRect.width / 2;
  const endY = cartRect.top + cartRect.height / 2;

  Object.assign(flyingImage.style, {
    position: 'fixed',
    left: `${imageRect.left}px`,
    top: `${imageRect.top}px`,
    width: `${imageRect.width}px`,
    height: `${imageRect.height}px`,
    objectFit: 'cover',
    borderRadius: '12px',
    pointerEvents: 'none',
    zIndex: '9999',
    transformOrigin: 'center center',
    boxShadow: '0 8px 18px rgb(45 59 30 / 18%)',
  });
  flyingImage.setAttribute('aria-hidden', 'true');
  document.body.append(flyingImage);

  const animation = flyingImage.animate(
    [
      { transform: 'translate(0, 0) scale(0.32)', opacity: 0.82 },
      {
        transform: `translate(${endX - startX}px, ${endY - startY}px) scale(0.08)`,
        opacity: 0.3,
      },
    ],
    { duration: 520, easing: 'cubic-bezier(0.22, 0.75, 0.25, 1)', fill: 'forwards' },
  );
  animation.onfinish = () => flyingImage.remove();

  cartTarget.querySelector('svg')?.animate(
    [{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }],
    { duration: 320, easing: 'ease-out' },
  );
}

function handleAddToCart(event: MouseEvent) {
  if (!isInStock.value) return;
  const button = event.currentTarget;
  if (button instanceof HTMLButtonElement) animateProductToCart(button);
  cartStore.addItem(props.product, 1);
}

function goToDetail() {
  router.push(`/product/${props.product.id}`);
}
</script>

<template>
  <div
    class="product-card group relative flex flex-col bg-white rounded-xl border border-[#E3E8DC] overflow-hidden"
    :class="{ 'opacity-85': !isInStock }"
  >
    <!-- Product Image -->
    <div class="relative aspect-4/3 w-full bg-[#FAF9F5] overflow-hidden cursor-pointer" @click="goToDetail">
      <img
        :src="product.image"
        :alt="product.name"
        loading="lazy"
        class="product-image w-full h-full object-cover"
      />
    </div>

    <!-- Content -->
    <div class="p-5 flex-1 flex flex-col justify-between space-y-3.5">
      <!-- Category & Rating -->
      <div class="flex items-center justify-between text-xs text-[#576449]">
        <span class="text-[11px] font-semibold truncate max-w-[150px]" :title="product.categoryName">
          {{ product.categoryName }}
        </span>
        <div class="flex items-center gap-1 font-bold text-[#2D3B1E] shrink-0">
          <Star class="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
          <span>{{Number((product.rating ?? 0).toFixed(1))}}</span>
           <span class="text-[#7A866E] font-medium text-[11px]">({{ product.reviewCount ?? 0 }})</span>
        </div>
      </div>

      <!-- Name -->
      <h3
        @click="goToDetail"
        class="font-heading text-base font-bold text-[#242424] hover:text-[#4D6A34] transition-colors cursor-pointer line-clamp-2 leading-snug"
        :title="product.name"
      >
        {{ product.name }}
      </h3>

      <!-- 4 Trụ Cột Dinh Dưỡng -->
      <div class="grid grid-cols-4 gap-1 p-2 rounded-[8px] bg-[#F6F8F3] border border-[#E3E8DC] text-center">
        <!-- 1. Calories -->
        <div class="px-1">
          <span class="text-[10px] text-[#7A866E] uppercase block font-semibold">Calo</span>
          <span class="text-sm font-extrabold text-[#2D3B1E]">{{ product.nutrition?.calories ?? 0 }}</span>
        </div>
        <!-- 2. Protein -->
        <div class="px-1 border-l border-[#E3E8DC]">
          <span class="text-[10px] text-[#7A866E] uppercase block font-semibold">Đạm</span>
          <span class="text-sm font-extrabold text-[#4D6A34]">{{ product.nutrition?.protein ?? 0 }}g</span>
        </div>
        <!-- 3. Carbs -->
        <div class="px-1 border-l border-[#E3E8DC]">
          <span class="text-[10px] text-[#7A866E] uppercase block font-semibold">Carbs</span>
          <span class="text-sm font-extrabold text-[#2D3B1E]">{{ product.nutrition?.carbs ?? 0 }}g</span>
        </div>
        <!-- 4. Sugar -->
        <div class="px-1 border-l border-[#E3E8DC]">
          <span class="text-[10px] text-[#7A866E] uppercase block font-semibold">Đường</span>
          <span class="text-sm font-extrabold text-[#2D3B1E]">{{ product.nutrition?.sugar ?? 0 }}g</span>
        </div>
      </div>

      <!-- Price & Add to Cart -->
      <p class="text-[11px] text-[#7A866E]">
        Đã bán {{ (product.soldCount ?? 0).toLocaleString('vi-VN') }}
      </p>

      <div class="pt-2.5 flex items-center justify-between border-t border-[#F0F3EC]">
        <div>
          <span class="font-heading text-base sm:text-lg font-black text-[#242424]">
            {{ formatVnd(product.price) }}
          </span>
        </div>

        <button
          type="button"
          :disabled="!isInStock"
          @click.stop="handleAddToCart"
          class="add-to-cart-button group w-10 h-10 rounded-xl bg-[#4D6A34] text-white flex items-center justify-center shadow-xs cursor-pointer disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed disabled:shadow-none"
          :title="!isInStock ? 'Sản phẩm tạm hết hàng' : 'Thêm vào giỏ'"
          :aria-label="!isInStock ? 'Sản phẩm tạm hết hàng' : 'Thêm vào giỏ'"
        >
          <ShoppingBag class="add-to-cart-icon w-4.5 h-4.5" />
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.product-card {
  box-shadow: 0 1px 3px rgb(45 59 30 / 8%);
  transition: border-color 180ms ease, box-shadow 180ms ease, transform 180ms ease;
}

.product-card:hover,
.product-card:focus-within {
  transform: translateY(-2px);
  border-color: #6b7a3a;
  box-shadow: 0 10px 22px rgb(45 59 30 / 14%);
}

.add-to-cart-button {
  transition:
    background-color 160ms ease,
    box-shadow 160ms ease,
    scale 160ms ease,
    translate 160ms ease;
}

.add-to-cart-button:not(:disabled):hover {
  background-color: #3b4e24;
  box-shadow: 0 5px 12px rgb(59 78 36 / 22%);
  scale: 1.04;
  translate: 0 -1px;
}

.add-to-cart-button:not(:disabled):active {
  background-color: #2d3b1e;
  scale: 0.98;
  translate: 0 0;
}

.add-to-cart-button:focus-visible {
  outline: 2px solid #6b7a3a;
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  .product-card,
  .add-to-cart-button {
    transition: none;
  }

  .add-to-cart-button:not(:disabled):hover {
    scale: 1;
    translate: 0 0;
  }

}
</style>
