import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { WatchSource } from 'vue';

function sectionContentHeight(section: HTMLElement | null): number {
  if (!section) {
    return 0;
  }
  // Children are the heading and the (possibly scrolling) rows; scrollHeight
  // gives the rows' natural height even while the group is capped.
  const styles = getComputedStyle(section);
  return Array.from(section.children).reduce(
    (height, child) => height + child.scrollHeight,
    Number.parseFloat(styles.paddingTop) + Number.parseFloat(styles.borderTopWidth),
  );
}

/**
 * Splits the panel body between the joined and pending groups. Only the joined
 * group is measured: it is "tall" when its natural content would exceed half
 * the body, and is then capped at half; the pending group sits right below it.
 */
export function useSectionFlex(content: WatchSource) {
  const bodyRef = ref<HTMLElement | null>(null);
  const joinedSectionRef = ref<HTMLElement | null>(null);
  const joinedTall = ref(false);
  let resizeObserver: ResizeObserver | null = null;

  function syncSectionFlex() {
    const body = bodyRef.value;
    if (!body) {
      return;
    }
    joinedTall.value = sectionContentHeight(joinedSectionRef.value) > body.clientHeight / 2;
  }

  function observeSections() {
    if (!resizeObserver) {
      return;
    }
    resizeObserver.disconnect();
    [bodyRef.value, joinedSectionRef.value].forEach((element) => {
      if (element) {
        resizeObserver?.observe(element);
      }
    });
    syncSectionFlex();
  }

  onMounted(() => {
    resizeObserver = new ResizeObserver(syncSectionFlex);
    observeSections();
  });
  onBeforeUnmount(() => {
    resizeObserver?.disconnect();
    resizeObserver = null;
  });
  watch([bodyRef, joinedSectionRef], observeSections);
  watch(content, () => {
    void nextTick(syncSectionFlex);
  });

  return { bodyRef, joinedSectionRef, joinedTall };
}
