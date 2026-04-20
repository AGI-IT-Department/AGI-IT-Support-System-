import React from 'react';
import { LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export default function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        "flex flex-col items-center justify-center text-center p-12 border-2 border-dashed border-border rounded-2xl bg-white/50",
        className
      )}
    >
      <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center mb-6 border border-border shadow-lg shadow-slate-100/50">
        <Icon className="w-10 h-10 text-slate-300" />
      </div>
      <h3 className="text-sm font-black text-text-main mb-2 tracking-widest uppercase">{title}</h3>
      <p className="text-[11px] text-text-sec max-w-[240px] mx-auto leading-relaxed font-semibold italic">
        {description}
      </p>
      {action && (
        <div className="mt-8">
          {action}
        </div>
      )}
    </motion.div>
  );
}
