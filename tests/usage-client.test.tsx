import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { trackUsage, USAGE_CONSENT } from "@/lib/analytics/client";
import { useToolUsage } from "@/lib/analytics/useToolUsage";
import UsagePreferences from "@/components/UsagePreferences";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
describe("usage privacy and consent", () => {
  it("sends nothing by default and sends no arbitrary form data after consent", () => {
    const fetch = vi.fn<typeof globalThis.fetch>(
      async () => new Response(null, { status: 204 }),
    );
    vi.stubGlobal("fetch", fetch);
    trackUsage("page_view");
    expect(fetch).not.toHaveBeenCalled();
    sessionStorage.setItem(USAGE_CONSENT, "yes");
    trackUsage("tool_start");
    const body = JSON.parse(fetch.mock.calls[0][1]!.body as string);
    expect(Object.keys(body).sort()).toEqual(["event", "page", "session"]);
    expect(body.event).toBe("tool_start");
    expect(body.page).toBe("/");
  });
  it("honors browser privacy preferences", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    sessionStorage.setItem(USAGE_CONSENT, "yes");
    vi.stubGlobal("navigator", { doNotTrack: "1" });
    trackUsage("page_view");
    vi.stubGlobal("navigator", { globalPrivacyControl: true });
    trackUsage("page_view");
    expect(fetch).not.toHaveBeenCalled();
  });
  it("lets someone revoke sharing immediately", () => {
    const fetch = vi.fn<typeof globalThis.fetch>(
      async () => new Response(null, { status: 204 }),
    );
    vi.stubGlobal("fetch", fetch);
    render(<UsagePreferences />);
    const box = screen.getByRole("checkbox");
    fireEvent.click(box);
    expect(fetch).toHaveBeenCalledTimes(1);
    fireEvent.click(box);
    trackUsage("page_view");
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(USAGE_CONSENT)).toBeNull();
  });
  it("records the first valid calculator result only after interaction", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(
      async () => new Response(null, { status: 204 }),
    );
    vi.stubGlobal("fetch", fetch);
    sessionStorage.setItem(USAGE_CONSENT, "yes");
    function Tool({ ready }: { ready: boolean }) {
      const start = useToolUsage(ready);
      return <button onClick={start}>Change a field</button>;
    }
    const { rerender } = render(<Tool ready={false} />);
    expect(fetch).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button"));
    rerender(<Tool ready />);
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    rerender(<Tool ready={false} />);
    rerender(<Tool ready />);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
