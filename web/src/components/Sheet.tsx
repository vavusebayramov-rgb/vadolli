import { X } from 'lucide-react';
import { t } from '../lib/i18n';
import { useEffect, useId, useRef, type ReactNode } from 'react';

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}

/**
 * Mobil: aşağıdan açılan panel; desktop: mərkəzdə dialoq.
 * Yerli <dialog> fokus tələsini, Esc düyməsini və ekran oxuyucu semantikasını təmin edir.
 */
export function Sheet({ open, title, onClose, children, footer, wide }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={'sheet' + (wide ? ' wide' : '')}
      aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
    >
      {open && (
        <div className="sheet-inner">
          <div className="sheet-grip" aria-hidden />
          <div className="sheet-head">
            <h2 id={titleId}>{title}</h2>
            <button type="button" className="btn btn-ghost icon-btn" onClick={onClose} aria-label={t('Bağla')}>
              <X />
            </button>
          </div>
          <div className="sheet-body">{children}</div>
          {footer && <div className="sheet-foot">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}
