import React, { useState } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { HttpTraceEntry } from '../utils/taskApi.ts';
import { ApiExplorer } from './ApiExplorer.tsx';
import { SchemaView } from './SchemaView.tsx';

interface SettingsModalProps {
  isOpen: boolean;
  sampleTaskId: string | null;
  traces: HttpTraceEntry[];
  onClose: () => void;
  onDataMutated: () => void;
}

export function SettingsModal({
  isOpen,
  sampleTaskId,
  traces,
  onClose,
  onDataMutated,
}: SettingsModalProps) {
  const [tab, setTab] = useState<'explorer' | 'schema'>('explorer');

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[1px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-modal-title"
            className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#EAEAEA] px-6 py-4">
              <div className="flex items-center gap-4">
                <h2 id="settings-modal-title" className="font-display text-lg font-bold text-[#212121]">
                  REST API Console & Schema
                </h2>
                <div className="inline-flex rounded-lg bg-[#F4F4F4] p-1">
                  <button
                    type="button"
                    onClick={() => setTab('explorer')}
                    className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                      tab === 'explorer' ? 'bg-white text-[#212121] shadow-xs' : 'text-[#666666]'
                    }`}
                  >
                    API Explorer
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('schema')}
                    className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                      tab === 'schema' ? 'bg-white text-[#212121] shadow-xs' : 'text-[#666666]'
                    }`}
                  >
                    Data Schema
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close settings dialog"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#555555] hover:bg-[#F4F4F4]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto bg-[#FAFAFA] p-6">
              {tab === 'explorer' ? (
                <ApiExplorer
                  sampleTaskId={sampleTaskId}
                  traces={traces}
                  onDataMutated={onDataMutated}
                />
              ) : (
                <SchemaView />
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
