<script setup lang="ts">
import { AlertCircle } from 'lucide-vue-next';

const props = defineProps<{
  modelValue: boolean;
  title: string;
  description: string;
  saving?: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'confirm'): void;
}>();

function close() {
  if (props.saving) return;
  emit('update:modelValue', false);
}

function confirm() {
  if (props.saving) return;
  emit('confirm');
}
</script>

<template>
  <div
    v-if="modelValue"
    class="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
    @click.self="close"
  >
    <section
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
      aria-describedby="confirm-delete-description"
      class="w-full max-w-xl rounded-3xl border border-[#E3E8DC] bg-white p-6 shadow-2xl"
    >
      <div class="flex items-start gap-4">
        <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-rose-100 bg-rose-50 text-rose-600">
          <AlertCircle class="h-6 w-6" />
        </div>
        <div class="min-w-0">
          <h2 id="confirm-delete-title" class="font-heading text-lg font-black text-[#2D3B1E]">
            {{ title }}
          </h2>
          <p class="mt-1 text-sm text-[#7A866E]">Hành động này không thể hoàn tác</p>
        </div>
      </div>

      <p id="confirm-delete-description" class="mt-5 text-sm leading-6 text-[#576449]">
        {{ description }}
      </p>

      <div class="mt-7 flex items-center justify-end gap-3">
        <button
          type="button"
          :disabled="saving"
          class="rounded-2xl border border-[#DEE5D4] bg-white px-5 py-3 text-sm font-bold text-[#576449] transition-colors hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-60"
          @click="close"
        >
          Hủy bỏ
        </button>
        <button
          type="button"
          :disabled="saving"
          class="rounded-2xl bg-rose-600 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-rose-700 disabled:cursor-wait disabled:opacity-60"
          @click="confirm"
        >
          {{ saving ? 'Đang xóa...' : 'Xác nhận xóa' }}
        </button>
      </div>
    </section>
  </div>
</template>
