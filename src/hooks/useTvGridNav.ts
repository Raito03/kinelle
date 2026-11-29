import { useEffect, type RefObject } from 'react';

/**
 * TV D-pad focus navigation for the pages inside Layout: a document-level
 * capture listener. Zone-aware: in the nav, Left/Right stay in the nav; the
 * page itself uses grid spatial navigation (rows by vertical position).
 */
export function useTvGridNav(enabled: boolean, containerRef: RefObject<HTMLElement | null>, navRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!enabled) return;

    const FOCUSABLE_SEL = 'button, a, input, [tabindex]:not([tabindex="-1"]), [role="button"], [role="tab"]';

    function getVisibleFocusables(container: HTMLElement): HTMLElement[] {
      return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SEL))
        .filter((el) => !(el as HTMLButtonElement | HTMLInputElement).disabled && el.tabIndex >= 0 && el.offsetWidth > 0);
    }

    /** Group elements into rows: same top or same vertical centre (±12px). */
    function getRows(items: HTMLElement[]): HTMLElement[][] {
      if (items.length === 0) return [];
      const sorted = [...items].sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      const rows: HTMLElement[][] = [];
      let currentRow: HTMLElement[] = [sorted[0]];
      let rowTop = sorted[0].getBoundingClientRect().top;
      const centre = (el: HTMLElement) => el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2;
      for (let i = 1; i < sorted.length; i++) {
        const top = sorted[i].getBoundingClientRect().top;
        // Centres match for controls of different heights, such as the app bar's
        if (Math.abs(top - rowTop) < 12 || Math.abs(centre(sorted[i]) - centre(currentRow[0])) < 12) {
          currentRow.push(sorted[i]);
        } else {
          rows.push(currentRow);
          currentRow = [sorted[i]];
          rowTop = top;
        }
      }
      rows.push(currentRow);
      for (const row of rows) row.sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
      return rows;
    }

    /** Find nearest element in targetRow by horizontal center. */
    function nearestInRow(targetRow: HTMLElement[], refEl: HTMLElement): HTMLElement {
      const refCenter = refEl.getBoundingClientRect().left + refEl.getBoundingClientRect().width / 2;
      let best = targetRow[0];
      let bestDist = Infinity;
      for (const el of targetRow) {
        const center = el.getBoundingClientRect().left + el.getBoundingClientRect().width / 2;
        const dist = Math.abs(center - refCenter);
        if (dist < bestDist) { bestDist = dist; best = el; }
      }
      return best;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const { key } = e;

      // Back (Escape / Android BACK) is handled app-wide in useBackNavigation.

      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) return;

      const active = document.activeElement as HTMLElement | null;
      const onBody = !active || active === document.body || active === document.documentElement;

      const navEl = navRef.current;
      const containerEl = containerRef.current;
      if (!navEl || !containerEl) return;

      const navItems = getVisibleFocusables(navEl);
      const allInContainer = getVisibleFocusables(containerEl);
      const mainItems = allInContainer.filter((el) => !navItems.includes(el));

      if (navItems.length === 0 && mainItems.length === 0) return;

      const inNav = navItems.includes(active!);
      const inMain = mainItems.includes(active!);

      // Bootstrap: focus on BODY
      if (onBody) {
        e.preventDefault();
        e.stopPropagation();
        if (key === 'ArrowDown' || key === 'ArrowRight') {
          if (mainItems.length > 0) mainItems[0].focus();
          else if (navItems.length > 0) navItems[0].focus();
        } else {
          if (navItems.length > 0) navItems[0].focus();
        }
        return;
      }

      if (!inNav && !inMain) return;

      e.preventDefault();
      e.stopPropagation();

      // --- Bottom nav: LEFT/RIGHT cycles, UP goes to main ---
      if (inNav) {
        const idx = navItems.indexOf(active!);
        if (key === 'ArrowRight') {
          navItems[(idx + 1) % navItems.length]?.focus();
        } else if (key === 'ArrowLeft') {
          navItems[(idx - 1 + navItems.length) % navItems.length]?.focus();
        } else if (key === 'ArrowUp') {
          if (mainItems.length > 0) mainItems[mainItems.length - 1].focus();
        }
        return;
      }

      // --- Main content: grid spatial navigation ---
      if (inMain) {
        const mainRows = getRows(mainItems);

        // Find which row+col the active element is in
        let activeRow = -1;
        let activeCol = -1;
        for (let r = 0; r < mainRows.length; r++) {
          const c = mainRows[r].indexOf(active!);
          if (c !== -1) { activeRow = r; activeCol = c; break; }
        }
        if (activeRow === -1) return;

        if (key === 'ArrowRight') {
          const row = mainRows[activeRow];
          if (activeCol + 1 < row.length) row[activeCol + 1].focus();
        } else if (key === 'ArrowLeft') {
          const row = mainRows[activeRow];
          if (activeCol > 0) row[activeCol - 1].focus();
        } else if (key === 'ArrowDown') {
          if (activeRow + 1 < mainRows.length) {
            nearestInRow(mainRows[activeRow + 1], active!).focus();
          } else {
            // Last row → nav
            if (navItems.length > 0) navItems[0].focus();
          }
        } else if (key === 'ArrowUp') {
          if (activeRow > 0) {
            nearestInRow(mainRows[activeRow - 1], active!).focus();
          }
          // Row 0: do nothing (at top)
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [enabled, containerRef, navRef]);
}
