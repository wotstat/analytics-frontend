<template>
  <component :is="iconByName.get(props.icon)" />
</template>


<script lang="ts">
import type { Component } from 'vue'

const icons = import.meta.glob<Component>('./assets/*.svg', { eager: true, import: 'default' })
const iconByName = new Map(Object.entries(icons).map(([key, value]) => [key.replace('./assets/', '').replace('.svg', ''), value]))
</script>

<script setup lang="ts">
import type { IconType } from './utils'

const props = defineProps<{ icon: IconType }>()
</script>
