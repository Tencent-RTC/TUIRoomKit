<template>
  <span class="typing-dots" aria-hidden="true">
    <i />
    <i />
    <i />
  </span>
</template>

<style scoped lang="scss">
/* Dots inherit the caller's text color. */
.typing-dots {
  display: inline-flex;
  flex: none;
  gap: 3px;
  align-items: center;
}

.typing-dots i {
  width: 3px;
  height: 3px;
  background: currentcolor;
  border-radius: 50%;
  animation: typing-dots-pulse 1.4s ease-in-out infinite;
}

.typing-dots i:nth-child(2) {
  animation-delay: 0.18s;
}

.typing-dots i:nth-child(3) {
  animation-delay: 0.36s;
}

@keyframes typing-dots-pulse {
  0%,
  100% {
    opacity: 0.28;
    transform: translateY(0.75px);
  }

  50% {
    opacity: 1;
    transform: translateY(-0.75px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .typing-dots i {
    opacity: 0.6;
    animation: none;
  }
}
</style>
