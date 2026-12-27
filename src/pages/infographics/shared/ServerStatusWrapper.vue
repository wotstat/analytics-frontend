<template>

  <slot :show-error="showError" :status="slotStatus"></slot>
  <ModalWindow
    :display="showErrorPopup"
    title="Ошибка запроса"
    title-size="large"
    class="query-error-popup"
    @close="showErrorPopup = false">
    <p>Ошибка запроса данных</p>
    <p v-if="status && isErrorStatus(status)" class="error-text">{{ status.reason }}</p>
  </ModalWindow>

</template>

<script lang="ts" setup>
import { Status, loading, success, isErrorStatus } from '@/db'
import { computed, ref } from 'vue'
import ModalWindow from '@/shared/ui/modalWindow/ModalWindow.vue'

const showErrorPopup = ref(false)


const props = defineProps<{
  status?: Status
}>()


const hasError = computed(() => {
  return props.status && isErrorStatus(props.status)
})

const slotStatus = computed(() => {
  if (props.status === undefined || props.status == success) return 'success'
  if (props.status === loading) return 'loading'
  return 'error'
})

function showError() {
  if (hasError.value) {
    showErrorPopup.value = true
  }
}

</script>

<style lang="scss" scoped>
.card-main-info.error {
  cursor: pointer;
}

:global(.query-error-popup.modal-window > .modal) {
  height: auto;

  @media (min-width: 701px) {
    width: 540px;
  }
}

.error-text {
  margin-top: 16px;
  overflow-wrap: anywhere;
}
</style>