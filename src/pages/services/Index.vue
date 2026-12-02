<template>
  <SectionLayout
    :title="route.meta.customTitle ?? ''"
    :title-class="route.meta.titleClass"
    :sections>
    <RouterView v-slot="{ Component }">
      <KeepAlive exclude="BattleOfBloggers2025">
        <component :is="Component" />
      </KeepAlive>
    </RouterView>
  </SectionLayout>
</template>

<script setup lang="ts">
import { RouterView, useRoute } from 'vue-router'
import SectionLayout from '@/pages/shared/sidebarLayout/SectionLayout.vue'
import { setFeatureVisit } from '@/shared/uiKit/newFeatureBadge/newFeatureBadge'

const route = useRoute()
const sections = [
  {
    id: 'main',
    links: [
      // { to: '/services/vehicles', label: 'Статистика техники' },
      // { to: '/services/maps', label: 'Статистика карт' },
      // { to: '/services/marks', label: 'Отметки' },
      // { to: '/services/mastery', label: 'Мастера' },
      { to: '/services/raccoon-recipes', label: 'Рецепты Матраса' },
    ],
  },
  {
    id: 'onslaught',
    title: 'Натиск',
    links: [
      { to: '/services/onslaught', label: 'Общее' },
      { to: '/services/onslaught/personal', label: 'Персональная' },
      { to: '/services/onslaught/leaderboard', label: 'Таблица лидеров' },
    ],
  },
  {
    id: 'archive',
    title: 'Архив',
    defaultCollapsed: true,
    links: [
      { to: '/services/compare-versions', label: 'Сравнение версий' },
      { to: '/services/bb25', label: 'Битва блогеров 2025' },
    ],
  },
]

setFeatureVisit('services')
</script>
