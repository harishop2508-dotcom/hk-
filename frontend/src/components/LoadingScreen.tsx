import React from 'react';
import { motion } from 'framer-motion';
import { Brain } from 'lucide-react';

export default function LoadingScreen({ message = 'Loading…' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-full w-full gap-5"
      style={{ background: 'var(--void)' }}>
      <motion.div
        animate={{ scale: [1, 1.1, 1], opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        className="w-16 h-16 rounded-2xl flex items-center justify-center"
        style={{ background: 'var(--accent)15', border: '2px solid var(--accent)40' }}>
        <Brain className="w-8 h-8" style={{ color: 'var(--accent)' }} />
      </motion.div>

      <div className="flex gap-1.5">
        {[0, 1, 2].map(i => (
          <motion.div key={i}
            className="w-2 h-2 rounded-full"
            style={{ background: 'var(--accent)' }}
            animate={{ y: [0, -8, 0], opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 0.8, delay: i * 0.15, repeat: Infinity }} />
        ))}
      </div>

      <p className="text-xs font-medium" style={{ color: 'var(--text-3)' }}>{message}</p>
    </div>
  );
}
