import type { TabKey } from '../types/studio';

interface TabBarProps {
  activeTab: TabKey;
  onChange: (tab: TabKey) => void;
}

const TABS: { key: TabKey; label: string; shortcut: string }[] = [
  { key: 'img', label: 'Card', shortcut: '1' },
  { key: 'mot', label: 'Motion', shortcut: '2' },
  { key: 'exp', label: 'Format', shortcut: '3' },
];

export function TabBar({ activeTab, onChange }: TabBarProps) {
  return (
    <div className="tabs">
      {TABS.map((t) => (
        <button
          key={t.key}
          className={`tab${activeTab === t.key ? ' on' : ''}`}
          title={`Shortcut: ${t.shortcut}`}
          onClick={() => onChange(t.key)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
