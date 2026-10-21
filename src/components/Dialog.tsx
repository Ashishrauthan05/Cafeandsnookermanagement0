import { useEffect, useState } from 'react';

type ConfirmOptions = {
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
};

type PromptOptions = {
  title: string;
  message?: string;
  defaultValue?: string;
  confirmLabel?: string;
  placeholder?: string;
};

type ConfirmState = {
  open: boolean;
  options: ConfirmOptions;
  resolve: (v: boolean) => void;
};

type PromptState = {
  open: boolean;
  options: PromptOptions;
  resolve: (v: string | null) => void;
};

let confirmRef: ((opts: ConfirmOptions) => Promise<boolean>) | null = null;
let promptRef: ((opts: PromptOptions) => Promise<string | null>) | null = null;

export function confirmDialog(opts: ConfirmOptions): Promise<boolean> {
  if (!confirmRef) return Promise.resolve(window.confirm(opts.title));
  return confirmRef(opts);
}

export function promptDialog(opts: PromptOptions): Promise<string | null> {
  if (!promptRef) return Promise.resolve(window.prompt(opts.title, opts.defaultValue ?? '') ?? null);
  return promptRef(opts);
}

export function DialogHost() {
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [prompt, setPrompt] = useState<PromptState | null>(null);
  const [promptValue, setPromptValue] = useState('');

  useEffect(() => {
    confirmRef = (opts: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setConfirm({ open: true, options: opts, resolve });
      });
    promptRef = (opts: PromptOptions) =>
      new Promise<string | null>((resolve) => {
        setPromptValue(opts.defaultValue ?? '');
        setPrompt({ open: true, options: opts, resolve });
      });
    return () => {
      confirmRef = null;
      promptRef = null;
    };
  }, []);

  const closeConfirm = (val: boolean) => {
    confirm?.resolve(val);
    setConfirm(null);
  };

  const closePrompt = (val: string | null) => {
    prompt?.resolve(val);
    setPrompt(null);
  };

  return (
    <>
      {confirm?.open && (
        <ModalShell onClose={() => closeConfirm(false)}>
          <div className="text-lg font-bold text-white">{confirm.options.title}</div>
          <div className="mt-2 text-sm text-slate-300 leading-relaxed">{confirm.options.message}</div>
          <div className="mt-6 flex justify-end gap-2.5">
            <button className="btn-ghost" onClick={() => closeConfirm(false)}>
              {confirm.options.cancelLabel ?? 'Cancel'}
            </button>
            <button
              className={confirm.options.tone === 'danger' ? 'btn-danger' : 'btn-primary'}
              onClick={() => closeConfirm(true)}
            >
              {confirm.options.confirmLabel ?? 'Confirm'}
            </button>
          </div>
        </ModalShell>
      )}
      {prompt?.open && (
        <ModalShell onClose={() => closePrompt(null)}>
          <div className="text-lg font-bold text-white">{prompt.options.title}</div>
          {prompt.options.message && (
            <div className="mt-2 text-sm text-slate-300">{prompt.options.message}</div>
          )}
          <input
            autoFocus
            className="input mt-4"
            value={promptValue}
            placeholder={prompt.options.placeholder}
            onChange={(e) => setPromptValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') closePrompt(promptValue.trim() || null);
              if (e.key === 'Escape') closePrompt(null);
            }}
          />
          <div className="mt-6 flex justify-end gap-2.5">
            <button className="btn-ghost" onClick={() => closePrompt(null)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={() => closePrompt(promptValue.trim() || null)}>
              {prompt.options.confirmLabel ?? 'OK'}
            </button>
          </div>
        </ModalShell>
      )}
    </>
  );
}

export function ModalShell({
  children,
  onClose,
  size = 'md',
}: {
  children: React.ReactNode;
  onClose: () => void;
  size?: 'md' | 'lg';
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm" onClick={onClose} />
      <div
        className={`relative glass rounded-2xl p-6 w-full animate-slide-up ${
          size === 'lg' ? 'max-w-2xl' : 'max-w-md'
        }`}
      >
        {children}
      </div>
    </div>
  );
}
