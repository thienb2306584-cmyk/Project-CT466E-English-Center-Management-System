<template>
  <div class="flex items-center gap-2 select-none">
    <div
      class="flex items-center justify-center rounded-lg font-bold tracking-tight"
      :style="{
        width: `${height + 10}px`,
        height: `${height + 10}px`,
        backgroundColor: start === '#FFF' ? 'rgba(255,255,255,0.2)' : 'var(--va-primary)',
        color: '#fff',
      }"
    >
      <img
        src="./logoECMS.png"
        alt="ECMS Logo"
        class="rounded-lg object-contain"
        :style="{
          height: `${height + 12}px`,
          width: 'auto',
          backgroundColor: start === '#FFF' ? '#FFFFFF' : 'transparent',
          padding: start === '#FFF' ? '4px' : '0px',
        }"
      />
    </div>
    <div class="leading-tight">
      <div
        class="font-bold tracking-tight"
        :style="{
          color: start === '#FFF' ? '#FFF' : 'var(--va-text-primary)',
          fontSize: `${Math.round(height * 0.78)}px`,
        }"
      >
        ECMS English
      </div>
      <div
        v-if="showSubtitle"
        class="text-[11px] font-medium opacity-75"
        :style="{ color: start === '#FFF' ? '#E0E7FF' : 'var(--va-secondary)' }"
      >
        Trung tâm Anh ngữ
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
withDefaults(
  defineProps<{
    height?: number
    start?: string
    end?: string
    showSubtitle?: boolean
  }>(),
  {
    height: 22,
    start: 'primary',
    end: 'info',
    showSubtitle: false,
  },
)
</script>
