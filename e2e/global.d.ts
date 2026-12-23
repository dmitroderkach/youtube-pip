/**
 * Global types for e2e (browser page context).
 */

interface E2EPipApi {
  /** `reason`: why Chrome calls the handler (enterPictureInPictureReason); none = Chrome before 142. */
  trigger(action: string, reason?: 'useraction' | 'contentoccluded' | 'other'): Promise<void>;
  has(action: string): boolean;
  ready(): boolean;
}

declare global {
  interface Window {
    __E2E_PIP__?: E2EPipApi;
  }
}

export {};
