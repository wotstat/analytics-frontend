<template>
  <SectionLayout :title="route.meta.customTitle ?? ''" :sections>
    <Layout />
  </SectionLayout>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router'
import SectionLayout from '@/pages/shared/sidebarLayout/SectionLayout.vue'
import Layout from './Layout.vue'

const route = useRoute()
const sections = [{
  id: 'main',
  links: [
    { to: '/onslaught', label: 'Общее' },
    { to: '/onslaught/personal', label: 'Персональная' },
    { to: '/onslaught/leaderboard', label: 'Таблица лидеров' },
  ],
}]
</script>
