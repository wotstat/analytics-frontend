<template>
  <button @click="$emit('click')">
    <slot />
  </button>
</template>


<script setup lang="ts">
defineEmits<{ click: [] }>()
</script>


<style lang="scss" scoped>
button {
  border: none;
  border-radius: 50px;
  background-color: #7474742a;
  height: 30px;
  width: 30px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.15s;

  &:hover {
    background-color: #9a9a9a2a;
  }

  :deep(.icon) {
    width: 16px;
    height: 16px;
    display: block;
  }
}
</style>
