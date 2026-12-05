<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { Trash2, Plus, Minus } from 'lucide-vue-next';
import type { CartItem } from '../../types';
import { formatPackageLabel, formatVnd } from '../../utils/formatters';

const props = withDefaults(
  defineProps<{
    item: CartItem;
    compact?: boolean;
    selectable?: boolean;
    selected?: boolean;
  }>(),
  {
    compact: false,
    selectable: false,
    selected: false,
  }
);

const emit = defineEmits<{
  (e: 'toggleSelect'): void;
  (e: 'updateQuantity', quantity: number): void;
  (e: 'remove'): void;
}>();

const packageLabel = computed(() => formatPackageLabel(props.item.product.unit, props.item.product.package_size));
const itemTotal = computed(() => props.item.product.price * props.item.quantity);
const displayCalories = computed(() =>
  props.compact
    ? Math.round(props.item.product.nutrition.calories * props.item.quantity)
    : props.item.product.nutrition.calories
);
const displayProtein = computed(() =>
  props.compact
    ? Math.round(props.item.product.nutrition.protein * props.item.quantity * 10) / 10
    : props.item.product.nutrition.protein
);

const quantityInput = ref<string>(String(props.item.quantity));

watch(
  () => props.item.quantity,
  (newVal) => {
    quantityInput.value = String(newVal);
  }
);

function clampQuantity(raw: string): number {
  const num = parseInt(raw, 10);
  const maxStock = props.item.product.stock ?? 999;
  if (!num || num <= 0) return 1;
  return Math.min(num, maxStock);
}

function handleInput(event: Event) {
  const target = event.target as HTMLInputElement;
  const cleanVal = target.value.replace(/\D/g, '');
  quantityInput.value = cleanVal;
  target.value = cleanVal;
  if (cleanVal !== '') {
    const num = parseInt(cleanVal, 10);
    if (num > 0) emit('updateQuantity', clampQuantity(cleanVal));
  }
}

function handleBlur() {
  const validNum = clampQuantity(quantityInput.value);
  quantityInput.value = String(validNum);
  emit('updateQuantity', validNum);
}
</script>

<template>
  <article
    :class="
      compact
        ? 'p-3.5 rounded-2xl border border-[#E3E8DC] bg-white hover:border-[#4D6A34] transition-all shadow-2xs'
        : 'p-4 sm:p-5 hover:bg-[#FAF9F5] transition-colors'
    "
  >
    <!-- Top: Checkbox + Thumbnail + Full Product Info + Remove -->
    <div class="flex items-start" :class="compact ? 'gap-3' : 'gap-3 sm:gap-4'">
      <label v-if="selectable && !compact" class="flex items-center cursor-pointer pt-2 shrink-0">
        <input
          type="checkbox"
          :checked="selected"
          @change="emit('toggleSelect')"
          class="accent-[#4D6A34] w-5 h-5 rounded cursor-pointer"
          aria-label="Chọn sản phẩm"
        />
      </label>

      <img
        :src="item.product.image"
        :alt="item.product.name"
        :class="compact ? 'w-16 h-16 rounded-xl' : 'w-16 h-16 sm:w-20 sm:h-20 rounded-2xl'"
        class="object-cover shrink-0 border border-[#E8ECE2] shadow-2xs"
        loading="lazy"
      />

      <div class="flex-1 min-w-0">
        <div class="flex items-start justify-between gap-2">
          <component
            :is="compact ? 'h4' : 'h3'"
            :class="compact ? 'text-sm' : 'text-sm sm:text-base'"
            class="font-heading font-bold text-[#242424] leading-snug wrap-break-word"
          >
            {{ item.product.name }}
          </component>

          <button
            type="button"
            @click="emit('remove')"
            :class="compact ? 'min-h-9 min-w-9 p-1.5 rounded-lg' : 'min-h-10 min-w-10 p-2 rounded-xl'"
            class="-mr-1.5 -mt-1 text-[#8C9484] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0 flex items-center justify-center"
            title="Xóa món khỏi giỏ hàng"
            aria-label="Xóa món"
          >
            <Trash2 :class="compact ? 'w-4 h-4' : 'w-4.5 h-4.5'" />
          </button>
        </div>

        <p class="text-xs text-[#7A866E] mt-1">
          Quy cách:
          <strong class="font-semibold text-[#242424]">{{ packageLabel || '—' }}</strong>
        </p>

        <div class="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-2">
          <span
            :class="compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'"
            class="inline-flex items-center gap-1 rounded-xl sm:rounded-full bg-[#FAF9F5] border border-[#CCD7BC] font-bold text-[#4D6A34] sm:whitespace-nowrap tabular-nums"
          >
            ⚡ {{ displayCalories }} kcal{{ !compact && packageLabel ? ` / ${packageLabel}` : '' }}
          </span>
          <span
            :class="compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'"
            class="inline-flex items-center rounded-full bg-[#EBF7E5] font-bold text-[#3B4E24] whitespace-nowrap tabular-nums"
          >
            {{ displayProtein }}g Đạm
          </span>
        </div>
      </div>
    </div>

    <!-- Bottom: Unit Price, Quantity Stepper & Line Total -->
    <div
      :class="[
        compact ? 'mt-3 pt-2.5 gap-2' : 'mt-3.5 pt-3 gap-3',
        !compact && selectable ? 'sm:pl-9' : '',
      ]"
      class="border-t border-[#F0F3EC] flex items-center justify-between"
    >
      <span v-if="compact" class="font-heading text-sm font-black text-[#242424] tabular-nums">
        {{ formatVnd(itemTotal) }}
      </span>
      <span v-else class="hidden sm:inline text-xs text-[#7A866E] tabular-nums">
        Đơn giá: <strong class="font-bold text-[#576449]">{{ formatVnd(item.product.price) }}</strong>
      </span>

      <div :class="compact ? '' : 'w-full sm:w-auto flex items-center justify-between sm:justify-end gap-4 sm:gap-5'">
        <div
          :class="compact ? 'rounded-xl bg-[#FAF9F5] p-0.5' : 'rounded-2xl bg-white p-1'"
          class="inline-flex items-center border border-[#CCD7BC] shadow-2xs"
        >
          <button
            type="button"
            @click="emit('updateQuantity', item.quantity - 1)"
            :class="compact ? 'w-7 h-7 min-h-8 min-w-8 rounded-lg hover:bg-white' : 'w-8 h-8 min-h-9 min-w-9 rounded-xl hover:bg-[#FAF9F5]'"
            class="flex items-center justify-center text-[#576449] transition-colors cursor-pointer"
            aria-label="Giảm số lượng"
          >
            <Minus class="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
          <input
            type="text"
            inputmode="numeric"
            pattern="[0-9]*"
            :value="quantityInput"
            @input="handleInput"
            @blur="handleBlur"
            @focus="($event.target as HTMLInputElement).select()"
            @keydown.enter="($event.target as HTMLInputElement).blur()"
            :class="compact ? 'w-8 text-xs focus:bg-white rounded' : 'w-10 text-sm focus:bg-[#FAF9F5] rounded-lg'"
            class="text-center font-black text-[#242424] bg-transparent outline-none transition-colors p-0 border-0 tabular-nums"
            aria-label="Số lượng sản phẩm"
          />
          <button
            type="button"
            @click="emit('updateQuantity', item.quantity + 1)"
            :class="compact ? 'w-7 h-7 min-h-8 min-w-8 rounded-lg hover:bg-white' : 'w-8 h-8 min-h-9 min-w-9 rounded-xl hover:bg-[#FAF9F5]'"
            class="flex items-center justify-center text-[#576449] transition-colors cursor-pointer"
            aria-label="Tăng số lượng"
          >
            <Plus class="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        </div>

        <div v-if="!compact" class="text-right tabular-nums">
          <span class="font-heading text-base font-black text-[#242424] block">
            {{ formatVnd(itemTotal) }}
          </span>
          <span class="sm:hidden text-[11px] text-[#7A866E] block">
            Đơn giá: {{ formatVnd(item.product.price) }}
          </span>
        </div>
      </div>
    </div>
  </article>
</template>
