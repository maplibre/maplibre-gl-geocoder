import { describe, test, expect, vi, afterEach } from 'vitest';
import Features from "./mockFeatures";
import { init, initHtmlElement, initNoMap, mockGeocoderApi } from "./utils";

describe("Geocoder#inputControl", () => {
  let container, map, geocoder;
  const clickEvent = new Event('click', { bubbles: true, cancelable: false });

  function setup(opts?: any) {
    const initResults = init(opts);
    container = initResults.container;
    map = initResults.map;
    geocoder = initResults.geocoder;
  }

  function setupNoMap(opts?: any) {
    const initResults = initNoMap(opts);
    container = initResults.container;
    geocoder = initResults.geocoder;
  }

  afterEach(() => {
    // Some tests attach the container to the document so the input can take focus.
    container?.remove();
  });

  test("input", async () => {
    setup({
      types: "place",
      features: [Features.GOLDEN_GATE_BRIDGE],
    });
    const inputEl = container.querySelector(".maplibregl-ctrl-geocoder input");
    const clearEl = container.querySelector(".maplibregl-ctrl-geocoder button");
    expect(inputEl.id).toBe("maplibregl-ctrl-geocoder--input");

    const loadingPromise = geocoder.once("loading");
    const resultPromise = geocoder.once("result");
    const clearPromise = geocoder.once("clear");

    geocoder.query("-122.47846999999996, 37.81914000000006");

    const e = await loadingPromise;
    expect(e.query).toBe("-122.47846999999996, 37.81914000000006");

    await resultPromise;
    expect(inputEl.value).toBeTruthy();
    expect(geocoder.mapMarker).toBeTruthy();
    clearEl.dispatchEvent(clickEvent);

    await clearPromise;
    expect(geocoder.fresh).toBeTruthy();
    expect(geocoder.mapMarker).toBeNull();
    geocoder.setInput("Paris");
    expect(inputEl.value).toBe("Paris");
    geocoder.setInput("90,45");
    expect(inputEl.value).toBe("90,45");
  });

  test("placeholder", () => {
    setup({ placeholder: "foo to the bar" });
    expect(
      container.querySelector(".maplibregl-ctrl-geocoder input").placeholder
    ).toBe("foo to the bar");
  });


  test("get language when a language obtained from the browser", () => {
    setup({});
    expect(geocoder.options.language).toBeDefined();
    expect(typeof geocoder.options.language).toBe("string");
    expect(geocoder.options.language).toBe(navigator.language);
  }
  );

  test("placeholder language localization", () => {
    setup({ language: "de-DE" });
    expect(map.getContainer().querySelector(".maplibregl-ctrl-geocoder input").placeholder).toBe("Suche");
  });

  test("placeholder language localization with more than one language specified", () => {
    setup({ language: "de-DE,lv" });
    expect(map.getContainer().querySelector(".maplibregl-ctrl-geocoder input").placeholder).toBe("Suche");
  }
  );

  test("placeholder localization defaults to English when translation is missing", () => {
    setup({ language: "non_existant_language" });
    expect(map.getContainer().querySelector(".maplibregl-ctrl-geocoder input").placeholder).toBe("Search");
  }
  );

  test("error message localization", async () => {
    setup({ language: "de-DE" });
    const resultsPromise = geocoder.once("results");
    geocoder.query("non_existant_place")
    await resultsPromise
    expect(map.getContainer().querySelector(".maplibre-gl-geocoder--error").textContent.trim()).toBe("Keine Ergebnisse gefunden");
  });

  test("error message localization with more than one language specified", async () => {
    setup({ language: "de-DE,lv,fr" });
    const resultsPromise = geocoder.once("results");
    geocoder.query("non_existant_place")
    await resultsPromise
    expect(map.getContainer().querySelector(".maplibre-gl-geocoder--error").textContent.trim()).toBe("Keine Ergebnisse gefunden");
  });

  test("error message localization defaults to English when translation is missing", async () => {
    setup({ language: "non_existant_language" });
    const resultsPromise = geocoder.once("results");
    geocoder.query("non_existant_place")
    await resultsPromise
    expect(map.getContainer().querySelector(".maplibre-gl-geocoder--error").textContent.trim()).toBe("No results found");
  });

  test("clear is not called on keydown (tab), no focus trap", () => {
    setup({});
    const inputEl = container.querySelector(".maplibregl-ctrl-geocoder input");
    const focusSpy = vi.spyOn(inputEl, "focus");
    inputEl.focus();
    expect(focusSpy).toHaveBeenCalled();
    const keySpy = vi.spyOn(geocoder, "_onKeyDown");
    const clearSpy = vi.spyOn(geocoder, "clear");
    geocoder._onKeyDown(new KeyboardEvent("keydown", { key: "Tab" }));
    expect(keySpy).toHaveBeenCalled();
    expect(clearSpy).not.toHaveBeenCalled();
  });

  test("clear is called on keydown (not tab)", () => {
    setup({});

    const inputEl = container.querySelector(".maplibregl-ctrl-geocoder input");
    const focusSpy = vi.spyOn(inputEl, "focus");
    inputEl.focus();
    expect(focusSpy).toHaveBeenCalled();
    const keySpy = vi.spyOn(geocoder, "_onKeyDown");
    const clearSpy = vi.spyOn(geocoder, "clear");
    geocoder._onKeyDown(new KeyboardEvent("keydown", { key: "1" }));
    expect(keySpy).toHaveBeenCalled();
    expect(clearSpy).toHaveBeenCalled();
  });

  test("options.clearAndBlurOnEsc=true clears and blurs on escape", () => {
    setup({
      clearAndBlurOnEsc: true,
    });
    const inputEl = container.querySelector(".maplibregl-ctrl-geocoder input");
    const focusSpy = vi.spyOn(inputEl, "focus");
    const blurSpy = vi.spyOn(inputEl, "blur");

    inputEl.focus();
    expect(focusSpy).toHaveBeenCalled();

    geocoder.setInput("testval");
    expect(inputEl.value).toBe("testval");

    geocoder._onKeyDown(
      new KeyboardEvent("keydown", { key: "Escape" })
    );

    expect(inputEl.value).toBe("");
    expect(blurSpy).toHaveBeenCalled();
  }
  );

  test("options.clearAndBlurOnEsc=false does not clear and blur on escape", () => {
    setup({
      clearAndBlurOnEsc: false,
    });
    const inputEl = container.querySelector(".maplibregl-ctrl-geocoder input");
    const focusSpy = vi.spyOn(inputEl, "focus");
    const blurSpy = vi.spyOn(inputEl, "blur");

    inputEl.focus();
    expect(focusSpy).toHaveBeenCalled();

    geocoder._onKeyDown(
      new KeyboardEvent("keydown", { key: "Escape" })
    );
    expect(blurSpy).not.toHaveBeenCalled();
  }
  );

  test("options.collapsed=true", () => {
    setup({
      collapsed: true,
    });
    const wrapper = container.querySelector(".maplibregl-ctrl-geocoder");
    expect(wrapper.classList.contains("maplibregl-ctrl-geocoder--collapsed")).toBeTruthy();
  });

  test("options.collapsed=true, focus", () => {
    setup({
      collapsed: true,
    });
    const wrapper = container.querySelector(".maplibregl-ctrl-geocoder");
    const inputEl = container.querySelector(".maplibregl-ctrl-geocoder input");
    // focus input, remove maplibregl-ctrl-geocoder--collapsed
    const focusEvent = new Event("focus", { bubbles: true, cancelable: false });
    inputEl.dispatchEvent(focusEvent);
    expect(wrapper.classList.contains("maplibregl-ctrl-geocoder--collapsed")).toBeFalsy();
  });

  // This test is imperfect, because I cannot get smokestack to call the blur
  // listener no matter what I do. As a workaround, I'm:
  // 1. Testing that the option was set correctly.
  // 2. directly calling _clearOnBlur and asserting that it behaves as expected.
  test("options.clearOnBlur=true", () => {
    setup({
      clearOnBlur: true,
    });
    expect(geocoder.options.clearOnBlur).toBeTruthy();

    const inputEl = container.querySelector(".maplibregl-ctrl-geocoder input");
    const focusSpy = vi.spyOn(inputEl, "focus");

    geocoder.setInput("testval");
    expect(inputEl.value).toBe("testval");

    inputEl.focus();

    // Call _clearOnBlur(), without a relatedTarget;
    geocoder._clearOnBlur({
      relatedTarget: null,
      preventDefault: () => {
        return null;
      },
    });

    expect(inputEl.value).toBe("testval");

    // Directly call _clearOnBlur(), with a relatedTarget;
    geocoder._clearOnBlur({
      relatedTarget: document.body,
      preventDefault: () => {
        return null;
      },
    });

    expect(focusSpy).toHaveBeenCalled();
    expect(inputEl.value).toBe("");
  });

  test("options.clearOnBlur=false by default", () => {
    setup();
    expect(geocoder.options.clearOnBlur).toBeFalsy();
  });

  test("clear button shows up", () => {
    setup({
      clearOnBlur: true,
    });

    geocoder.setInput("testval");

    const wrapper = container.querySelector(".maplibregl-ctrl-geocoder");
    const hoverEvent = new Event("mouseenter", { bubbles: true, cancelable: true });
    wrapper.dispatchEvent(hoverEvent);
    const clearbutton = container.querySelector(
      ".maplibregl-ctrl-geocoder--button"
    );
    expect(clearbutton.style.display).toBe("block");

  });

  test("options.collapsed=true, hover", () => {
    setup({
      collapsed: true,
    });
    const wrapper = container.querySelector(".maplibregl-ctrl-geocoder");
    // hover input, remove maplibregl-ctrl-geocoder--collapsed
    const hoverEvent = new Event("mouseenter", { bubbles: true, cancelable: true });
    wrapper.dispatchEvent(hoverEvent);
    expect(wrapper.classList.contains("maplibregl-ctrl-geocoder--collapsed")).toBeFalsy();
  });

  test("options.collapsed=true, collapses after a result is selected", async () => {
    setup({
      collapsed: true,
      features: [Features.QUEEN_STREET],
    });
    document.body.appendChild(container);
    const wrapper = container.querySelector(".maplibregl-ctrl-geocoder");
    const inputEl = container.querySelector(".maplibregl-ctrl-geocoder input");

    const resultPromise = geocoder.once("result");
    geocoder.query("Queen Street");
    await resultPromise;

    expect(inputEl.value).toBe("Queen Street, Maidstone, Kent, England, GBR");
    expect(document.activeElement).not.toBe(inputEl);
    expect(wrapper.classList.contains("maplibregl-ctrl-geocoder--collapsed")).toBeTruthy();
  });

  test("options.collapsed=true, collapses on mouseleave while the input shows the selected result", async () => {
    setup({
      collapsed: true,
      features: [Features.QUEEN_STREET],
    });
    document.body.appendChild(container);
    const wrapper = container.querySelector(".maplibregl-ctrl-geocoder");
    const resultPromise = geocoder.once("result");
    geocoder.query("Queen Street");
    await resultPromise;

    wrapper.dispatchEvent(new Event("mouseenter"));
    expect(wrapper.classList.contains("maplibregl-ctrl-geocoder--collapsed")).toBeFalsy();
    wrapper.dispatchEvent(new Event("mouseleave"));
    expect(wrapper.classList.contains("maplibregl-ctrl-geocoder--collapsed")).toBeTruthy();
  });

  test("options.collapsed=true, stays open on mouseleave while the input shows a typed query", () => {
    setup({
      collapsed: true,
    });
    const wrapper = container.querySelector(".maplibregl-ctrl-geocoder");
    geocoder.setInput("Paris");

    wrapper.dispatchEvent(new Event("mouseenter"));
    wrapper.dispatchEvent(new Event("mouseleave"));
    expect(wrapper.classList.contains("maplibregl-ctrl-geocoder--collapsed")).toBeFalsy();
  });

  test("options.collapsed=false", () => {
    setup({
      collapsed: false,
    });
    const wrapper = container.querySelector(".maplibregl-ctrl-geocoder");
    expect(wrapper.classList.contains("maplibregl-ctrl-geocoder--collapsed")).toBeFalsy();
  });

  test("options.showResultsWhileTyping=false, enter key press", async () => {
    setup({
      features: [Features.QUEEN_STREET],
      collapsed: true,
      showResultsWhileTyping: false,
    });

    const wrapper = container.querySelector(".maplibregl-ctrl-geocoder input");
    const searchMock = vi.spyOn(geocoder, "_geocode");
    const mapFitBoundsMock = vi.spyOn(map, "fitBounds");

    geocoder.setInput("Paris");
    expect(searchMock).not.toHaveBeenCalled();
    const resultPromise = geocoder.once("results");
    wrapper.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));

    await resultPromise;

    expect(mapFitBoundsMock).toHaveBeenCalled();
  }
  );

  test("enter key press with a single point result caps the zoom at the default zoom of 16", async () => {
    setup({
      features: [Features.QUEEN_STREET],
      showResultsWhileTyping: false,
    });

    const inputEl = container.querySelector(".maplibregl-ctrl-geocoder input");
    const mapFitBoundsMock = vi.spyOn(map, "fitBounds");

    geocoder.setInput("Queen Street");
    const resultPromise = geocoder.once("results");
    inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    await resultPromise;

    expect(mapFitBoundsMock).toHaveBeenCalledTimes(1);
    expect(mapFitBoundsMock.mock.calls[0][1]).toMatchObject({ padding: 100, maxZoom: 16 });
  });

  test("options.showResultsWhileTyping=true, enter on a highlighted result selects only that result", async () => {
    setup({
      features: [Features.PARIS, Features.LONDON],
      showResultsWhileTyping: true,
      debounceSearch: 0,
    });

    const inputEl = container.querySelector(".maplibregl-ctrl-geocoder input");
    const resultsPromise = geocoder.once("results");
    geocoder.setInput("Pa");
    await resultsPromise;
    await new Promise((resolve) => setTimeout(resolve, 10));

    const searchMock = vi.spyOn(geocoder, "_geocode");
    const fitBoundsForMarkersMock = vi.spyOn(geocoder, "_fitBoundsForMarkers");
    const resultMock = vi.fn();
    geocoder.on("result", resultMock);

    inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", keyCode: 40 }));
    inputEl.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowDown", keyCode: 40 }));
    inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13 }));
    inputEl.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", keyCode: 13 }));
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(resultMock).toHaveBeenCalledTimes(1);
    expect(searchMock).not.toHaveBeenCalled();
    expect(fitBoundsForMarkersMock).not.toHaveBeenCalled();
    expect(geocoder.resultMarkers).toHaveLength(0);
  });

  test("options.showResultsWhileTyping=false, enter on a highlighted result selects only that result", async () => {
    setup({
      features: [Features.PARIS, Features.LONDON],
      showResultsWhileTyping: false,
      debounceSearch: 0,
    });

    const inputEl = container.querySelector(".maplibregl-ctrl-geocoder input");
    const resultsPromise = geocoder.once("results");
    geocoder.setInput("Pa");
    inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13 }));
    inputEl.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", keyCode: 13 }));
    await resultsPromise;
    await new Promise((resolve) => setTimeout(resolve, 10));

    const searchMock = vi.spyOn(geocoder, "_geocode");
    const fitBoundsForMarkersMock = vi.spyOn(geocoder, "_fitBoundsForMarkers");
    const resultMock = vi.fn();
    geocoder.on("result", resultMock);

    inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", keyCode: 40 }));
    inputEl.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowDown", keyCode: 40 }));
    inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13 }));
    inputEl.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", keyCode: 13 }));
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(resultMock).toHaveBeenCalledTimes(1);
    expect(searchMock).not.toHaveBeenCalled();
    expect(fitBoundsForMarkersMock).not.toHaveBeenCalled();
    expect(geocoder.resultMarkers).toHaveLength(0);
  });

  test("options.showResultsWhileTyping=true, geocodes when setting input", () => {
    setup({
      collapsed: true,
      showResultsWhileTyping: true,
    });

    const searchMock = vi.spyOn(geocoder, "_geocode");

    geocoder.setInput("Paris");
    expect(searchMock).toHaveBeenCalled();
  }
  );

  test("createIcon", () => {
    setup({});
    const icon = geocoder.createIcon("search", "<path/>");
    expect(icon.outerHTML).toBe(
      '<svg class="maplibregl-ctrl-geocoder--icon maplibregl-ctrl-geocoder--icon-search" viewBox="0 0 18 18" xml:space="preserve" width="18" height="18"><path></path></svg>'
    );
  });

  test("event deduplication", async () => {
    setup({
      features: [Features.GOLDEN_GATE_BRIDGE],
      types: "place",
    });
    const clearEl = container.querySelector(".maplibregl-ctrl-geocoder button");

    const checkVal = null;

    const resultPromise = geocoder.once("result");
    geocoder.query("Golden Gate Bridge");

    const newMock = mockGeocoderApi([Features.CANADA]);
    geocoder.setGeocoderApi(newMock);
    geocoder.query("Canada");

    await resultPromise;
    expect(typeof geocoder.lastSelected).toBe("string");
    expect(geocoder.lastSelected).not.toBe(checkVal);
    clearEl.dispatchEvent(clickEvent);
  });

  test("event deduplication even when IDs are shared", async () => {
    setup({
      types: "place",
      features: [Features.GOLDEN_GATE_BRIDGE],
    });
    const clearEl = container.querySelector(".maplibregl-ctrl-geocoder button");

    const lastID = "test.abc123";

    const resultPromise = geocoder.once("result");
    geocoder.query("Golden Gate Bridge");
    geocoder.query("usa");

    await resultPromise;
    const selected = JSON.parse(geocoder.lastSelected);
    selected.id = lastID;
    clearEl.dispatchEvent(clickEvent);
  });

  test("paste event", async () => {
    setup({
      showResultsWhileTyping: true,
    });
    const pasteEvent = new Event('paste', { bubbles: true, cancelable: true }) as any;
    pasteEvent.clipboardData = {
      getData() { return 'Golden Gate Bridge' }
    }
    const inputEl = container.querySelector(".maplibregl-ctrl-geocoder input");
    inputEl.dispatchEvent(pasteEvent);

    await expect(geocoder.once("results")).resolves.toBeDefined();
  });

  test("result was added to container", () => {
    setupNoMap();
    const geocoderRef = document.getElementsByClassName(
      "maplibregl-ctrl-geocoder"
    );
    expect(Object.keys(geocoderRef).length).toBeDefined()
    const containerChildRef = container.getElementsByClassName(
      "maplibregl-ctrl-geocoder"
    );
    expect(Object.keys(containerChildRef).length).toBeDefined();
    container.remove();
  });

  test("input works without a map", async () => {
    setupNoMap({
      types: "place",
      features: [Features.GOLDEN_GATE_BRIDGE],
    });
    const inputEl = container.querySelector(".maplibregl-ctrl-geocoder input");
    const clearEl = container.querySelector(".maplibregl-ctrl-geocoder button");

    const loadingPromise = geocoder.once("loading");
    const resultPromise = geocoder.once("result");
    const clearPromise = geocoder.once("clear");

    geocoder.query("-122.47846999999996 37.81914000000006");

    const e = await loadingPromise;
    expect(e.query).toBe("-122.47846999999996 37.81914000000006");

    await resultPromise;
    expect(inputEl.value).toBeDefined()
    clearEl.dispatchEvent(clickEvent);
    await clearPromise;
    expect(geocoder.fresh).toBeTruthy();
    geocoder.setInput("Paris");
    expect(inputEl.value).toBe("Paris")
    geocoder.setInput("90,45");
    expect(inputEl.value).toBe("90,45");
    container.remove();
  });


  test("add to an existing HTMLElement", () => {
    initHtmlElement()
    expect(Object.keys(
      container.getElementsByClassName("maplibregl-ctrl-geocoder--input")
    ).length).toBeGreaterThan(0);
  });
});
