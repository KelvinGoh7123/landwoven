/**
 * The heritage feature the visitor has opened (Phase 3 Step 3.4), shared by the DOM
 * feature panel (which owns the interaction) and the 3D stage (which only mirrors it as
 * a decorative highlight). No state is persisted, and it never touches the URL or the
 * history.
 */
type Listener = () => void;

let selected: string | null = null;
const listeners = new Set<Listener>();

export const featureStore = {
  get: (): string | null => selected,
  select(id: string | null) {
    if (id === selected) return;
    selected = id;
    listeners.forEach((listener) => listener());
  },
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
