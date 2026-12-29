// Classicy 3 draws nothing, and registers no cursors, art, fonts or sounds,
// until an Appearance Package registers. The app imports Platinum in
// boot/AppProviders.tsx (and Pages/PagesSite.tsx); tests get it here, so a
// component under test sees the same registries it does in the browser. A test
// file's vi.mock("@classicy/classicy", …) does not reach this import: it is
// evaluated, against the real core, before the test file's mocks register.
import "@classicy/appearance-platinum";

// jsdom does not implement IntersectionObserver; react-marquee-text
// (NowPlayingList) requires it at mount. Minimal inert stub for tests.
class IntersectionObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
	takeRecords(): IntersectionObserverEntry[] {
		return [];
	}
	readonly root = null;
	readonly rootMargin = "";
	readonly thresholds: readonly number[] = [];
}

globalThis.IntersectionObserver =
	globalThis.IntersectionObserver ??
	(IntersectionObserverStub as unknown as typeof IntersectionObserver);

// jsdom does not implement ResizeObserver; FlightMap observes its container to
// call map.resize(). Minimal inert stub for tests.
class ResizeObserverStub {
	observe() {}
	unobserve() {}
	disconnect() {}
}
globalThis.ResizeObserver =
	globalThis.ResizeObserver ??
	(ResizeObserverStub as unknown as typeof ResizeObserver);

// Node 25 ships a native globalThis.localStorage that throws when
// unconfigured: SecurityError: "Cannot initialize local storage without a
// `--localstorage-file` path". vitest's populateGlobal/getWindowKeys only
// copies a jsdom window key onto the global when that key isn't already
// present on the global — "Storage" is in its always-copy KEYS list, but
// "localStorage" is not, so Node's throwing implementation shadows jsdom's
// working one inside tests.
// Polyfill in-memory localStorage to unblock test suites that need it.
try {
	if (!window.localStorage || typeof window.localStorage.getItem !== "function") {
		throw new Error("localStorage not available");
	}
} catch {
	const store: Record<string, string> = {};

	Object.defineProperty(window, "localStorage", {
		value: {
			getItem(key: string): string | null {
				return store[key] ?? null;
			},
			setItem(key: string, value: string): void {
				store[key] = value;
			},
			removeItem(key: string): void {
				delete store[key];
			},
			clear(): void {
				for (const key in store) delete store[key];
			},
			key(index: number): string | null {
				const keys = Object.keys(store);
				return keys[index] ?? null;
			},
			get length(): number {
				return Object.keys(store).length;
			},
		},
		writable: false,
		configurable: true,
	});
}

// jsdom 31.3 implements pointer capture but only recognizes the mouse pointer
// as active, so capturing/releasing the synthetic pointer ids that
// fireEvent.pointer* uses throws NotFoundError. Capture has no effect on
// jsdom's event dispatch anyway, so make it a no-op.
if (typeof Element !== "undefined") {
	Element.prototype.setPointerCapture = () => {};
	Element.prototype.releasePointerCapture = () => {};
}
