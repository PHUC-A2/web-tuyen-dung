import type { Transition, Variants } from 'framer-motion';

/**
 * Biến thể animation dùng chung — bám sát bảng "Animation và Transition" trong q-ui.md.
 * Thời lượng đồng bộ với token CSS (src/styles/_tokens.scss). Sử dụng ease-out khi xuất hiện.
 */
export const DURATION = {
  micro: 0.12,
  hover: 0.175,
  dropdown: 0.18,
  modal: 0.2,
  drawer: 0.225,
  page: 0.25,
} as const;

export const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const baseTransition: Transition = { duration: DURATION.page, ease: EASE_OUT };

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: baseTransition },
  exit: { opacity: 0, transition: { duration: DURATION.hover, ease: EASE_OUT } },
};

export const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: baseTransition },
  exit: { opacity: 0, y: 8, transition: { duration: DURATION.hover, ease: EASE_OUT } },
};

/** Chuyển trang mượt (Page Transition 200–300ms). */
export const pageTransition: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: DURATION.page, ease: EASE_OUT } },
};

export const overlayVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: DURATION.modal, ease: EASE_OUT } },
  exit: { opacity: 0, transition: { duration: DURATION.modal, ease: EASE_OUT } },
};

export const modalVariants: Variants = {
  hidden: { opacity: 0, y: 8, scale: 0.98 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: DURATION.modal, ease: EASE_OUT } },
  exit: { opacity: 0, y: 8, scale: 0.98, transition: { duration: DURATION.modal, ease: EASE_OUT } },
};

export const dropdownVariants: Variants = {
  hidden: { opacity: 0, y: -4, scale: 0.98 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: DURATION.dropdown, ease: EASE_OUT } },
  exit: { opacity: 0, y: -4, scale: 0.98, transition: { duration: DURATION.dropdown, ease: EASE_OUT } },
};

export const drawerVariants = (side: 'left' | 'right' = 'right'): Variants => ({
  hidden: { x: side === 'right' ? '100%' : '-100%' },
  visible: { x: 0, transition: { duration: DURATION.drawer, ease: EASE_OUT } },
  exit: { x: side === 'right' ? '100%' : '-100%', transition: { duration: DURATION.drawer, ease: EASE_OUT } },
});

/** Micro-interaction cho phần tử tương tác (nâng nhẹ khi hover). */
export const hoverLift = {
  whileHover: { y: -2 },
  whileTap: { scale: 0.99 },
  transition: { duration: DURATION.hover, ease: EASE_OUT },
};
