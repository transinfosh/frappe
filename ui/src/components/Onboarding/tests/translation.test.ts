import { afterEach, describe, expect, it, vi } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import GettingStartedBanner from "../GettingStartedBanner.vue";
import HelpModal from "../HelpModal.vue";
import { useOnboarding } from "../onboarding";

vi.mock("frappe-ui", async () => {
  const { defineComponent, h } = await import("vue");
  const labeled = (tag: string) =>
    defineComponent({
      props: { label: String },
      setup: (props, { slots }) => () => h(tag, props.label ?? slots.default?.()),
    });
  return {
    Badge: labeled("span"),
    Button: labeled("button"),
    Dropdown: labeled("div"),
    TextInput: labeled("div"),
    Tooltip: labeled("div"),
    call: vi.fn(),
    createResource: vi.fn(),
  };
});

vi.mock("../../../utils/session", () => ({
  sessionUser: () => "jane@example.com",
}));

const appName = "onboarding_translation_test";
const icon = () => h("span");

function renderOnboarding() {
  useOnboarding(appName)!.setUp([
    { name: "invite_team", title: "Invite your team", icon, completed: false },
  ]);
  const app = createSSRApp({
    render: () =>
      h("main", [
        h(GettingStartedBanner, { appName }),
        h(HelpModal, { appName, modelValue: true, title: "Frappe", logo: icon }),
      ]),
  });
  return renderToString(app);
}

describe("onboarding translations", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("renders translated labels, progress, and accessibility text from the host", async () => {
    const messages: Record<string, string> = {
      "Getting started": "快速入门",
      "Start now": "立即开始",
      "{0}/{1} steps": "{0}/{1} 个步骤",
      "Welcome to {0}": "欢迎使用 {0}",
      "{0}/{1} steps completed": "已完成 {0}/{1} 个步骤",
      "Help centre": "帮助中心",
      Close: "关闭",
    };
    vi.stubGlobal("__", (message: string, args: unknown[] = []) =>
      (messages[message] ?? message).replace(/\{(\d+)\}/g, (_, index) => String(args[index])),
    );

    const html = await renderOnboarding();

    expect(html).toContain("立即开始");
    expect(html).toContain("0/1 个步骤");
    expect(html).toContain("欢迎使用 Frappe");
    expect(html).toContain("已完成 0/1 个步骤");
    expect(html).toContain("快速入门");
    expect(html).toContain("帮助中心");
    expect(html).toContain('aria-label="关闭"');
  });

  it("renders English labels and interpolated progress without a host translator", async () => {
    vi.stubGlobal("__", undefined);

    const html = await renderOnboarding();

    expect(html).toContain("Start now");
    expect(html).toContain("0/1 steps");
    expect(html).toContain("Welcome to Frappe");
    expect(html).toContain("0/1 steps completed");
    expect(html).toContain("Help centre");
    expect(html).toContain('aria-label="Close"');
  });
});
