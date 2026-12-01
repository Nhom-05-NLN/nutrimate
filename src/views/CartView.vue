<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useCartStore, getCartItemKey } from '../stores/cartStore';
import { useAuthStore } from '../stores/authStore';
import { useToastStore } from '../stores/toastStore';
import CartItemRow from '../components/cart/CartItemRow.vue';
import CartSuggestedProducts from '../components/cart/CartSuggestedProducts.vue';
import {
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Award,
  ArrowLeft,
  ShoppingBag,
  Flame,
  Dumbbell,
  AlertCircle,
  Tag,
} from 'lucide-vue-next';

const router = useRouter();
const cartStore = useCartStore();
const authStore = useAuthStore();
const toastStore = useToastStore();

function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

// Tính toán dựa trên các món ĐƯỢC CHỌN để checkout
const subtotal = computed(() => cartStore.selectedAmount);
const shippingFee = computed(() => (subtotal.value > 0 ? (subtotal.value >= 300000 ? 0 : 25000) : 0));
const amountToFreeship = computed(() => Math.max(0, 300000 - subtotal.value));
const freeshipProgress = computed(() => Math.min(100, Math.round((subtotal.value / 300000) * 100)));
const grandTotal = computed(() => Math.max(0, subtotal.value + shippingFee.value));

function goToCheckout() {
  if (!authStore.currentUser) {
    toastStore.show('Vui lòng đăng nhập để thanh toán', 'warning');
    router.push({ name: 'login', query: { redirect: '/checkout' } });
    return;
  }
  if (cartStore.selectedCount === 0) {
    toastStore.show('Vui lòng chọn ít nhất 1 sản phẩm để thanh toán', 'warning');
    return;
  }
  router.push('/checkout');
}
</script>

<template>
  <div class="max-w-[1316px] mx-auto px-4 sm:px-8 py-8 space-y-10">
    <!-- Header Title -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <h1 class="font-heading text-2xl sm:text-3xl lg:text-4xl font-black text-[#242424]">
        Giỏ hàng của bạn
      </h1>

      <button
        v-if="cartStore.items.length > 0"
        type="button"
        @click="cartStore.clearCart()"
        class="text-xs font-semibold text-[#8C9484] hover:text-rose-600 transition-colors self-start sm:self-auto cursor-pointer"
      >
        Xóa tất cả
      </button>
    </div>

    <!-- Empty State -->
    <div v-if="cartStore.items.length === 0" class="p-16 text-center bg-white rounded-3xl border border-[#E3E8DC] space-y-4 shadow-2xs">
      <div class="w-20 h-20 rounded-full bg-[#FAF9F5] text-[#7A866E] flex items-center justify-center mx-auto border border-[#E8ECE2]">
        <ShoppingBag class="w-10 h-10 stroke-[1.5]" />
      </div>
      <h3 class="font-heading text-xl font-bold text-[#242424]">Giỏ hàng của bạn đang trống</h3>
      <p class="text-sm text-[#7A866E] max-w-md mx-auto leading-relaxed">
        Hãy khám phá các dòng thực phẩm sạch kiểm soát calo và dinh dưỡng khoa học của NutriMate.
      </p>
      <RouterLink
        to="/catalog"
        class="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-[#4D6A34] hover:bg-[#3B4E24] text-white text-sm font-bold shadow-md transition-all cursor-pointer min-h-[44px]"
      >
        <ShoppingBag class="w-4 h-4" />
        <span>Khám phá thực đơn ngay</span>
      </RouterLink>
    </div>

    <!-- Main Content 2 Columns (Figma 04) -->
    <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <!-- Cột Trái: Bảng danh sách sản phẩm trong giỏ -->
      <div class="lg:col-span-8 space-y-5">
        <!-- Nutrition Quick Stat Banner (CN_17 / CN_18) -->
        <div class="p-4 sm:p-5 rounded-3xl bg-[#232722] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm border border-slate-800">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-2xl bg-[#4D6A34] flex items-center justify-center text-white shrink-0">
              <Flame class="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <span class="text-xs text-[#CCD7BC] block font-medium">Dinh dưỡng món được chọn thanh toán</span>
              <span class="text-sm font-bold text-white">
                {{ cartStore.selectedCount }} / {{ cartStore.totalCount }} món đang chọn
              </span>
            </div>
          </div>

          <div class="flex items-center gap-6 divide-x divide-slate-700/60 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800">
            <div class="flex items-center gap-2">
              <Flame class="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <span class="text-[10px] text-[#A6B299] uppercase block font-semibold">Năng Lượng</span>
                <span class="font-heading text-sm font-extrabold text-white">{{ cartStore.selectedCalories }} kcal</span>
              </div>
            </div>

            <div class="flex items-center gap-2 pl-6">
              <Dumbbell class="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <span class="text-[10px] text-[#A6B299] uppercase block font-semibold">Chất Đạm</span>
                <span class="font-heading text-sm font-extrabold text-white">{{ cartStore.selectedProtein }}g</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Bảng Sản Phẩm -->
        <div class="bg-white rounded-3xl border border-[#E3E8DC] overflow-hidden shadow-2xs">
          <!-- Header Bảng -->
          <div class="px-6 py-4 bg-[#F6F8F3] border-b border-[#E8ECE2] flex items-center justify-between text-sm font-bold text-[#4E5C3E]">
            <label class="flex items-center gap-3.5 cursor-pointer select-none">
              <input
                type="checkbox"
                :checked="cartStore.isAllSelected"
                @change="cartStore.toggleSelectAll()"
                class="accent-[#4D6A34] w-5 h-5 rounded cursor-pointer"
              />
              <span>Chọn tất cả ({{ cartStore.items.length }} món)</span>
            </label>
            <div class="hidden sm:flex items-center gap-6">
              <span class="w-24 text-right shrink-0">Đơn giá</span>
              <span class="w-32 text-center shrink-0">Số lượng</span>
              <span class="w-28 text-right shrink-0">Thành tiền</span>
              <div class="w-11 shrink-0" aria-hidden="true"></div>
            </div>
          </div>

          <!-- Items Rows (dùng CartItemRow) -->
          <div class="divide-y divide-[#F0F3EC]">
            <CartItemRow
              v-for="item in cartStore.items"
              :key="getCartItemKey(item.product.id)"
              :item="item"
              :selectable="true"
              :selected="cartStore.isItemSelected(item.product.id)"
              @toggle-select="cartStore.toggleSelectItem(item.product.id)"
              @update-quantity="(qty) => cartStore.updateQuantity(item.product.id, qty)"
              @remove="cartStore.removeItem(item.product.id)"
            />
          </div>
        </div>

        <RouterLink
          to="/catalog"
          class="inline-flex items-center gap-2 text-sm font-bold text-[#4D6A34] hover:text-[#242424] transition-colors pt-2"
        >
          <ArrowLeft class="w-4 h-4" />
          <span>Tiếp tục chọn mua thêm thực phẩm</span>
        </RouterLink>
      </div>

      <!-- Cột Phải: Hộp Tóm Tắt Đơn Hàng (Figma 04) -->
      <aside class="lg:col-span-4 bg-white p-7 rounded-3xl border border-[#E3E8DC] shadow-sm space-y-6">
        <div class="border-b border-[#F0F3EC] pb-4 flex items-center justify-between">
          <h2 class="font-heading text-xl font-black text-[#242424]">
            Tóm tắt đơn hàng
          </h2>
          <span class="text-xs font-bold text-[#4D6A34] bg-[#EBF7E5] px-2.5 py-1 rounded-full border border-[#CCD7BC]">
            Đang chọn {{ cartStore.selectedCount }} món
          </span>
        </div>

        <!-- Cảnh báo nếu chưa chọn món nào -->
        <div
          v-if="cartStore.selectedCount === 0"
          class="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2.5"
        >
          <AlertCircle class="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>Vui lòng tích chọn ít nhất 1 sản phẩm ở cột bên trái để tiến hành thanh toán.</span>
        </div>

        <!-- Progress Freeship (Hệ thống tự tính) -->
        <div class="p-3.5 rounded-2xl bg-[#F4F7EF] border border-[#DEE5D4] space-y-2 text-xs">
          <div class="flex items-center justify-between font-bold">
            <span v-if="subtotal >= 300000" class="text-[#4D6A34] flex items-center gap-1.5">
              <span>✓ Đơn đã đủ điều kiện <strong>FREESHIP</strong></span>
            </span>
            <span v-else class="text-[#576449]">
              Mua thêm <strong class="text-[#4D6A34]">{{ formatVnd(amountToFreeship) }}</strong> để được Freeship
            </span>
            <span class="text-[#7A866E] text-[11px] font-semibold">{{ freeshipProgress }}%</span>
          </div>
          <div class="w-full h-2 bg-[#E3E8DC] rounded-full overflow-hidden">
            <div
              class="h-full bg-[#4D6A34] rounded-full transition-all duration-300"
              :style="{ width: `${freeshipProgress}%` }"
            ></div>
          </div>
        </div>

        <div class="space-y-3.5 text-sm text-[#576449]">
          <div class="flex justify-between">
            <span>Tạm tính ({{ cartStore.selectedCount }} món)</span>
            <span class="font-bold text-[#242424]">{{ formatVnd(subtotal) }}</span>
          </div>

          <div class="flex justify-between">
            <span>Phí vận chuyển</span>
            <div class="text-right">
              <span v-if="shippingFee === 0 && subtotal > 0" class="font-bold text-[#4D6A34]">MIỄN PHÍ (Đơn ≥ 300k)</span>
              <span v-else class="font-bold text-[#242424]">{{ formatVnd(shippingFee) }}</span>
            </div>
          </div>

          <div class="pt-1">
            <div class="p-2.5 rounded-xl bg-[#FAF9F5] border border-[#E3E8DC] text-xs text-[#576449] flex items-center justify-between">
              <span class="flex items-center gap-1.5 font-semibold text-[#4D6A34]">
                <Tag class="w-3.5 h-3.5" />
                Mã giảm giá
              </span>
              <span class="text-[11px] text-[#7A866E]">Áp dụng ở bước Thanh toán</span>
            </div>
          </div>
        </div>

        <div class="pt-5 border-t border-[#E3E8DC] flex items-baseline justify-between">
          <div>
            <span class="font-heading text-lg font-bold text-[#242424] block">Tổng cộng</span>
            <span class="text-xs text-[#7A866E]">(Đã bao gồm VAT)</span>
          </div>
          <span class="font-heading text-3xl font-black text-[#242424]">
            {{ formatVnd(grandTotal) }}
          </span>
        </div>

        <button
          type="button"
          @click="goToCheckout"
          :disabled="cartStore.selectedCount === 0"
          class="w-full py-4 rounded-2xl bg-[#4D6A34] hover:bg-[#3B4E24] active:bg-[#2D3B1E] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-base shadow-md flex items-center justify-center gap-2.5 transition-all min-h-[48px] cursor-pointer"
        >
          <span>Tiến hành đặt hàng ({{ formatVnd(grandTotal) }})</span>
          <ArrowRight class="w-5 h-5" />
        </button>

        <!-- 3 Tiêu chí an tâm -->
        <div class="pt-5 border-t border-[#F0F3EC] space-y-3 text-xs text-[#6B7562]">
          <div class="flex items-center gap-2.5">
            <ShieldCheck class="w-4.5 h-4.5 text-[#4D6A34] shrink-0" />
            <span>Bảo mật thanh toán chuẩn PCI-DSS & SSL</span>
          </div>
          <div class="flex items-center gap-2.5">
            <RefreshCw class="w-4.5 h-4.5 text-[#4D6A34] shrink-0" />
            <span>Đổi trả 7 ngày nếu lỗi sản phẩm</span>
          </div>
          <div class="flex items-center gap-2.5">
            <Award class="w-4.5 h-4.5 text-[#4D6A34] shrink-0" />
            <span>100% chính hãng có kiểm định dinh dưỡng</span>
          </div>
        </div>
      </aside>
    </div>

    <!-- Món ăn kèm gợi ý cho bữa ăn của bạn -->
    <CartSuggestedProducts />
  </div>
</template>
