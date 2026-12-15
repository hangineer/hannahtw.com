<!-- 暫時頁面（003）：讓關於我頁的精選作品連結不會 404。005 會取代 -->
<script setup lang="ts">
const route = useRoute()
</script>

<template>
  <h1>{{ route.params.slug }}</h1>
</template>
