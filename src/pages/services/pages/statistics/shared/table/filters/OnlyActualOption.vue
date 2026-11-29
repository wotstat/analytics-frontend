<template>
  <label class="checkbox-option" :class="{ 'modal-mode': isModal }">
    <input v-model="onlyActual" type="checkbox">
    Только актуальные
  </label>
</template>

<script setup lang="ts">
const onlyActual = defineModel<boolean>({ required: true })
defineProps<{ isModal: boolean }>()
</script>

<style scoped lang="scss">
.checkbox-option {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;

  input {
    margin: 0;
    accent-color: var(--blue-color);
  }

  &.modal-mode {
    min-height: 36px;
    gap: 10px;
    font-size: 16px;

    input {
      flex: none;
      width: 18px;
      height: 18px;
    }
  }
}
</style>
