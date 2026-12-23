<template>
  <nav class="steps" aria-label="訂購進度">
    <template v-for="(label, index) in steps" :key="label">
      <button
        type="button"
        class="step"
        :class="{ active: step === index, passed: index < step }"
        :aria-current="step === index ? 'step' : undefined"
        @click="emit('jump', index)"
      >
        <span class="step-number"
          ><span v-if="index < step">✓</span
          ><span v-else>{{ String(index + 1).padStart(2, '0') }}</span></span
        >
        <span class="step-text">{{ label }}</span>
      </button>
      <span v-if="index < steps.length - 1" class="step-line" aria-hidden="true"></span>
    </template>
  </nav>
</template>

<script setup>
// 頂部四個步驟的進度導覽。
const props = defineProps({ step: { type: Number, required: true } })
const emit = defineEmits(['jump'])
import { store } from '../data/demoStore'
import { computed } from 'vue'
const steps = computed(() => store.steps.map((s) => s.title))
</script>
