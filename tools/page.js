// The page in Grav's admin. tools/build.mjs puts the panel's code and styles in front.
class AutomatioPage extends HTMLElement {
  connectedCallback() {
    if (this.firstChild) return;
    const style = document.createElement("style");
    style.textContent = CSS;
    const intro = document.createElement("p");
    intro.style.margin = "0 0 14px";
    intro.textContent = "The Automatio agent searches the web, opens pages and writes the answer with its sources. Each use spends credits of the saved key.";
    const panel = document.createElement("div");
    panel.setAttribute("data-url", `${window.__GRAV_API_SERVER_URL || ""}${window.__GRAV_API_PREFIX || "/api/v1"}/automatio/desk`);
    panel.setAttribute("data-json", "1");
    panel.setAttribute("data-draft", "1");
    // The admin renews this token while the page is open.
    panel.automatioHeaders = () => (window.__GRAV_API_TOKEN ? { "X-API-Token": window.__GRAV_API_TOKEN } : {});
    // The server answers with the route of the new page; its editor is inside this admin.
    panel.addEventListener("click", (event) => {
      const link = event.target.closest("a[href]");
      if (link && link.closest(".automatio-desk__actions")) {
        event.preventDefault();
        const admin = window.location.pathname.split("/plugin/")[0];
        window.location.assign(`${admin}/pages/edit${link.getAttribute("href")}`);
      }
    });
    this.style.display = "block";
    this.style.padding = "20px";
    this.append(style, intro, panel);
    window.AutomatioDesk.start(panel);
  }
}
if (!customElements.get(TAG)) customElements.define(TAG, AutomatioPage);
