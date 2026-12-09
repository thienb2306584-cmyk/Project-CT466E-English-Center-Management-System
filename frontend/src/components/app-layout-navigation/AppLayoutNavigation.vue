<template>
  <div class="flex items-center justify-between gap-2">
    <div class="flex items-center gap-2">
      <VaIconMenuCollapsed
        class="cursor-pointer"
        :class="{ 'x-flip': !isSidebarMinimized }"
        :color="collapseIconColor"
        @click="isSidebarMinimized = !isSidebarMinimized"
      />
      <nav class="flex items-center">
        <VaBreadcrumbs>
          <VaBreadcrumbsItem label="Cổng nội bộ" :to="{ name: 'dashboard' }" />
          <VaBreadcrumbsItem v-for="item in items" :key="item.label" :label="item.label" />
        </VaBreadcrumbs>
      </nav>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useColors } from 'vuestic-ui'
import { storeToRefs } from 'pinia'
import VaIconMenuCollapsed from '../icons/VaIconMenuCollapsed.vue'
import { useGlobalStore } from '../../stores/global-store'
import NavigationRoutes from '../sidebar/NavigationRoutes'

const { isSidebarMinimized } = storeToRefs(useGlobalStore())
const route = useRoute()

const findRouteName = (name: string): string => {
  const traverse = (routers: any[]): string => {
    for (const r of routers) {
      if (r.name === name) return r.displayName
      if (r.children) {
        const res = traverse(r.children)
        if (res) return res
      }
    }
    return ''
  }
  return traverse(NavigationRoutes.routes)
}

const items = computed(() => {
  const title = (route.meta?.title as string) || findRouteName(route.name as string)
  return title ? [{ label: title }] : []
})

const { getColor } = useColors()
const collapseIconColor = computed(() => getColor('secondary'))
</script>

<style lang="scss" scoped>
.x-flip {
  transform: scaleX(-100%);
}
</style>
