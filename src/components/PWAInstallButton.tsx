import { useState } from 'react';
import { Download, Check, Share } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'sidebar-dark' | 'compact' | 'primary' | 'primary-dark';
  className?: string;
}

export function PWAInstallButton({ variant = 'compact', className = '' }: PWAInstallButtonProps) {
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'sidebar' || variant === 'sidebar-dark') {
      return (
        <div
          className={`flex items-center gap-2 px-3 py-2 text-xs ${
            variant === 'sidebar-dark' ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>Installed as Web App</span>
        </div>
      );
    }
    return null;
  }

  if (!canInstall && !isIOS) {
    return null;
  }

  const handleClick = async () => {
    if (canInstall) {
      await promptInstall();
    } else if (isIOS) {
      setShowIOSGuide((prev) => !prev);
    }
  };

  if (variant === 'sidebar-dark') {
    return (
      <div className="mb-2.5">
        <button
          type="button"
          onClick={handleClick}
          className={`w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-indigo-200 bg-indigo-500/15 hover:bg-indigo-500/25 rounded-lg border border-indigo-400/25 transition-colors ${className}`}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>Install App</span>
        </button>
        {showIOSGuide && (
          <p className="mt-1.5 text-[11px] text-slate-400 leading-snug px-1">
            Tap <Share className="w-3 h-3 inline mx-0.5" /> Share in Safari, then choose &ldquo;Add to Home Screen&rdquo;.
          </p>
        )}
      </div>
    );
  }

  if (variant === 'sidebar') {
    return (
      <div className="mb-2">
        <button
          type="button"
          onClick={handleClick}
          className={`w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200 transition-colors ${className}`}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>Install App</span>
        </button>
        {showIOSGuide && (
          <p className="mt-1.5 text-[11px] text-slate-500 leading-snug px-1">
            Tap <Share className="w-3 h-3 inline mx-0.5" /> Share in Safari, then choose &ldquo;Add to Home Screen&rdquo;.
          </p>
        )}
      </div>
    );
  }

  if (variant === 'primary-dark') {
    return (
      <div className="inline-flex flex-col items-start">
        <button
          type="button"
          onClick={handleClick}
          className={`inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-slate-100 bg-white/5 hover:bg-white/10 border border-white/15 rounded-lg transition-colors whitespace-nowrap ${className}`}
        >
          <Download className="w-4 h-4 text-indigo-400 shrink-0" />
          <span>Install App</span>
        </button>
        {showIOSGuide && (
          <p className="mt-2 text-xs text-slate-300">
            In Safari, tap <Share className="w-3.5 h-3.5 inline mx-0.5" /> Share and select &ldquo;Add to Home Screen&rdquo;.
          </p>
        )}
      </div>
    );
  }

  if (variant === 'primary') {
    return (
      <div className="inline-flex flex-col items-start">
        <button
          type="button"
          onClick={handleClick}
          className={`inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap ${className}`}
        >
          <Download className="w-4 h-4 text-indigo-600 shrink-0" />
          <span>Install on This Device</span>
        </button>
        {showIOSGuide && (
          <p className="mt-2 text-xs text-slate-600">
            In Safari, tap <Share className="w-3.5 h-3.5 inline mx-0.5" /> Share and select &ldquo;Add to Home Screen&rdquo;.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-end">
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors whitespace-nowrap ${className}`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">Install App</span>
      </button>
      {showIOSGuide && (
        <p className="mt-1 text-[11px] text-slate-600">
          Safari: tap Share &rarr; Add to Home Screen.
        </p>
      )}
    </div>
  );
}
