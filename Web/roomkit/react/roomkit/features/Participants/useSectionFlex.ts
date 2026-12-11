import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { DependencyList } from 'react';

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
 * `content` lists whatever changes the sections' natural height.
 */
export function useSectionFlex(content: DependencyList) {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const joinedSectionRef = useRef<HTMLElement | null>(null);
  const [joinedTall, setJoinedTall] = useState(false);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);
  const observedRef = useRef<Array<HTMLElement | null>>([]);

  const syncSectionFlex = useCallback(() => {
    const body = bodyRef.current;
    if (!body) {
      return;
    }
    setJoinedTall(sectionContentHeight(joinedSectionRef.current) > body.clientHeight / 2);
  }, []);

  // A layout effect, so the observer exists before the observing effect below runs on mount.
  useLayoutEffect(() => {
    resizeObserverRef.current = new ResizeObserver(syncSectionFlex);
    return () => {
      resizeObserverRef.current?.disconnect();
      resizeObserverRef.current = null;
      observedRef.current = [];
    };
  }, [syncSectionFlex]);

  // Sections mount and unmount with their content, which swaps the observed elements.
  useLayoutEffect(() => {
    const resizeObserver = resizeObserverRef.current;
    const elements = [bodyRef.current, joinedSectionRef.current];
    if (resizeObserver && elements.some((element, index) => element !== observedRef.current[index])) {
      resizeObserver.disconnect();
      elements.forEach((element) => {
        if (element) {
          resizeObserver.observe(element);
        }
      });
      observedRef.current = elements;
    }
    syncSectionFlex();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, content);

  return { bodyRef, joinedSectionRef, joinedTall };
}
