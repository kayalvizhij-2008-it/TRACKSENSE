import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

/** Page shell for analysis routes: top-bar offset, ambient background, transition. */
export function Page({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="page-glow tech-grid min-h-[100dvh] pt-14"
    >
      <div className="page-wrap">{children}</div>
    </motion.div>
  );
}
