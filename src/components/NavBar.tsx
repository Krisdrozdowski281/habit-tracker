import { Icon, type UiIconName } from '../lib/icons';

export type Tab = 'today' | 'stats' | 'notes' | 'settings';

const TABS: { id: Tab; label: string; icon: UiIconName }[] = [
  { id: 'today', label: 'Today', icon: 'home' },
  { id: 'stats', label: 'Stats', icon: 'chart' },
  { id: 'notes', label: 'Notes', icon: 'note' },
  { id: 'settings', label: 'Settings', icon: 'gear' },
];

interface NavBarProps {
  tab: Tab;
  onTab: (tab: Tab) => void;
  onAdd: () => void;
}

export function NavBar({ tab, onTab, onAdd }: NavBarProps) {
  const button = ({ id, label, icon }: (typeof TABS)[number]) => (
    <button
      key={id}
      type="button"
      className={`nav-item${tab === id ? ' is-active' : ''}`}
      aria-label={label}
      aria-current={tab === id ? 'page' : undefined}
      onClick={() => onTab(id)}
    >
      <Icon name={icon} />
    </button>
  );
  return (
    <nav className="nav" aria-label="Main">
      {TABS.slice(0, 2).map(button)}
      <button type="button" className="nav-add" aria-label="Add habit" onClick={onAdd}>
        <Icon name="plus" size={24} stroke={2.4} />
      </button>
      {TABS.slice(2).map(button)}
    </nav>
  );
}
