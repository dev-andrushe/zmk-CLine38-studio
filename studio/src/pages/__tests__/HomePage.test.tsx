import { fireEvent, render, screen, within } from "@testing-library/react";
import { getLatestRelease } from "../../i18n/releaseNotes";
import { HomePage } from "../HomePage";

describe("HomePage", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/");
  });

  it("shows the CLine38 hardware card with repository, firmware, and Korokoro Kit links", () => {
    render(<HomePage />);

    const heading = screen.getByText("CLine38");
    const card = heading.closest(".group");
    expect(card).not.toBeNull();

    expect(
      within(card!).getByRole("link", { name: "Repository" }),
    ).toHaveAttribute(
      "href",
      "https://github.com/dev-andrushe/zmk-CLine38-studio",
    );
    expect(
      within(card!).getByRole("link", { name: "Firmware" }),
    ).toHaveAttribute(
      "href",
      "https://github.com/dev-andrushe/zmk-CLine38-studio/actions/workflows/build.yml",
    );
    expect(
      within(card!).getByRole("link", { name: "Korokoro Kit" }),
    ).toHaveAttribute(
      "href",
      "https://github.com/jpttm/zmk-feature-gesture-action",
    );
    expect(within(card!).getByAltText("CLine38")).toBeInTheDocument();
  });

  it("links to both keyboard developer guides", () => {
    render(<HomePage />);

    const developerGuide = screen.getByRole("link", {
      name: "Developer Guide",
    });
    expect(developerGuide).toHaveAttribute("href", "/developer-guide");
    expect(
      screen.getByRole("link", { name: "Read the note article" }),
    ).toHaveAttribute("href", "https://note.com/cormoran/n/n888c547fc99b");

    fireEvent.click(developerGuide);
    expect(window.location.pathname).toBe("/developer-guide");
  });

  it("shows and deep-links to the latest published release", () => {
    const latestRelease = getLatestRelease();
    expect(latestRelease).not.toBeNull();

    render(<HomePage />);

    expect(screen.getByText(latestRelease!.version)).toBeInTheDocument();
    const releaseNotes = screen.getByRole("link", {
      name: "View all release notes",
    });
    expect(releaseNotes).toHaveAttribute(
      "href",
      `/release-notes#${encodeURIComponent(latestRelease!.version)}`,
    );

    fireEvent.click(releaseNotes);
    expect(window.location.pathname).toBe("/release-notes");
    expect(window.location.hash).toBe(`#${latestRelease!.version}`);
  });
});
