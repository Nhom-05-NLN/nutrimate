<script setup lang="ts">
import { computed, ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import { useChatStore } from '../../stores/chatStore';
import { useCartStore } from '../../stores/cartStore';
import { ChatSuggestedProduct, Product } from '../../types';
import { useAuthStore } from '../../stores/authStore';
import { useToastStore } from '../../stores/toastStore';
import { formatChatMessage } from '../../utils/chatMessageFormatter';
import {
  Bot,
  X,
  Send,
  Sparkles,
  ShoppingBag,
  ImagePlus,
  ChevronDown,
  Plus,
} from 'lucide-vue-next';

const chatStore = useChatStore();
const authStore = useAuthStore();
const router = useRouter();
const toastStore = useToastStore();
const isAdminRoute = computed(() => router.currentRoute.value.path.startsWith('/admin'));
const chatBlocked = computed(() => chatStore.isThinking || chatStore.requiresAuthentication || chatStore.guestSessionExpired);
const cartStore = useCartStore();

const inputText = ref('');
const messagesContainer = ref<HTMLDivElement | null>(null);
const chatPanelRef = ref<HTMLDivElement | null>(null);
const imageInput = ref<HTMLInputElement | null>(null);
const pendingImage = ref<File | null>(null);
const pendingImagePreview = ref('');
const maxNutritionImageBytes = 5 * 1024 * 1024;
const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp'];

const quickPrompts = [
  'Gợi ý món giàu protein, ít đường',
  'Tìm món ít calo cho bữa tối',
  'Tôi muốn giảm cân nhưng hay đói vặt',
  'Gợi ý thực phẩm phù hợp với chế độ Low-Carb',
];

function scrollToBottom() {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
    }
  });
}

watch(
  () => chatStore.messages.length,
  () => {
    scrollToBottom();
  }
);

function handleSend() {
  if (chatBlocked.value || (!inputText.value.trim() && !pendingImage.value)) return;
  const question = inputText.value.trim();
  const image = pendingImage.value;
  if (image && !authStore.accessToken) {
    void chatStore.analyzeImage(image, question);
    return;
  }
  inputText.value = '';
  clearPendingImage();
  if (image) void chatStore.analyzeImage(image, question);
  else chatStore.sendMessage(question);
}

function handleQuickPrompt(promptText: string) {
  if (pendingImage.value) inputText.value = promptText;
  else chatStore.sendMessage(promptText);
}

function handleImageSelected(event: Event) {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (file.size > maxNutritionImageBytes) {
    toastStore.show('Ảnh vượt quá dung lượng tối đa 5 MB.', 'error');
    return;
  }
  if (file.type && !allowedImageTypes.includes(file.type)) {
    toastStore.show('Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.', 'error');
    return;
  }
  clearPendingImage();
  pendingImage.value = file;
  pendingImagePreview.value = URL.createObjectURL(file);
}

function clearPendingImage() {
  if (pendingImagePreview.value) URL.revokeObjectURL(pendingImagePreview.value);
  pendingImagePreview.value = '';
  pendingImage.value = null;
}

function handleDocumentPointerDown(event: PointerEvent) {
  if (
    chatStore.isOpen &&
    event.target instanceof Node &&
    !chatPanelRef.value?.contains(event.target)
  ) {
    chatStore.closeChat();
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointerDown);
});

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleDocumentPointerDown);
  clearPendingImage();
});

function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

function handleAddToCartFromChat(product: Product) {
  cartStore.addItem({ ...product, isAiRecommended: true }, 1);
}

function hasNutritionFacts(product: ChatSuggestedProduct): product is Product {
  return product.nutrition !== undefined;
}

function openSuggestedProduct(product: ChatSuggestedProduct) {
  void router.push({
    path: `/product/${encodeURIComponent(product.id)}`,
    query: { source: 'ai' },
  });
}
</script>

<template>
  <div>
    <!-- Floating Trigger Button -->
    <button
      v-if="!chatStore.isOpen"
      type="button"
      @click="chatStore.openChat()"
      class="fixed bottom-6 right-6 z-40 bg-[#4D6A34] hover:bg-[#3B4E24] text-white px-5 py-3 rounded-full shadow-2xl flex items-center gap-3 transition-all duration-200 hover:scale-105 active:scale-95 group border border-white/20 min-h-[44px]"
      title="NutriBot AI - Tư vấn thực đơn & Macros"
      aria-label="Mở tư vấn NutriBot AI"
    >
      <div class="relative">
        <Bot class="w-5 h-5 text-[#EBF1E6]" />
        <span class="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-300 animate-ping"></span>
        <span class="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-300"></span>
      </div>
      <div class="flex flex-col text-left">
        <span class="text-xs font-bold font-heading text-white flex items-center gap-1.5">
          NutriBot AI
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-300"></span>
        </span>
        <span class="text-[10px] text-[#DCE7D0]">Tư vấn thực đơn & Macros</span>
      </div>
    </button>

    <!-- Chat Modal / Drawer Widget -->
    <Transition name="chat-panel">
      <div
        v-if="chatStore.isOpen"
        ref="chatPanelRef"
        class="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-[calc(100vw-20px)] sm:w-[480px] h-[660px] max-h-[90vh] bg-white rounded-3xl shadow-2xl border border-[#E3E8DC] flex flex-col overflow-hidden"
        role="dialog"
        aria-modal="true"
      >
      <!-- Chat Header -->
      <div class="p-4 bg-[#3B4E24] text-white flex items-center justify-between shadow-xs">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-2xl bg-[#4D6A34] border border-[#647C47] flex items-center justify-center text-[#EBF1E6]">
            <Bot class="w-5 h-5" />
          </div>
          <div>
            <div class="flex items-center gap-1.5">
              <h3 class="font-heading text-sm font-bold text-white">NutriBot AI Consultant</h3>
              <span
                title="Gemini 2.5 Flash"
                class="px-1.5 py-0.5 rounded-full bg-[#5A733E] text-[10px] font-semibold text-emerald-100 flex items-center gap-1"
              >
                <Sparkles class="w-2.5 h-2.5" /> v2.5
              </span>
            </div>
            <p class="text-[11px] text-[#DCE7D0] flex items-center gap-1">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              Đang trực tuyến • Chuyên gia cá nhân hóa dinh dưỡng
            </p>
          </div>
        </div>

        <button
          type="button"
          @click="chatStore.closeChat()"
          class="w-8 h-8 rounded-xl text-[#DCE7D0] hover:text-white hover:bg-[#4D6A34] hover:scale-105 active:scale-95 flex items-center justify-center transition-all duration-200 min-h-[44px] min-w-[44px]"
          aria-label="Đóng khung chat"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Messages Stream -->
      <div class="flex items-center gap-2 border-b border-[#E3E8DC] bg-white px-4 py-2.5">
        <div class="relative min-w-0 flex-1">
          <select
            :value="chatStore.conversationId || ''"
            :disabled="chatBlocked"
            aria-label="Chọn hội thoại"
            class="w-full appearance-none rounded-xl border border-[#E3E8DC] bg-[#FAF9F5] py-2 pl-3 pr-9 text-xs font-semibold text-[#344625] outline-none transition-colors hover:border-[#B8C9A8] focus:border-[#718C54] disabled:opacity-60"
            @change="chatStore.selectConversation(($event.target as HTMLSelectElement).value)"
          >
            <option v-if="!chatStore.conversationId" value="" disabled>Hội thoại mới</option>
            <option v-for="(conversation, index) in chatStore.conversations" :key="conversation.id" :value="conversation.id">Hội thoại {{ index + 1 }} · {{ new Date(conversation.createdAt).toLocaleDateString('vi-VN') }}</option>
          </select>
          <ChevronDown class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71805F]" />
        </div>
        <button
          type="button"
          :disabled="chatBlocked"
          @click="chatStore.newConversation()"
          class="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#4D6A34] px-3 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#3B4E24] hover:shadow-md active:translate-y-0 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8EA675] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-sm disabled:active:scale-100"
          aria-label="Bắt đầu hội thoại mới"
          title="Bắt đầu hội thoại mới"
        >
          <Plus class="h-4 w-4" />
          <span>Chat mới</span>
        </button>
      </div>
      <div
        ref="messagesContainer"
        class="flex-1 overflow-y-auto p-4 space-y-4 bg-[#FAF9F5]"
      >
        <button v-if="chatStore.hasEarlier" type="button" :disabled="chatBlocked" class="rounded-md text-xs text-[#4D6A34] underline transition-colors hover:text-[#2D3B1E] disabled:cursor-not-allowed disabled:opacity-50" @click="chatStore.loadEarlier()">Tải tin nhắn trước</button>
        <div
          v-for="msg in chatStore.messages"
          :key="msg.id"
          class="flex flex-col gap-1.5"
          :class="msg.sender === 'user' ? 'items-end' : 'items-start'"
        >
          <!-- Message Bubble -->
          <div
            class="max-w-[85%] rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed shadow-xs"
            :class="
              msg.sender === 'user'
                ? 'bg-[#4D6A34] text-white rounded-tr-xs'
                : 'bg-white text-[#2D3B1E] border border-[#E3E8DC] rounded-tl-xs'
            "
          >
            <img
              v-if="msg.imagePreview"
              :src="msg.imagePreview"
              alt="Ảnh thực phẩm được gửi để phân tích"
              class="mb-2 max-h-48 max-w-full rounded-xl object-contain"
            />
            <p class="whitespace-pre-line break-words">{{ msg.sender === 'bot' ? formatChatMessage(msg.text) : msg.text }}</p>
          </div>
          <button v-if="msg.failed" type="button" :disabled="chatBlocked" class="rounded-md text-xs text-red-700 underline transition-colors hover:text-red-900 disabled:cursor-not-allowed disabled:opacity-50" @click="chatStore.retryMessage(msg)">Gửi lại tin nhắn</button>

          <!-- Suggested Products Card in Bot Reply -->
          <div
            v-if="msg.suggestedProducts && msg.suggestedProducts.length > 0"
            class="w-full max-w-[95%] space-y-2 mt-1"
          >
            <span class="text-[10px] font-bold text-[#68725F] uppercase tracking-wider block">
              Gợi ý thực phẩm phù hợp với bạn:
            </span>
            <div class="grid grid-cols-1 gap-2">
              <div
                v-for="prod in msg.suggestedProducts"
                :key="prod.id"
                class="flex cursor-pointer items-center gap-2.5 rounded-2xl border border-[#E3E8DC] bg-white p-2 shadow-2xs transition-all hover:border-[#4D6A34] hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8EA675]"
                role="button"
                tabindex="0"
                @click="openSuggestedProduct(prod)"
                @keydown.enter="openSuggestedProduct(prod)"
                @keydown.space.prevent="openSuggestedProduct(prod)"
              >
                <img
                  :src="prod.image"
                  :alt="prod.name"
                  class="w-12 h-12 rounded-xl object-cover shrink-0 cursor-pointer"
                />
                <div class="flex-1 min-w-0">
                  <h4 class="font-heading text-xs font-bold text-[#2D3B1E] truncate">
                    {{ prod.name }}
                  </h4>
                  <div class="flex items-center gap-2 text-[10px] text-[#68725F]">
                    <template v-if="hasNutritionFacts(prod)">
                      <span>{{ prod.nutrition.calories }} kcal</span>
                      <span>•</span>
                      <span class="text-[#4D6A34] font-semibold">{{ prod.nutrition.protein }}g đạm</span>
                    </template>
                    <span v-else>Thông tin dinh dưỡng chưa cập nhật</span>
                  </div>
                  <span class="text-xs font-bold text-[#4D6A34]">
                    {{ formatVnd(prod.price) }}
                  </span>
                </div>
                <button
                  v-if="hasNutritionFacts(prod)"
                  type="button"
                  @click.stop="handleAddToCartFromChat(prod)"
                  class="px-2.5 py-1.5 rounded-xl bg-[#EBF1E6] hover:bg-[#4D6A34] text-[#4D6A34] hover:text-white hover:-translate-y-0.5 hover:shadow-sm active:translate-y-0 active:scale-95 shrink-0 transition-all duration-200 text-xs font-bold flex items-center gap-1"
                  title="Thêm vào giỏ"
                  aria-label="Thêm món này vào giỏ hàng"
                >
                  <ShoppingBag class="w-3.5 h-3.5" />
                  <span class="hidden sm:inline">Thêm</span>
                </button>
              </div>
            </div>
          </div>

          <span class="text-[10px] text-[#939D8A] px-1">{{ msg.timestamp }}</span>
        </div>

        <!-- Thinking Indicator -->
        <div v-if="chatStore.isThinking" class="flex items-center gap-2 text-[#7E8B73] text-xs py-2">
          <div class="w-7 h-7 rounded-xl bg-[#EBF1E6] text-[#4D6A34] flex items-center justify-center">
            <Bot class="w-4 h-4 animate-spin" />
          </div>
          <span>NutriBot đang chuẩn bị câu trả lời cho bạn…</span>
        </div>
      </div>

      <!-- Quick Prompt Suggestions -->
      <div v-if="chatStore.error" role="alert" class="px-4 py-2 bg-red-50 text-red-800 text-xs">
        {{ chatStore.error }}
        <RouterLink
          v-if="chatStore.requiresAuthentication || chatStore.requiresImageAuthentication"
          :to="isAdminRoute ? '/admin/login' : '/login'"
          class="underline ml-2"
        >
          Đăng nhập để tiếp tục
        </RouterLink>
        <button v-else-if="chatStore.guestSessionExpired" type="button" :disabled="chatStore.isThinking" class="ml-2 rounded-sm underline transition-colors hover:text-red-950 disabled:cursor-not-allowed disabled:opacity-50" @click="chatStore.restartGuestSession()">Bắt đầu phiên Guest mới</button>
        <button v-else-if="!chatStore.conversationId" type="button" :disabled="chatStore.isThinking" class="ml-2 rounded-sm underline transition-colors hover:text-red-950 disabled:cursor-not-allowed disabled:opacity-50" @click="chatStore.initialize()">Thử kết nối lại</button>
      </div>
      <div class="chat-prompt-strip flex gap-1.5 overflow-x-auto overscroll-x-contain border-t border-[#ECEFE7] bg-white px-4 py-2 touch-pan-x">
        <button
          v-for="qp in quickPrompts"
          :key="qp"
          type="button"
          @click="handleQuickPrompt(qp)"
          :disabled="chatBlocked"
          class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#F3F6EE] hover:bg-[#EBF1E6] hover:text-[#2D3B1E] hover:border-[#B8C9A8] hover:-translate-y-0.5 hover:shadow-sm active:translate-y-0 active:scale-95 text-[#556345] transition-all duration-200 border border-[#DEE5D4] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none disabled:active:scale-100"
        >
          {{ qp }}
        </button>
      </div>

      <!-- Chat Input Field -->
      <form @submit.prevent="handleSend" class="p-3 bg-white border-t border-[#ECEFE7] flex flex-col gap-2">
        <div v-if="pendingImagePreview" class="flex items-center gap-2 rounded-xl border border-[#DEE5D4] bg-[#F3F6EE] p-2">
          <img :src="pendingImagePreview" alt="Ảnh đính kèm" class="h-12 w-12 rounded-lg object-cover" />
          <span class="min-w-0 flex-1 truncate text-xs text-[#556345]">{{ pendingImage?.name }}</span>
          <button type="button" class="rounded-lg px-2 py-1 text-xs text-red-700 transition-all duration-200 hover:bg-white hover:shadow-sm active:scale-95" @click="clearPendingImage">Bỏ ảnh</button>
        </div>
        <div class="flex items-center gap-2">
        <input
          ref="imageInput"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          class="hidden"
          @change="handleImageSelected"
        />
        <button
          type="button"
          :disabled="chatBlocked"
          @click="imageInput?.click()"
          class="p-2.5 rounded-xl border border-[#DEE5D4] bg-white text-[#4D6A34] hover:border-[#B8C9A8] hover:bg-[#F3F6EE] hover:-translate-y-0.5 hover:shadow-sm active:translate-y-0 active:scale-95 disabled:opacity-40 transition-all duration-200 min-h-[44px] min-w-[44px] flex items-center justify-center disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none disabled:active:scale-100"
          aria-label="Tải ảnh thực phẩm để ước tính dinh dưỡng"
          :title="authStore.accessToken ? 'Phân tích ảnh thực phẩm' : isAdminRoute ? 'Đăng nhập Admin để phân tích ảnh' : 'Đăng nhập để phân tích ảnh'"
        >
          <ImagePlus class="w-4 h-4" />
        </button>
        <input
          type="text"
          v-model="inputText"
          :maxlength="pendingImage ? 1000 : 4000"
          :disabled="chatBlocked"
          aria-label="Câu hỏi gửi NutriBot"
          placeholder="Hỏi về calo, đạm, thực đơn giảm cân..."
          class="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FAF9F5] border border-[#DEE5D4] text-xs sm:text-sm text-[#2D3B1E] placeholder-[#8C9882] focus:bg-white focus:border-[#4D6A34] outline-none"
        />
        <button
          type="submit"
          :disabled="(!inputText.trim() && !pendingImage) || chatBlocked"
          class="p-2.5 rounded-xl bg-[#4D6A34] hover:bg-[#3B4E24] hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-95 text-white disabled:opacity-40 transition-all duration-200 min-h-[44px] min-w-[44px] flex items-center justify-center disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none disabled:active:scale-100"
          aria-label="Gửi tin nhắn"
        >
          <Send class="w-4 h-4" />
        </button>
        </div>
      </form>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.chat-panel-enter-active,
.chat-panel-leave-active {
  transition: opacity 220ms ease, transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.chat-panel-enter-from,
.chat-panel-leave-to {
  opacity: 0;
  transform: translateY(12px) scale(0.98);
}

.chat-prompt-strip {
  scrollbar-width: thin;
  scrollbar-color: #a8b995 #f3f6ee;
}

.chat-prompt-strip::-webkit-scrollbar {
  height: 5px;
}

.chat-prompt-strip::-webkit-scrollbar-track {
  background: #f3f6ee;
  border-radius: 999px;
}

.chat-prompt-strip::-webkit-scrollbar-thumb {
  background: #a8b995;
  border-radius: 999px;
}

@media (prefers-reduced-motion: reduce) {
  .chat-panel-enter-active,
  .chat-panel-leave-active {
    transition: none;
  }
}
</style>
