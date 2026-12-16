import { Component, type ReactNode } from 'react';
import { stage } from '../state/stage';

/** If the 3D fails to load or crashes, the page carries on with the still pictures. */
export class WorldBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch() {
    stage.set({ mode: 'still' });
  }

  override render() {
    return this.state.failed ? null : this.props.children;
  }
}
