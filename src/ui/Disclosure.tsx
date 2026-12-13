import { useId, useState, type ReactNode } from 'react';
import { ChevronDownIcon } from './icons';

interface DisclosureProps {
  readonly label: string;
  readonly children: ReactNode;
  readonly className?: string;
  readonly open?: boolean;
  readonly onOpenChange?: (open: boolean) => void;
  readonly testId?: string;
}

export function Disclosure({ label, children, className, open, onOpenChange, testId }: DisclosureProps) {
  const generatedId = useId();
  const panelId = `${generatedId}-panel`;
  const [localOpen, setLocalOpen] = useState(false);
  const expanded = open ?? localOpen;
  const toggle = () => {
    const next = !expanded;
    if (onOpenChange) onOpenChange(next);
    else setLocalOpen(next);
  };
  return (
    <div className={className} data-testid={testId}>
      <button type="button" className="disclosure-trigger" aria-expanded={expanded} aria-controls={panelId} onClick={toggle}>
        <ChevronDownIcon className={`disclosure-chevron${expanded ? ' open' : ''}`} size={16} />
        <span>{label}</span>
      </button>
      <div id={panelId} className="disclosure-panel" hidden={!expanded}>
        {children}
      </div>
    </div>
  );
}
